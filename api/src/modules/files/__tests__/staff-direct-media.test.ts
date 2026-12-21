import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PermissionCode } from '@drezivo/contracts';
import type { ObjectStorage } from '../../../integrations/storage/object-storage.js';

const mocks = vi.hoisted(() => ({
  config: { DIRECT_STAFF_MEDIA_ENABLED: true },
  read: vi.fn(), audit: vi.fn(), paymentReference: vi.fn(),
  transaction: vi.fn((_tenant: string, _principal: string, callback: (client: unknown) => unknown) => Promise.resolve(callback({}))),
}));
vi.mock('../../../config/index.js', () => ({ config: mocks.config }));
vi.mock('../../../db/client.js', () => ({ withTenantTransaction: mocks.transaction }));
vi.mock('../../../integrations/storage/s3-compatible-object-storage.js', () => ({ objectStorage: {} }));
vi.mock('../files.repository.js', async (original) => ({
  ...await original<typeof import('../files.repository.js')>(),
  readStaffFileObject: mocks.read, appendFileAuditEvent: mocks.audit,
  hasPaymentFileReference: mocks.paymentReference,
}));
import { authorizeStaffImage } from '../files.service.js';

const input = {
  tenantId: 'tenant', membershipId: 'member', principalId: 'user', branchId: 'branch',
  requestId: 'request', fileId: 'file', effectiveTenantStatus: 'active' as const,
  permissionCodes: ['assets.manage'] as PermissionCode[], width: null,
};
const file = {
  id: 'file', tenant_id: 'tenant', purpose: 'catalogue_image', storage_key: 'private/source',
  version_id: null, mime_type: 'image/png', byte_size: 123,
};
function storage(cacheControl: string | null = 'private, no-store') {
  return {
    authorizeUpload: vi.fn(),
    authorizeRead: vi.fn().mockResolvedValue({ readUrl: 'https://example.r2.cloudflarestorage.com/object?signature=test', expiresAt: new Date('2030-01-01T00:00:00Z') }),
    readObject: vi.fn(), inspectUploadedObject: vi.fn(),
    headObject: vi.fn().mockResolvedValue({ contentType: 'image/png', contentLength: 123, cacheControl }),
  } satisfies ObjectStorage;
}
beforeEach(() => { vi.clearAllMocks(); mocks.config.DIRECT_STAFF_MEDIA_ENABLED = true; mocks.read.mockResolvedValue(file); mocks.audit.mockResolvedValue(undefined); mocks.paymentReference.mockResolvedValue(false); });
describe('staff direct catalogue media', () => {
  it('issues a 45-second grant only after authorization and safe metadata checks', async () => {
    const provider = storage();
    const result = await authorizeStaffImage(input, provider);
    expect(mocks.read).toHaveBeenCalledWith(expect.anything(), { tenantId: 'tenant', branchId: 'branch', fileId: 'file', permissionCodes: input.permissionCodes });
    expect(provider.authorizeRead).toHaveBeenCalledWith({ storageKey: 'private/source', expiresInSeconds: 45 });
    expect(mocks.audit).toHaveBeenCalledOnce();
    expect(result?.read_url).toContain('r2.cloudflarestorage.com');
  });
  it('reuses the verified derivative metadata without another storage request', async () => {
    mocks.read.mockResolvedValue({ ...file, storage_key: 'tenant-files/tenant/catalogue-images/file/source' });
    const provider = storage();
    provider.headObject.mockResolvedValue({ contentType: 'image/webp', contentLength: 12, cacheControl: 'private, no-store' });
    const result = await authorizeStaffImage({ ...input, width: 320 }, provider);
    expect(result).not.toBeNull();
    expect(provider.headObject).toHaveBeenCalledOnce();
    expect(provider.authorizeRead).toHaveBeenCalledWith({ storageKey: 'tenant-files/tenant/catalogue-images/file/variants/v1/320.webp', expiresInSeconds: 45 });
  });
  it.each([null, 'max-age=0', 'public, max-age=3600'])('falls back when cache policy is unsafe: %s', async (policy) => {
    const provider = storage(policy);
    expect(await authorizeStaffImage(input, provider)).toBeNull();
    expect(provider.authorizeRead).not.toHaveBeenCalled();
  });
  it.each(['payment_receipt', 'storefront_asset', 'measurement_guide'])('never signs other file purposes: %s', async (purpose) => {
    mocks.read.mockResolvedValue({ ...file, purpose });
    const provider = storage();
    expect(await authorizeStaffImage(input, provider)).toBeNull();
    expect(provider.authorizeRead).not.toHaveBeenCalled();
  });
  it('issues a grant for a verified storefront image without payment references', async () => {
    mocks.read.mockResolvedValue({ ...file, purpose: 'storefront_asset' });
    const provider = storage();
    const result = await authorizeStaffImage({ ...input, permissionCodes: ['policies.manage', 'payments.manage'] }, provider);
    expect(result).not.toBeNull();
    expect(mocks.read).toHaveBeenLastCalledWith(expect.anything(), { tenantId: 'tenant', branchId: 'branch', fileId: 'file', permissionCodes: ['policies.manage'] });
    expect(mocks.paymentReference).toHaveBeenCalledOnce();
  });
  it('does not sign a QR-only relationship when policy permission is also present', async () => {
    mocks.read.mockResolvedValueOnce({ ...file, purpose: 'storefront_asset' }).mockResolvedValueOnce(null);
    const provider = storage();
    expect(await authorizeStaffImage({ ...input, permissionCodes: ['policies.manage', 'payments.manage'] }, provider)).toBeNull();
    expect(provider.authorizeRead).not.toHaveBeenCalled();
  });
  it('does not sign a storefront asset that is also linked to payment evidence', async () => {
    mocks.read.mockResolvedValue({ ...file, purpose: 'storefront_asset' });
    mocks.paymentReference.mockResolvedValue(true);
    const provider = storage();
    expect(await authorizeStaffImage({ ...input, permissionCodes: ['policies.manage'] }, provider)).toBeNull();
    expect(provider.authorizeRead).not.toHaveBeenCalled();
  });
  it('denies a missing or unauthorized relationship', async () => {
    mocks.read.mockResolvedValue(null);
    const provider = storage();
    await expect(authorizeStaffImage(input, provider)).rejects.toMatchObject({ name: 'NotFoundError' });
    expect(provider.authorizeRead).not.toHaveBeenCalled();
  });
  it('does not issue direct grants for legacy versioned objects', async () => {
    mocks.read.mockResolvedValue({ ...file, version_id: 'legacy' });
    const provider = storage();
    expect(await authorizeStaffImage(input, provider)).toBeNull();
    expect(provider.authorizeRead).not.toHaveBeenCalled();
  });
  it('uses the streaming fallback when disabled', async () => {
    mocks.config.DIRECT_STAFF_MEDIA_ENABLED = false;
    const provider = storage();
    expect(await authorizeStaffImage(input, provider)).toBeNull();
    expect(mocks.read).not.toHaveBeenCalled();
    expect(provider.authorizeRead).not.toHaveBeenCalled();
  });
});
