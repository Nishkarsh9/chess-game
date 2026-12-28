import { defineConfig, devices } from '@playwright/test';

// Set BASE_URL to test a deployed site; otherwise the local build in dist/ is served.
const deployedUrl = process.env.BASE_URL;
const localUrl = 'http://localhost:4173';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: deployedUrl ?? localUrl, channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: deployedUrl
    ? undefined
    : { command: 'npm run preview -- --port 4173 --strictPort', url: localUrl },
});
