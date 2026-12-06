import { createHash } from 'node:crypto';

import {
  staffReservationAtomicCreateRequest,
  type StaffReservationAtomicCreateRequest,
  type StaffReservationAtomicCreateResponse,
  type PermissionCode,
} from '@drezivo/contracts';

import { withTenantTransaction } from '../../db/client.js';
import { IdempotencyKeyReusedError, StateConflictError, ValidationError } from '../../shared/errors.js';
import { canonicalRequestHash } from '../../shared/idempotency.js';
import { claimTenantIdempotency, finalizeTenantIdempotency } from '../../shared/tenant-idempotency.js';
import type { FailureEnvelope, SuccessEnvelope } from '../../shared/response.js';
import { appendReservationAuditEvent } from './reservations.command.repository.js';
import { createStaffReservationCommand } from './reservations.command.service.js';
import { completeStaffReservationCommand } from './reservations.completion.service.js';
import { attachReservationPaymentReceipt } from './reservations.review.service.js';

const OPERATION = 'reservation.staff.atomic-create.v1';
const SAVEPOINT = 'atomic_staff_reservation_effects';

type Context = {
  tenantId: string;
  branchId: string;
  membershipId: string;
  principalId: string;
  requestId: string;
  idempotencyKey: string;
  permissionCodes: PermissionCode[];
};

type Response = { status: number; body: SuccessEnvelope<StaffReservationAtomicCreateResponse> | FailureEnvelope };

function childKey(key: string, stage: string): string {
  return `rsv_atomic_${stage}_${createHash('sha256').update(`${key}:${stage}`).digest('base64url')}`;
}

/** Creates all reservation and payment effects in one tenant-scoped transaction. */
export async function createAtomicStaffReservation(context: Context, input: StaffReservationAtomicCreateRequest): Promise<Response> {
  const parsed = staffReservationAtomicCreateRequest.safeParse(input);
  if (!parsed.success) throw new ValidationError('Staff reservation request is invalid.');
  const request = parsed.data;
  const payloadHash = canonicalRequestHash(request);
  return withTenantTransaction(context.tenantId, context.principalId, async (client) => {
    const claim = await claimTenantIdempotency(client, {
      tenantId: context.tenantId, principalKey: context.membershipId,
      operation: OPERATION, intentKey: context.idempotencyKey, payloadHash,
    });
    if (claim.kind === 'replayed') return { status: claim.responseCode, body: claim.safeResponse as Response['body'] };
    if (claim.kind === 'key_reused') throw new IdempotencyKeyReusedError('This Idempotency-Key was already used for another request.');
    if (claim.kind === 'in_progress') throw new StateConflictError('This reservation is already being processed. Retry shortly.');

    await client.query(`SAVEPOINT ${SAVEPOINT}`);
    const finish = async (result: Response): Promise<Response> => {
      if (!result.body.success) await client.query(`ROLLBACK TO SAVEPOINT ${SAVEPOINT}`);
      await client.query(`RELEASE SAVEPOINT ${SAVEPOINT}`);
      await finalizeTenantIdempotency(client, {
        tenantId: context.tenantId, principalKey: context.membershipId,
        operation: OPERATION, intentKey: context.idempotencyKey, payloadHash,
        status: result.body.success ? 'succeeded' : 'failed', responseCode: result.status,
        safeResponse: result.body,
      });
      return result;
    };
    const created = await createStaffReservationCommand({
      ...context, transaction: client, suppressHoldEvent: true,
      idempotencyKey: childKey(context.idempotencyKey, 'create'),
    }, request.booking);
    if (!created.body.success) return finish({ status: created.status, body: created.body });
    const reservation = created.body.data.reservation;
    if (request.receipt_file_id) {
      const receipt = await attachReservationPaymentReceipt({
        ...context, transaction: client, idempotencyKey: childKey(context.idempotencyKey, 'receipt'),
      }, reservation.id, { file_id: request.receipt_file_id });
      if (!receipt.body.success) return finish({ status: receipt.status, body: receipt.body });
    }
    const completed = await completeStaffReservationCommand({
      ...context, transaction: client, idempotencyKey: childKey(context.idempotencyKey, 'complete'),
    }, reservation.id, {
      version: reservation.version, terms_accepted: request.terms_accepted,
      customer: request.customer,
      ...(request.cash_collection ? { cash_collection: request.cash_collection } : {}),
    });
    if (!completed.body.success) return finish(completed);
    await appendReservationAuditEvent(client, {
      tenantId: context.tenantId, actorKind: 'staff', actorKey: context.principalId,
      action: 'reservation.created', entityType: 'reservation', entityId: reservation.id,
      redactedSummary: { status: completed.body.data.completion_state, branch_id: context.branchId },
      requestId: context.requestId,
    });
    return finish({ status: 201, body: completed.body });
  });
}
