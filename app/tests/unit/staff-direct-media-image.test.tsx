import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ getToken: vi.fn(async () => 'test-token') }));
vi.mock('@clerk/nextjs', () => ({ useAuth: () => auth }));
let StaffMediaImage: typeof import('@/components/ui/staff-media-image').StaffMediaImage;
const source = 'http://localhost:4000/api/v1/files/media/staff/00000000-0000-4000-8000-000000000101?branch_id=00000000-0000-4000-8000-000000000102&w=960';
const direct = 'https://bucket.account.r2.cloudflarestorage.com/test-image?test=grant';
function grant(url: string | null = direct) {
  return { ok: true, json: async () => ({ success: true, data: url ? { read_url: url, expires_at: new Date(Date.now() + 45_000).toISOString() } : null }) };
}
beforeAll(async () => {
  vi.stubEnv('NEXT_PUBLIC_API_ORIGIN', 'http://localhost:4000');
  vi.stubEnv('NEXT_PUBLIC_DIRECT_STAFF_MEDIA_ENABLED', 'true');
  ({ StaffMediaImage } = await import('@/components/ui/staff-media-image'));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe('direct staff media', () => {
  it('uses an authenticated grant and renders a direct image', async () => {
    const fetchMock = vi.fn().mockResolvedValue(grant());
    vi.stubGlobal('fetch', fetchMock);
    render(<StaffMediaImage src={source} alt="Clothing" />);
    await waitFor(() => expect(screen.getByRole('img', { name: 'Clothing' })).toHaveAttribute('src', direct));
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/grant?w=960');
    expect(fetchMock.mock.calls[0]?.[1].headers).toMatchObject({ Authorization: 'Bearer test-token', 'X-Drezivo-Branch-Id': '00000000-0000-4000-8000-000000000102' });
    expect(screen.getByRole('img', { name: 'Clothing' })).toHaveAttribute('referrerPolicy', 'no-referrer');
  });
  it('refreshes a failed direct link and eventually falls back to authenticated streaming', async () => {
    const blob = new Blob(['image'], { type: 'image/png' });
    const fetchMock = vi.fn().mockResolvedValueOnce(grant()).mockResolvedValueOnce(grant()).mockResolvedValueOnce({ ok: true, headers: new Headers({ 'content-type': 'image/png' }), blob: async () => blob });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:stream'), revokeObjectURL: vi.fn() }));
    render(<StaffMediaImage src={source} alt="Clothing" />);
    await waitFor(() => expect(screen.getByRole('img', { name: 'Clothing' })).toHaveAttribute('src', direct));
    fireEvent.error(screen.getByRole('img', { name: 'Clothing' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByRole('img', { name: 'Clothing' })).toHaveAttribute('src', direct));
    fireEvent.error(screen.getByRole('img', { name: 'Clothing' }));
    await waitFor(() => expect(screen.getByRole('img', { name: 'Clothing' })).toHaveAttribute('src', 'blob:stream'));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
  it('does not render a grant from an unrelated host', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(grant('https://other.example/image')).mockResolvedValueOnce({ ok: false, status: 404 });
    vi.stubGlobal('fetch', fetchMock);
    render(<StaffMediaImage src={source} alt="Clothing" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('img', { name: 'Clothing' }).tagName).toBe('SPAN');
  });
});
