import { defineConfig, devices } from '@playwright/test';

const WEB_PORT = process.env.PLAYWRIGHT_WEB_PORT || (process.env.CI ? '3000' : '3001');
const API_PORT = process.env.PLAYWRIGHT_API_PORT || (process.env.CI ? '4000' : '4001');
const baseURL = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60000,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: process.env.CI
    ? [
        {
          command: `cd ../api && npm run test:db:init && npm run start`,
          url: `http://localhost:${API_PORT}/health`,
          reuseExistingServer: false,
          timeout: 180000,
          env: {
            NODE_ENV: 'test',
            PORT: API_PORT,
            OTP_MOCK: 'true',
            JWT_SECRET: 'kongoimmo-test-jwt-secret-regression',
            DATABASE_URL:
              process.env.DATABASE_URL ||
              'postgresql://kongoimmo:kongoimmo_test@127.0.0.1:5432/kongoimmo_test',
            CORS_ORIGINS: baseURL,
          },
        },
        {
          command: `npm run start -- -p ${WEB_PORT}`,
          url: baseURL,
          reuseExistingServer: false,
          timeout: 180000,
          env: {
            NEXT_PUBLIC_API_URL: `http://localhost:${API_PORT}`,
          },
        },
      ]
    : [
        {
          command: `cd ../api && npm run test:db:init && npm run dev`,
          url: `http://localhost:${API_PORT}/health`,
          reuseExistingServer: process.env.PW_REUSE_SERVER === 'true',
          timeout: 180000,
          env: {
            NODE_ENV: 'test',
            PORT: API_PORT,
            OTP_MOCK: 'true',
            JWT_SECRET: 'kongoimmo-test-jwt-secret-regression',
            DATABASE_URL:
              process.env.DATABASE_URL ||
              'postgresql://kongoimmo:kongoimmo_test@127.0.0.1:5435/kongoimmo_test',
            CORS_ORIGINS: baseURL,
          },
        },
        {
          command: `npm run dev -- -p ${WEB_PORT}`,
          url: baseURL,
          reuseExistingServer: process.env.PW_REUSE_SERVER === 'true',
          timeout: 180000,
          env: {
            NEXT_PUBLIC_API_URL: `http://localhost:${API_PORT}`,
          },
        },
      ],
});
