import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  timeout: 45000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel: process.env.FORMA_CHROME_CHANNEL || undefined,
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
    trace: 'retain-on-failure',
  },
  projects: [320, 375, 768, 1024, 1440].map((width) => ({
    name: String(width),
    use: { viewport: { width, height: 1000 } },
  })),
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5173/api/products',
    reuseExistingServer: !process.env.CI,
  },
});
