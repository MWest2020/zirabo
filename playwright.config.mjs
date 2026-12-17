// Playwright smoke tests. One browser at a time (workers: 1) to keep memory low.
// The site runs under `wrangler pages dev`, which applies _headers, _routes.json and Functions.
import { defineConfig, devices } from '@playwright/test';

// HB_PORT: another port when 8788 is taken (another worktree's server would be reused otherwise)
const PORT = Number(process.env.HB_PORT) || 8788;
const webkit = process.env.HB_SKIP_WEBKIT ? [] : [
  { name: 'desktop-webkit', use: { ...devices['Desktop Safari'] } },
  { name: 'iphone-webkit', use: { ...devices['iPhone 14'] } },
];

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // the KISS how-to cards (flag 'kiss', on at localhost) count as seen; tests/e2e/kiss.spec.mjs starts without
    storageState: 'tests/e2e/how-seen.json',
    launchOptions: { args: [] },
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'android-chromium', use: { ...devices['Pixel 7'] } },
    ...webkit,
  ],
  webServer: {
    command: `npx wrangler pages dev public --port ${PORT} --ip 0.0.0.0 --show-interactive-dev-session=false`,
    url: `http://localhost:${PORT}/config.json`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
