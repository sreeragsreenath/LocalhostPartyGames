import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    viewport: { width: 1920, height: 1080 },
    // Uses the Chrome that is already on a laptop. CI installs Playwright's own browser.
    channel: process.env.CI ? undefined : 'chrome',
    launchOptions: { args: ['--mute-audio'] },
    trace: 'retain-on-failure',
  },
});
