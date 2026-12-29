import { defineConfig } from '@playwright/test'

const port = process.env.PLAYWRIGHT_PORT ?? '4173'
const remoteBaseUrl = process.env.PLAYWRIGHT_BASE_URL
const baseURL = remoteBaseUrl ?? `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests/production-e2e',
  preserveOutput: 'always',
  use: { baseURL },
  ...(remoteBaseUrl ? {} : {
    webServer: {
      command: `npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
      url: baseURL,
      reuseExistingServer: true,
    },
  }),
})
