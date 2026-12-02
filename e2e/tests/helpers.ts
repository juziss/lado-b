import { expect, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

export const PRINTS_DIR = path.resolve(process.env.PRINTS_DIR ?? '../docs/prints/atual')
mkdirSync(PRINTS_DIR, { recursive: true })

/** Salva um print da página inteira em PRINTS_DIR/<nome>.png */
export async function print(page: Page, name: string) {
  await page.waitForLoadState('networkidle')
  // espera as imagens visíveis terminarem de carregar
  await page.evaluate(() =>
    Promise.all(
      [...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => (i.onload = i.onerror = r))),
    ),
  )
  await page.screenshot({ path: path.join(PRINTS_DIR, `${name}.png`), fullPage: true })
}

export const DEMO = { ana: 'ana@ladob.test', bruno: 'bruno@ladob.test', password: 'password' }

export async function login(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/estante$/)
}

export async function logout(page: Page) {
  await page.getByRole('button', { name: 'Sair' }).first().click()
  await expect(page).toHaveURL(/\/login$/)
}

/** Token salvo pelo app no navegador (para preparar dados pela API quando preciso). */
export async function tokenOf(page: Page): Promise<string> {
  const token = await page.evaluate(() => localStorage.getItem('ladob.token'))
  expect(token).toBeTruthy()
  return token!
}

/** Card de álbum pelo título exato. */
export function albumCard(page: Page, title: string) {
  return page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) }).first()
}

/** Aceita automaticamente os window.confirm (remover disco, apagar opinião). */
export function acceptDialogs(page: Page) {
  page.on('dialog', (d) => d.accept())
}
