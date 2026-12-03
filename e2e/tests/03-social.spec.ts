import { expect, test, type Page } from '@playwright/test'
import { acceptDialogs, DEMO, login, print } from './helpers'

/** Fluxos sociais com a usuária de exemplo Ana (segue Bruno e Carla pelo seed). */
test.describe.serial('Social (Ana)', () => {
  let page: Page

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage()
    await login(page, DEMO.ana, DEMO.password)
  })

  test.afterAll(async () => page.close())

  test('seguir e deixar de seguir', async () => {
    await page.goto('/amigos')
    const bruno = page.getByRole('region', { name: 'Pessoas' }).getByRole('listitem').filter({ hasText: 'Bruno Souza' })
    await expect(bruno).toBeVisible()

    // o botão só aparece depois de saber se já segue; então garante o estado inicial "seguindo"
    await expect(bruno.getByRole('button', { name: /^(Seguir|Seguindo)$/ })).toBeVisible()
    if (await bruno.getByRole('button', { name: 'Seguir', exact: true }).isVisible()) {
      await bruno.getByRole('button', { name: 'Seguir', exact: true }).click()
    }
    await expect(bruno.getByRole('button', { name: 'Seguindo' })).toBeVisible()

    await bruno.getByRole('button', { name: 'Seguindo' }).click()
    await expect(bruno.getByRole('button', { name: 'Seguir', exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('region', { name: 'Pessoas' }).getByRole('listitem').filter({ hasText: 'Bruno Souza' }).getByRole('button', { name: 'Seguir', exact: true })).toBeVisible()

    await page.getByRole('region', { name: 'Pessoas' }).getByRole('listitem').filter({ hasText: 'Bruno Souza' }).getByRole('button', { name: 'Seguir', exact: true }).click()
    await expect(page.getByRole('region', { name: 'Pessoas' }).getByRole('listitem').filter({ hasText: 'Bruno Souza' }).getByRole('button', { name: 'Seguindo' })).toBeVisible()
  })

  test('quem eu sigo e quem me segue', async () => {
    await page.goto('/amigos')
    const connections = page.getByRole('region', { name: 'Conexões' })
    await expect(connections.getByRole('list', { name: 'Quem eu sigo' }).getByText('Bruno Souza')).toBeVisible()

    await connections.getByRole('button', { name: /Quem me segue/ }).click()
    const followers = connections.getByRole('list', { name: 'Quem me segue' })
    // pelo seed, Bruno e Carla seguem a Ana
    await expect(followers.getByText('Bruno Souza')).toBeVisible()
    await expect(followers.getByText('Carla Mendes')).toBeVisible()
  })

  test('feed de opiniões dos amigos', async () => {
    await page.goto('/amigos')
    await expect(page.getByText('In Rainbows')).toBeVisible() // opinião do Bruno
    await expect(page.getByText('Clube Da Esquina').first()).toBeVisible() // opinião da Carla
    await print(page, '08-amigos-feed')
  })

  test('criar a recomendação da semana', async () => {
    await page.goto('/recomendacoes')
    const select = page.getByRole('combobox')
    await expect(select.locator('option', { hasText: 'Transa' })).toHaveCount(1)
    await select.selectOption({ label: 'Transa — Caetano Veloso' })
    await page.getByPlaceholder('Por quê? (opcional)').fill('Pra ouvir no domingo')
    await page.getByRole('button', { name: /Recomendar|Trocar/ }).click()
    const mine = page.getByRole('region', { name: /minha recomendação/i })
    await expect(mine.getByRole('link', { name: 'Transa' })).toBeVisible()
    await expect(mine.getByText('“Pra ouvir no domingo”')).toBeVisible()
    await expect(mine.getByText(/Recomendação (salva|trocada)\./)).toBeVisible()

    // histórico das semanas anteriores (o seed cria recomendações de semanas passadas)
    const history = page.getByRole('region', { name: 'Semanas anteriores' })
    await expect(history.getByRole('heading', { name: /^Semana de \d{2}\/\d{2}$/ }).first()).toBeVisible()
    await expect(history.getByText('Sua recomendação').first()).toBeVisible()
    await print(page, '09-recomendacoes')
  })

  test('retirar e refazer a recomendação da semana', async () => {
    acceptDialogs(page)
    await page.goto('/recomendacoes')
    const mine = page.getByRole('region', { name: /minha recomendação/i })
    await mine.getByRole('button', { name: 'Retirar' }).click()
    await expect(mine.getByText('Recomendação retirada.')).toBeVisible()
    await expect(mine.getByText('Nada recomendado ainda esta semana.')).toBeVisible()

    await page.getByRole('combobox').selectOption({ label: 'Transa — Caetano Veloso' })
    await mine.getByRole('button', { name: 'Recomendar' }).click()
    await expect(mine.getByRole('link', { name: 'Transa' })).toBeVisible()
  })

  test('compatibilidade com o Bruno', async () => {
    await page.goto('/compatibilidade')
    await page.getByRole('combobox').selectOption({ label: 'Bruno Souza' })
    await expect(page).toHaveURL(/com=2/)
    await expect(page.getByText(/^\d+%$/)).toBeVisible()
    await expect(page.getByText('Ana Lima × Bruno Souza')).toBeVisible()
    await expect(page.getByText('Radiohead')).toBeVisible()
    await print(page, '10-compatibilidade')
  })

  test('perfil próprio e de outra pessoa', async () => {
    await page.goto('/perfil')
    await expect(page.getByRole('heading', { name: 'Ana Lima' })).toBeVisible()
    await expect(page.getByText('ana@ladob.test')).toBeVisible()
    await print(page, '11-perfil')

    await page.goto('/perfil/2')
    await expect(page.getByRole('heading', { name: 'Bruno Souza' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Seguindo' })).toBeVisible()
    await print(page, '12-perfil-outro')
  })

  test('página inexistente', async () => {
    await page.goto('/nao-existe')
    await expect(page.getByText('404')).toBeVisible()
    await print(page, '13-404')
  })
})
