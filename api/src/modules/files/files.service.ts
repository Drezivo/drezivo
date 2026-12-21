import { randomUUID } from 'node:crypto';

import {
  uploadAuthorizationRequest,
  uploadAuthorizationResponse,
  uploadFinalizeResponse,
  MAX_CATALOGUE_BACKUP_BYTES,
  type PermissionCode,
  type TenantStatus,
  type UploadAuthorizationRequest,
  type UploadAuthorizationResponse,
  type UploadFinalizeResponse,
  type StaffImageReadGrant,
} from '@drezivo/contracts';

import { config } from '../../config/index.js';
import { withTenantTransaction } from '../../db/client.js';
import {
  boundStoredObjectBody,
  type ObjectStorage,
  type UploadedObjectMetadata,
} from '../../integrations/storage/object-storage.js';
import { objectStorage } from '../../integrations/storage/s3-compatible-object-storage.js';
import {
  DependencyUnavailableError,
  ForbiddenError,
  IdempotencyKeyReusedError,
  NotFoundError,
  StateConflictError,
  TenantCancelledError,
  TenantRestrictedError,
  ValidationError,
  isAppError,
} from '../../shared/errors.js';
import { canonicalRequestHash } from '../../shared/idempotency.js';
import { selectMediaObject } from './file-read-grant.js';
import { enqueueAcceptedFileImageVariants } from './file-image-variants.js';
import type { FailureEnvelope, SuccessEnvelope } from '../../shared/response.js';
import {
  claimTenantIdempotency,
  finalizeTenantIdempotency,
} from '../../shared/tenant-idempotency.js';
import {
  acceptFileObject,
  appendFileAuditEvent,
  insertPendingFile,
  hasPaymentFileReference,
  readFileObject,
  readStaffFileObject,
  rejectFileObject,
  type FileObjectRow,
} from './files.repository.js';
import {
  staffUploadStorageKey,
  type ImageVariantWidth,
  type SupportedUploadPurpose,
} from './files.storage-keys.js';
import type { FileStreamResponse } from './file-stream.js';

const AUTHORIZE_UPLOAD_OPERATION = 'files.upload.authorize';
const FINALIZE_UPLOAD_OPERATION = 'files.upload.finalize';
const UPLOAD_EXPIRY_SECONDS = 10 * 60;
const FILE_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
const CATALOGUE_BACKUP_MAX_BYTES = MAX_CATALOGUE_BACKUP_BYTES;
const CATALOGUE_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const PAYMENT_RECEIPT_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

type FileCommandBody<T> = SuccessEnvelope<T> | FailureEnvelope;

export interface FileCommandResponse<T> {
  status: number;
  body: FileCommandBody<T>;
}

interface FileContext {
  tenantId: string;
  membershipId: string;
  principalId: string;
  permissionCodes: PermissionCode[];
  effectiveTenantStatus: TenantStatus;
}

interface FileCommandContext extends FileContext {
  requestId: string;
  idempotencyKey: string;
}

export async function authorizeUpload(
  input: FileCommandContext & { request: UploadAuthorizationRequest },
  storage: ObjectStorage = objectStorage,
): Promise<FileCommandResponse<UploadAuthorizationResponse>> {
  if (!config.OBJECT_STORAGE_UPLOADS_ENABLED) {
    throw new DependencyUnavailableError('File uploads are temporarily unavailable.');
  }
  const parsed = uploadAuthorizationRequest.safeParse(input.request);
  if (!parsed.success) throw new ValidationError('Upload authorization request is invalid.');
  const request = parsed.data;
  assertFileWriteContext(input, request.purpose);
  assertSupportedUpload(request);
  const payloadHash = canonicalRequestHash(request);

  return withTenantTransaction(input.tenantId, input.principalId, async (client) => {
    const claim = await claimTenantIdempotency(client, {
      tenantId: input.tenantId,
      principalKey: input.membershipId,
      operation: AUTHORIZE_UPLOAD_OPERATION,
      intentKey: input.idempotencyKey,
      payloadHash,
    });
    const replay = replayOrThrow<UploadAuthorizationResponse>(claim);
    if (replay) return replay;

    try {
      const fileId = randomUUID();
      const storageKey = staffUploadStorageKey(input.tenantId, request.purpose, fileId);
      const authorization = await storage.authorizeUpload({
        storageKey,
        contentType: request.content_type,
        expiresInSeconds: UPLOAD_EXPIRY_SECONDS,
      });
      await insertPendingFile(client, {
        id: fileId,
        tenantId: input.tenantId,
        purpose: request.purpose,
        storageKey,
        sha256: request.sha256,
        mimeType: request.content_type,
        byteSize: request.byte_size,
        uploadExpiresAt: authorization.expiresAt,
      });
      const data = uploadAuthorizationResponse.parse({
        file_id: fileId,
        upload_url: authorization.uploadUrl,
        upload_method: 'PUT',
        required_headers: authorization.requiredHeaders,
        expires_at: authorization.expiresAt.toISOString(),
      });
      const body = successBody(input.requestId, data);

      await appendFileAuditEvent(client, {
        tenantId: input.tenantId,
        actorKey: input.principalId,
        action: 'file.upload.authorized',
        fileId,
        redactedSummary: {
          purpose: request.purpose,
          content_type: request.content_type,
          byte_size: request.byte_size,
        },
        requestId: input.requestId,
      });
      await finalizeTenantIdempotency(client, {
        tenantId: input.tenantId,
        principalKey: input.membershipId,
        operation: AUTHORIZE_UPLOAD_OPERATION,
        intentKey: input.idempotencyKey,
        payloadHash,
        status: 'succeeded',
        responseCode: 201,
        safeResponse: body,
      });
      return { status: 201, body };
    } catch (error) {
      return finalizeKnownFailure<UploadAuthorizationResponse>(
        client,
        input,
        AUTHORIZE_UPLOAD_OPERATION,
        payloadHash,
        error,
      );
    }
  });
}

export async function finalizeUpload(
  input: FileCommandContext & { fileId: string },
  storage: ObjectStorage = objectStorage,
): Promise<FileCommandResponse<UploadFinalizeResponse>> {
  const payloadHash = canonicalRequestHash({ file_id: input.fileId });

  const before = await withTenantTransaction(input.tenantId, input.principalId, (client) =>
    readFileObject(client, input.tenantId, input.fileId),
  );
  if (!before) throw new NotFoundError('The uploaded file could not be found.');
  assertSupportedFilePurpose(before);
  assertFileWriteContext(input, before.purpose);

  if (before.lifecycle_status === 'accepted') {
    return finalizeAcceptedReplay(input, before, payloadHash);
  }
  if (before.lifecycle_status === 'rejected' || before.lifecycle_status === 'deleted') {
    throw new StateConflictError('This upload can no longer be finalized.');
  }

  const uploaded = await storage.inspectUploadedObject(
    before.storage_key,
    before.purpose === 'catalogue_backup' ? CATALOGUE_BACKUP_MAX_BYTES : FILE_UPLOAD_MAX_BYTES,
  );
  if (!uploaded) {
    throw new StateConflictError('The uploaded object is not available yet.');
  }
  const validationError = validateUploadedObject(before, uploaded);

  return withTenantTransaction(input.tenantId, input.principalId, async (client) => {
    const locked = await readFileObject(client, input.tenantId, input.fileId, { forUpdate: true });
    if (!locked) throw new NotFoundError('The uploaded file could not be found.');
    assertSupportedFilePurpose(locked);
    assertFileWriteContext(input, locked.purpose);

    const claim = await claimTenantIdempotency(client, {
      tenantId: input.tenantId,
      principalKey: input.membershipId,
      operation: FINALIZE_UPLOAD_OPERATION,
      intentKey: input.idempotencyKey,
      payloadHash,
    });
    const replay = replayOrThrow<UploadFinalizeResponse>(claim);
    if (replay) return replay;

    try {
      if (locked.lifecycle_status === 'accepted') {
        const body = successBody(input.requestId, toFinalizeResponse(locked));
        await finalizeSuccess(client, input, payloadHash, body);
        return { status: 200, body };
      }
      if (locked.lifecycle_status === 'rejected' || locked.lifecycle_status === 'deleted') {
        throw new StateConflictError('This upload can no longer be finalized.');
      }

      if (validationError) {
        await rejectFileObject(client, input.tenantId, input.fileId);
        await appendFileAuditEvent(client, {
          tenantId: input.tenantId,
          actorKey: input.principalId,
          action: 'file.upload.rejected',
          fileId: input.fileId,
          redactedSummary: { reason: validationError },
          requestId: input.requestId,
          outcome: 'failed',
        });
        throw new ValidationError(validationError);
      }

      const accepted = await acceptFileObject(client, {
        tenantId: input.tenantId,
        fileId: input.fileId,
        versionId: uploaded.versionId,
      });
      if (!accepted)
        throw new StateConflictError('This upload changed while it was being finalized.');
      const data = toFinalizeResponse(accepted);
      const body = successBody(input.requestId, data);
      await appendFileAuditEvent(client, {
        tenantId: input.tenantId,
        actorKey: input.principalId,
        action: 'file.upload.accepted',
        fileId: input.fileId,
        redactedSummary: {
          purpose: accepted.purpose,
          content_type: accepted.mime_type,
          byte_size: accepted.byte_size,
        },
        requestId: input.requestId,
      });
      await enqueueAcceptedFileImageVariants(client, accepted);
      await finalizeSuccess(client, input, payloadHash, body);
      return { status: 200, body };
    } catch (error) {
      return finalizeKnownFailure<UploadFinalizeResponse>(
        client,
        input,
        FINALIZE_UPLOAD_OPERATION,
        payloadHash,
        error,
      );
    }
  });
}

/** Issues a direct read only for an authorized non-payment image with safe object metadata. */
export async function authorizeStaffImage(
  input: FileContext & { branchId: string; requestId: string; fileId: string; width?: ImageVariantWidth | null },
  storage: ObjectStorage = objectStorage,
): Promise<StaffImageReadGrant> {
  if (!config.DIRECT_STAFF_MEDIA_ENABLED || !storage.headObject) return null;
  const result = await withTenantTransaction(input.tenantId, input.principalId, async (client) => {
    const query = { tenantId: input.tenantId, branchId: input.branchId, fileId: input.fileId };
    const file = await readStaffFileObject(client, { ...query, permissionCodes: input.permissionCodes });
    if (!file) return { file: null, eligible: false };
    if (file.purpose === 'catalogue_image') return { file, eligible: true };
    if (file.purpose !== 'storefront_asset' || !input.permissionCodes.includes('policies.manage')) {
      return { file, eligible: false };
    }
    // Restrict the existing storefront query to policy permission, excluding QR-only access.
    const storefront = await readStaffFileObject(client, { ...query, permissionCodes: ['policies.manage'] });
    const paymentLinked = storefront ? await hasPaymentFileReference(client, query) : true;
    return { file, eligible: Boolean(storefront) && !paymentLinked };
  });
  if (!result.file) throw new NotFoundError('The requested file could not be found.');
  if (!result.eligible) return null;
  const file = result.file;
  const mimeType = safeFileContentType(file.purpose, file.mime_type);
  if (mimeType === 'application/pdf') return null;
  const selected = await selectMediaObject({
    tenantId: file.tenant_id, fileId: file.id, purpose: file.purpose,
    storageKey: file.storage_key, versionId: file.version_id, mimeType,
    byteSize: file.byte_size, width: input.width ?? null,
  }, storage);
  if (selected.versionId) return null;
  const metadata = selected.metadata ?? await storage.headObject(selected.storageKey);
  const directives = (metadata?.cacheControl ?? '').toLowerCase().split(',').map((value) => value.trim());
  if (!metadata || !directives.includes('private') || !directives.includes('no-store') ||
      metadata.contentType !== selected.contentType || metadata.contentLength !== selected.byteSize ||
      selected.byteSize < 1 || selected.byteSize > 10 * 1024 * 1024) return null;
  const grant = await storage.authorizeRead({ storageKey: selected.storageKey, expiresInSeconds: 45 });
  await withTenantTransaction(input.tenantId, input.principalId, (client) =>
    appendFileAuditEvent(client, {
      tenantId: input.tenantId, actorKey: input.principalId, action: 'file.read.opened',
      fileId: file.id, redactedSummary: { purpose: file.purpose, content_type: selected.contentType, byte_size: selected.byteSize },
      requestId: input.requestId,
    }),
  );
  return { read_url: grant.readUrl, expires_at: grant.expiresAt.toISOString() };
}

/** Rechecks the active tenant permission and exact file relationship before streaming bytes. */
export async function readStaffFile(
  input: FileContext & { branchId: string; requestId: string; fileId: string; width?: ImageVariantWidth | null },
  storage: ObjectStorage = objectStorage,
): Promise<FileStreamResponse> {
  const file = await withTenantTransaction(input.tenantId, input.principalId, (client) =>
    readStaffFileObject(client, {
      tenantId: input.tenantId,
      branchId: input.branchId,
      fileId: input.fileId,
      permissionCodes: input.permissionCodes,
    }),
  );
  if (!file) throw new NotFoundError('The requested file could not be found.');

  const mimeType = safeFileContentType(file.purpose, file.mime_type);
  const selected = await selectMediaObject({
    tenantId: file.tenant_id,
    fileId: file.id,
    purpose: file.purpose,
    storageKey: file.storage_key,
    versionId: file.version_id,
    mimeType,
    byteSize: file.byte_size,
    width: input.width ?? null,
  }, storage);
  const stored = await storage.readObject({ storageKey: selected.storageKey, versionId: selected.versionId });
  if (!stored || (stored.contentLength !== null && stored.contentLength !== selected.byteSize)) {
    throw new DependencyUnavailableError('The requested file is temporarily unavailable.');
  }

  await withTenantTransaction(input.tenantId, input.principalId, (client) =>
    appendFileAuditEvent(client, {
      tenantId: input.tenantId,
      actorKey: input.principalId,
      action: 'file.read.opened',
      fileId: file.id,
      redactedSummary: { purpose: file.purpose, content_type: selected.contentType, byte_size: selected.byteSize },
      requestId: input.requestId,
    }),
  );
  return {
    body: boundStoredObjectBody(stored.body, selected.byteSize),
    mimeType: selected.contentType,
    byteSize: selected.byteSize,
  };
}

function assertFileWriteContext(input: FileContext, purpose: FileObjectRow['purpose']): void {
  if (input.effectiveTenantStatus === 'restricted') {
    throw new TenantRestrictedError('This workspace is temporarily restricted.');
  }
  if (input.effectiveTenantStatus === 'cancelled') {
    throw new TenantCancelledError('This workspace is closed.');
  }
  // Proof of paying Drezivo, and a business's own payment instructions: owner-level only.
  if (purpose === 'subscription_payment_proof') {
    if (!input.permissionCodes.includes('policies.manage')) {
      throw new ForbiddenError('Only the business owner can pay for the subscription.');
    }
    return;
  }
  if (purpose === 'payment_method_material') {
    if (!input.permissionCodes.includes('payments.manage')) {
      throw new ForbiddenError('Payment method management permission is required.');
    }
    return;
  }
  if (purpose === 'payment_receipt') {
    if (
      !input.permissionCodes.includes('reservations.manage') ||
      !input.permissionCodes.includes('payments.manage')
    ) {
      throw new ForbiddenError('Reservation payment management permission is required.');
    }
    return;
  }
  if (!input.permissionCodes.includes('assets.manage')) {
    throw new ForbiddenError('This branch does not grant clothing file management access.');
  }
}

function safeFileContentType(
  purpose: FileObjectRow['purpose'],
  mimeType: string,
): FileStreamResponse['mimeType'] {
  if (mimeType === 'image/jpeg' || mimeType === 'image/png' || mimeType === 'image/webp')
    return mimeType;
  if (
    mimeType === 'application/pdf' &&
    (purpose === 'payment_method_material' || purpose === 'payment_receipt')
  )
    return mimeType;
  throw new NotFoundError('The requested file could not be found.');
}

function assertSupportedUpload(
  request: UploadAuthorizationRequest,
): asserts request is UploadAuthorizationRequest & { purpose: SupportedUploadPurpose } {
  const isCataloguePurpose =
    request.purpose === 'catalogue_image' ||
    request.purpose === 'measurement_guide' ||
    request.purpose === 'storefront_asset';
  if (request.purpose === 'catalogue_backup') {
    if (request.content_type !== 'application/zip' || request.byte_size > CATALOGUE_BACKUP_MAX_BYTES) {
      throw new ValidationError('Inventory backups must be ZIP files no larger than 64 MB.');
    }
  } else if (isCataloguePurpose) {
    if (!CATALOGUE_IMAGE_MIME_TYPES.has(request.content_type)) {
      throw new ValidationError('Images must be JPEG, PNG, or WebP.');
    }
  } else if (
    request.purpose === 'payment_receipt' ||
    request.purpose === 'subscription_payment_proof' ||
    request.purpose === 'payment_method_material'
  ) {
    if (!PAYMENT_RECEIPT_MIME_TYPES.has(request.content_type)) {
      throw new ValidationError('This file must be a JPEG, PNG, WebP, or PDF.');
    }
  } else {
    throw new ValidationError(
      'This upload purpose is not available through the staff upload flow.',
    );
  }
  if (request.purpose !== 'catalogue_backup' && request.byte_size > FILE_UPLOAD_MAX_BYTES) {
    throw new ValidationError('Uploads must be 10 MB or smaller.');
  }
}

function assertSupportedFilePurpose(row: FileObjectRow): void {
  if (
    row.purpose !== 'catalogue_image' &&
    row.purpose !== 'measurement_guide' &&
    row.purpose !== 'storefront_asset' &&
    row.purpose !== 'payment_receipt' &&
    row.purpose !== 'subscription_payment_proof' &&
    row.purpose !== 'payment_method_material' &&
    row.purpose !== 'catalogue_backup'
  ) {
    throw new NotFoundError('The uploaded file could not be found.');
  }
}

/** Size, type, checksum, and magic-byte checks for an uploaded object against its authorization. */
export function validateUploadedObject(
  row: FileObjectRow,
  uploaded: UploadedObjectMetadata,
): string | null {
  if (uploaded.byteSize !== row.byte_size)
    return 'Uploaded file size does not match the authorized size.';
  if (uploaded.contentType !== row.mime_type)
    return 'Uploaded file type does not match the authorized type.';
  if (!uploaded.sha256 || uploaded.sha256 !== row.sha256) {
    return 'Uploaded file checksum does not match the authorized content.';
  }
  if (!matchesFileSignature(uploaded.prefix, row.mime_type)) {
    return 'Uploaded file contents do not match the declared file type.';
  }
  return null;
}

function matchesFileSignature(prefix: Uint8Array, mimeType: string): boolean {
  if (mimeType === 'image/jpeg') {
    return prefix.length >= 3 && prefix[0] === 0xff && prefix[1] === 0xd8 && prefix[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    const expected = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return expected.every((value, index) => prefix[index] === value);
  }
  if (mimeType === 'image/webp') {
    return prefix.length >= 12 && ascii(prefix, 0, 4) === 'RIFF' && ascii(prefix, 8, 12) === 'WEBP';
  }
  if (mimeType === 'application/pdf') {
    return prefix.length >= 5 && ascii(prefix, 0, 5) === '%PDF-';
  }
  if (mimeType === 'application/zip') {
    return prefix.length >= 4 && prefix[0] === 0x50 && prefix[1] === 0x4b && prefix[2] === 0x03 && prefix[3] === 0x04;
  }
  return false;
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.slice(start, end));
}

async function finalizeAcceptedReplay(
  input: FileCommandContext & { fileId: string },
  row: FileObjectRow,
  payloadHash: string,
): Promise<FileCommandResponse<UploadFinalizeResponse>> {
  return withTenantTransaction(input.tenantId, input.principalId, async (client) => {
    const claim = await claimTenantIdempotency(client, {
      tenantId: input.tenantId,
      principalKey: input.membershipId,
      operation: FINALIZE_UPLOAD_OPERATION,
      intentKey: input.idempotencyKey,
      payloadHash,
    });
    const replay = replayOrThrow<UploadFinalizeResponse>(claim);
    if (replay) return replay;
    const data = toFinalizeResponse(row);
    const body = successBody(input.requestId, data);
    await finalizeSuccess(client, input, payloadHash, body);
    return { status: 200, body };
  });
}

function toFinalizeResponse(row: FileObjectRow): UploadFinalizeResponse {
  if (!row.sha256 || !row.frozen_at || row.lifecycle_status !== 'accepted') {
    throw new StateConflictError('Accepted file metadata is incomplete.');
  }
  return uploadFinalizeResponse.parse({
    file: {
      file_id: row.id,
      purpose: row.purpose,
      lifecycle_status: 'accepted',
      content_type: row.mime_type,
      byte_size: row.byte_size,
      sha256: row.sha256,
      frozen_at: row.frozen_at.toISOString(),
    },
  });
}

async function finalizeSuccess(
  client: Parameters<typeof finalizeTenantIdempotency>[0],
  input: FileCommandContext,
  payloadHash: string,
  body: SuccessEnvelope<UploadFinalizeResponse>,
): Promise<void> {
  await finalizeTenantIdempotency(client, {
    tenantId: input.tenantId,
    principalKey: input.membershipId,
    operation: FINALIZE_UPLOAD_OPERATION,
    intentKey: input.idempotencyKey,
    payloadHash,
    status: 'succeeded',
    responseCode: 200,
    safeResponse: body,
  });
}

function replayOrThrow<T>(
  claim: Awaited<ReturnType<typeof claimTenantIdempotency>>,
): FileCommandResponse<T> | null {
  if (claim.kind === 'replayed') {
    return { status: claim.responseCode, body: claim.safeResponse as FileCommandBody<T> };
  }
  if (claim.kind === 'key_reused') {
    throw new IdempotencyKeyReusedError(
      'This Idempotency-Key was already used for another request.',
    );
  }
  if (claim.kind === 'in_progress') {
    throw new StateConflictError('An identical request is already being processed. Retry shortly.');
  }
  return null;
}

async function finalizeKnownFailure<T>(
  client: Parameters<typeof finalizeTenantIdempotency>[0],
  input: FileCommandContext,
  operation: string,
  payloadHash: string,
  error: unknown,
): Promise<FileCommandResponse<T>> {
  if (!isAppError(error)) throw error;
  const body = failureBody(input.requestId, error.code, error.message);
  await finalizeTenantIdempotency(client, {
    tenantId: input.tenantId,
    principalKey: input.membershipId,
    operation,
    intentKey: input.idempotencyKey,
    payloadHash,
    status: 'failed',
    responseCode: error.status,
    safeResponse: body,
  });
  return { status: error.status, body };
}

function successBody<T>(requestId: string, data: T): SuccessEnvelope<T> {
  return { success: true, data, request_id: requestId };
}

function failureBody(
  requestId: string,
  code: FailureEnvelope['error']['code'],
  message: string,
): FailureEnvelope {
  return { success: false, error: { code, message }, request_id: requestId };
}
