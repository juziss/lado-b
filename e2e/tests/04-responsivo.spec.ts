import { expect, test } from '@playwright/test'
import { DEMO, login, print, tokenOf } from './helpers'

/**
 * As telas principais em tablet (1024px, menu em trilho) e celular (390px, menu em
 * gaveta): nenhuma pode ficar mais larga que a janela. Salva um print de cada.
 */
const WIDTHS = [1024, 390]

for (const width of WIDTHS) {
  test(`telas em ${width}px sem rolagem horizontal`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await login(page, DEMO.ana, DEMO.password)

    const discs = await page.request.get('/api/estante/discs?per_page=1', {
      headers: { Authorization: `Bearer ${await tokenOf(page)}`, Accept: 'application/json' },
    })
    const albumId = (await discs.json()).data[0].deezer_album_id as number

    const screens: [string, string, string][] = [
      ['estante', '/estante', 'Minha estante'],
      ['album', `/album/${albumId}`, 'Faixas'],
      ['amigos', '/amigos', 'Amigos'],
      ['recomendacoes', '/recomendacoes', 'Recomendação da semana'],
      ['compatibilidade', '/compatibilidade?com=2', 'Compatibilidade'],
      ['perfil', '/perfil', 'Ana Lima'],
    ]

    for (const [name, url, heading] of screens) {
      await page.goto(url)
      await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible()
      await page.waitForLoadState('networkidle')
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(scrollWidth, `${name} em ${width}px`).toBeLessThanOrEqual(width)
      await print(page, `${width}-${name}`)
    }

    // no celular, o menu é uma gaveta que abre pelo botão da barra superior
    if (width < 768) {
      await page.getByRole('button', { name: 'Abrir menu' }).click()
      await expect(page.getByRole('link', { name: 'Recomendações' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('link', { name: 'Recomendações' })).toBeHidden()
    }
  })
}
