import { defineConfig } from '@playwright/test';

if (!process.env.SINFONIA_TEST_OUTPUT) throw new Error('Usa npm run test:e2e');

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: process.env.SINFONIA_TEST_OUTPUT,
  reporter: 'list',
  workers: 2,
  use: { browserName: 'chromium', trace: 'retain-on-failure' },
});
