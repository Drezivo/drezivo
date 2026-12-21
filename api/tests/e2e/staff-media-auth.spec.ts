import { expect, test } from '@playwright/test';

test('anonymous clients cannot obtain staff catalogue grants from the isolated API', async ({ request }) => {
  const response = await request.get('/api/v1/files/media/staff/00000000-0000-4000-8000-000000000101/grant?w=960');
  expect(response.status()).toBe(401);
  expect(response.headers()['cache-control']).toBe('private, no-store');
  expect(await response.json()).toMatchObject({ success: false });
});
