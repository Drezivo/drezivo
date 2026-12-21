import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';

const requireApi = createRequire(resolve(process.cwd(), '../api/package.json'));
const { Client } = requireApi('pg') as { Client: new (options: { connectionString: string }) => { connect(): Promise<void>; query<T>(sql: string, values: string[]): Promise<{ rows: T[] }>; end(): Promise<void> } };

test('staff catalogue renders an authorized direct R2 image and records its read', async ({ browser }, testInfo) => {
  const fixturePath = process.env['DREZIVO_MEDIA_E2E_FIXTURE'];
  const databaseUrl = process.env['TEST_DATABASE_URL'];
  if (!fixturePath || databaseUrl !== 'postgresql://postgres@127.0.0.1:55432/drezivo_media_test') {
    throw new Error('This test requires the freshly created isolated fixture and database.');
  }
  const fixture = JSON.parse(await readFile(fixturePath, 'utf8')) as { fileId: string; tenantId: string; orgId: string };
  const loginContext = await browser.newContext({ baseURL: 'http://localhost:3333' });
  const login = await loginContext.newPage();
  await login.goto('/sign-in');
  console.log('Complete sign-in in the Google Chrome test window. The login itself is not recorded.');
  await login.waitForFunction(() => Boolean((window as unknown as { Clerk?: { user?: unknown } }).Clerk?.user), null, { timeout: 240_000 });
  // Clerk may redirect immediately after sign-in, destroying the page context.
  // Retry organization selection across those navigations before recording starts.
  await expect(async () => {
    await login.waitForFunction(() => Boolean((window as unknown as { Clerk?: { user?: unknown } }).Clerk?.user), null, { timeout: 10_000 });
    await login.evaluate(async (organization) => {
      const clerk = (window as unknown as { Clerk: { organization?: { id: string }; setActive: (value: { organization: string }) => Promise<void> } }).Clerk;
      if (clerk.organization?.id !== organization) await clerk.setActive({ organization });
    }, fixture.orgId);
  }).toPass({ timeout: 60_000 });
  const storageState = await loginContext.storageState();
  await loginContext.close();

  const context = await browser.newContext({ baseURL: 'http://localhost:3333', storageState, recordVideo: { dir: testInfo.outputPath('video') } });
  try {
    const page = await context.newPage();
    const grant = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return url.origin === 'http://localhost:44873' && url.pathname.endsWith('/' + fixture.fileId + '/grant');
    }, { timeout: 90_000 });
    await page.goto('/inventory');
    const image = page.locator('img[alt="Emerald Gown catalogue photo"]:visible').first();
    await expect(image).toBeVisible({ timeout: 90_000 });
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0 && new URL(el.currentSrc).hostname.endsWith('.r2.cloudflarestorage.com'))).toBe(true);
    expect((await grant).status()).toBe(200);
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    try {
      const result = await client.query<{ recorded: boolean }>(
        "SELECT EXISTS (SELECT 1 FROM audit_event WHERE tenant_id=$1 AND entity_id=$2 AND action='file.read.opened') AS recorded",
        [fixture.tenantId, fixture.fileId],
      );
      expect(result.rows[0]?.recorded).toBe(true);
    } finally { await client.end(); }
  } finally { await context.close(); }
});
