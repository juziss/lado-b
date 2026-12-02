import { defineConfig, devices } from '@playwright/test'

/**
 * Testes de ponta a ponta do Lado B, rodando contra o docker-compose de pé.
 *   E2E_BASE_URL  URL do gateway (padrão http://localhost:8080)
 *   PRINTS_DIR    pasta dos prints de cada tela (padrão ../docs/prints/atual)
 */
export default defineConfig({
  testDir: './tests',
  globalTeardown: './global-teardown.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'report' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8080',
    locale: 'pt-BR',
    viewport: { width: 1366, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 } } }],
})
