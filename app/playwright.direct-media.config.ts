import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'staff-direct-media-isolated.spec.ts',
  outputDir: './test-results/r2-full-e2e',
  timeout: 300_000,
  reporter: 'line',
  use: { browserName: 'chromium', channel: 'chrome', headless: false, screenshot: 'off', trace: 'off', video: 'off' },
});
