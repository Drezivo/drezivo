import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: '../app/test-results/r2-media-api',
  reporter: 'line',
  use: { baseURL: 'http://127.0.0.1:44873', screenshot: 'off', trace: 'off', video: 'on' },
});
