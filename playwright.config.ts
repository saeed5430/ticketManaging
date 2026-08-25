import { defineConfig, devices } from '@playwright/test';

import {
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
  E2E_API_PORT,
  E2E_APP_PORT,
  E2E_BETTER_AUTH_SECRET,
  TEST_DATABASE_URL
} from './e2e/test-env.js';

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  retries: isCI ? 2 : 0,
  workers: isCI ? 1 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: isCI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${E2E_APP_PORT}`,
    trace: 'retain-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      name: 'api',
      command: 'npm run start:e2e --workspace=server',
      url: `http://localhost:${E2E_API_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        NODE_ENV: 'test',
        PORT: String(E2E_API_PORT),
        DATABASE_URL: TEST_DATABASE_URL,
        BETTER_AUTH_SECRET: E2E_BETTER_AUTH_SECRET,
        BETTER_AUTH_URL: `http://localhost:${E2E_API_PORT}`,
        ADMIN_EMAIL: E2E_ADMIN_EMAIL,
        ADMIN_PASSWORD: E2E_ADMIN_PASSWORD
      }
    },
    {
      name: 'client',
      command: `npm run dev --workspace=client -- --port ${E2E_APP_PORT} --strictPort`,
      url: `http://localhost:${E2E_APP_PORT}`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        VITE_API_TARGET: `http://localhost:${E2E_API_PORT}`
      }
    }
  ]
});
