import { defineConfig, devices } from '@playwright/test';
import * as fs from 'fs';

// Ubuntu 26.04 LTS workaround
if (process.platform === 'linux') {
  try {
    const osRelease = require('child_process').execSync('grep ^VERSION= /etc/os-release').toString();
    if (osRelease.includes('26.04')) {
      process.env.PLAYWRIGHT_HOST_PLATFORM_OVERRIDE = 'ubuntu24.04-x64';
      console.log('⚠️  Ubuntu 26.04 detected - using PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64 workaround');
    }
  } catch (e) {}
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  use: {
    baseURL: process.env.PLAYWRIGHT_TEST_BASE_URL || 'https://oc-test-1.vercel.app',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
      },
      dependencies: ['setup'],
    },
    {
      name: 'chrome',
      use: {
        ...devices['Desktop Chrome'],
      },
      dependencies: ['setup'],
    },
  ],
});
