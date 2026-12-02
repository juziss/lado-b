import { expect, test } from '@playwright/test'
import { DEMO, login, logout, print } from './helpers'

test.describe('Autenticação', () => {
  test('landing page', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Criar conta' })).toBeVisible()
    await print(page, '01-landing')
  })

  test('página protegida sem login manda para /login e volta depois do login', async ({ page }) => {
    await page.goto('/amigos')
    await expect(page).toHaveURL(/\/login$/)
    await page.getByLabel('E-mail').fill(DEMO.ana)
    await page.getByLabel('Senha').fill(DEMO.password)
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page).toHaveURL(/\/amigos$/)
  })

  test('cadastro, logout e login de novo', async ({ page }) => {
    const email = `e2e.${Date.now()}@ladob.test`

    await page.goto('/cadastro')
    await print(page, '02-cadastro')
    await page.getByLabel('Nome').fill('Teste E2E')
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Senha (mínimo 8)').fill('senha1234')
    await page.getByLabel('Confirme a senha').fill('senha1234')
    await page.getByRole('button', { name: 'Criar conta' }).click()

    await expect(page).toHaveURL(/\/buscar$/)
    await expect(page.getByRole('complementary', { name: 'Menu principal' })).toContainText('Teste E2E')

    await logout(page)
    // depois do logout, a área logada não abre mais
    await page.goto('/estante')
    await expect(page).toHaveURL(/\/login$/)

    await login(page, email, 'senha1234')
    await expect(page.getByRole('heading', { name: 'Minha estante' })).toBeVisible()
  })

  test('erros: senha errada e campo vazio', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('E-mail').fill(DEMO.ana)
    await page.getByLabel('Senha').fill('senha-errada')
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page.getByText('E-mail ou senha inválidos.')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
    await print(page, '03-login-erro')

    // campo vazio: o navegador bloqueia o envio
    await page.getByLabel('Senha').fill('')
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page).toHaveURL(/\/login$/)
    expect(await page.getByLabel('Senha').evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true)

    // cadastro com e-mail já usado: erro vindo da API
    await page.goto('/cadastro')
    await page.getByLabel('Nome').fill('Duplicada')
    await page.getByLabel('E-mail').fill(DEMO.ana)
    await page.getByLabel('Senha (mínimo 8)').fill('senha1234')
    await page.getByLabel('Confirme a senha').fill('senha1234')
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByText(/já se encontra registrado/)).toBeVisible()
  })

  test('tela de login', async ({ page }) => {
    await page.goto('/login')
    await print(page, '04-login')
  })
})
