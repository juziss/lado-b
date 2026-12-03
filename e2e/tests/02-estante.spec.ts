import { expect, test, type Page } from '@playwright/test'
import { acceptDialogs, albumCard, login, print, tokenOf } from './helpers'

/**
 * Fluxo da estante com um usuário novo (estante vazia):
 * busca, detalhe, prévia, adicionar, duplicado, nota, favorito, remover, opiniões.
 */
test.describe.serial('Estante e opiniões', () => {
  const run = Date.now()
  const email = `e2e.estante.${run}@ladob.test`
  const OPINION = `Disco perfeito pra dançar (#${run}).`
  const EDITED = `Ouvi de novo hoje (#${run}).`
  const ALBUM = { id: 302127, title: 'Discovery', search: 'Daft Punk Discovery' }
  let page: Page

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage()
    acceptDialogs(page)
    await page.goto('/cadastro')
    await page.getByLabel('Nome').fill('Estante E2E')
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Senha (mínimo 8)').fill('senha1234')
    await page.getByLabel('Confirme a senha').fill('senha1234')
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page).toHaveURL(/\/buscar$/)
  })

  test.afterAll(async () => page.close())

  test('estante vazia', async () => {
    await page.goto('/estante')
    await expect(page.getByText('Sua estante está vazia.')).toBeVisible()
  })

  test('buscar álbum e abrir o detalhe', async () => {
    await page.goto('/buscar')
    await page.getByPlaceholder('Álbum ou artista…').fill(ALBUM.search)
    await page.getByRole('button', { name: 'Buscar' }).click()
    await expect(albumCard(page, ALBUM.title)).toBeVisible()
    await print(page, '05-buscar')

    await albumCard(page, ALBUM.title).getByRole('link').click()
    await expect(page).toHaveURL(new RegExp(`/album/${ALBUM.id}$`))
    await expect(page.getByRole('heading', { name: ALBUM.title, level: 1 })).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'One More Time' })).toBeVisible()
  })

  test('tocar e pausar a prévia', async () => {
    const track = page.getByRole('listitem').filter({ hasText: 'One More Time' })
    // o MP3 de 30s do Deezer é realmente baixado
    const mp3 = page.waitForResponse((r) => r.url().includes('preview') && r.url().includes('.mp3'))
    const disc = page.locator('.vinyl__disc').first()
    const angleBefore = await disc.evaluate((el) => getComputedStyle(el).transform)
    await track.getByRole('button', { name: /ouvir/ }).click()
    expect((await mp3).status()).toBeLessThan(400)
    await expect(track.getByRole('button', { name: /pausar/ })).toBeVisible()
    // o vinil do cabeçalho gira enquanto a prévia toca
    await expect.poll(() => disc.evaluate((el) => getComputedStyle(el).transform)).not.toBe(angleBefore)
    await page.waitForTimeout(1500)
    await expect(track.getByRole('button', { name: /pausar/ })).toBeVisible() // continua tocando
    await track.getByRole('button', { name: /pausar/ }).click()
    await expect(track.getByRole('button', { name: /ouvir/ })).toBeVisible()
    // pausado, o disco para no ponto em que estava (não volta ao zero)
    await page.waitForTimeout(300)
    const stopped = await disc.evaluate((el) => getComputedStyle(el).transform)
    await page.waitForTimeout(600)
    expect(await disc.evaluate((el) => getComputedStyle(el).transform)).toBe(stopped)
    expect(stopped).not.toBe(angleBefore)
  })

  test('adicionar à estante pelo detalhe e dar nota', async () => {
    await page.getByRole('button', { name: '+ Adicionar à estante' }).click()
    await expect(page.getByText('Adicionado à estante.')).toBeVisible()
    await page.getByRole('button', { name: '4 estrelas' }).click()
    await expect(page.getByText('Nota salva.')).toBeVisible()
    await expect(page.getByRole('group', { name: 'Nota 4 de 5' })).toBeVisible()
  })

  test('escrever, editar e apagar opinião', async () => {
    await page.getByLabel('Nova opinião').fill(OPINION)
    await page.getByRole('button', { name: 'Publicar' }).click()
    const mine = page.getByTestId('opinion').filter({ hasText: OPINION })
    await expect(mine).toBeVisible()
    // o retorno aparece junto do formulário, não no topo da página
    await expect(page.getByRole('region', { name: 'Opiniões' }).getByText('Opinião publicada.')).toBeVisible()

    // com o mini player aberto, rolar até o fim: ele não cobre a última opinião
    const player = page.getByRole('complementary', { name: 'Prévia tocando' })
    await expect(player).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(300)
    const playerBox = (await player.boundingBox())!
    const opinionBox = (await mine.boundingBox())!
    expect(opinionBox.y + opinionBox.height).toBeLessThanOrEqual(playerBox.y)
    await print(page, '06-album-detalhe')

    await mine.getByRole('button', { name: 'Editar' }).click()
    await page.getByLabel('Editar opinião').fill(`${OPINION} ${EDITED}`)
    await page.getByRole('button', { name: 'Salvar' }).click()
    const edited = page.getByTestId('opinion').filter({ hasText: EDITED })
    await expect(edited).toBeVisible()

    // persiste depois de recarregar
    await page.reload()
    await expect(page.getByTestId('opinion').filter({ hasText: EDITED })).toBeVisible()

    await page.getByTestId('opinion').filter({ hasText: EDITED }).getByRole('button', { name: 'Apagar' }).click()
    await expect(page.getByTestId('opinion').filter({ hasText: EDITED })).toHaveCount(0)
    await page.reload()
    await expect(page.getByTestId('opinion').filter({ hasText: EDITED })).toHaveCount(0)
  })

  test('adicionar pela busca e erro de álbum duplicado', async () => {
    await page.goto('/buscar?q=Clube%20da%20Esquina%20Milton')
    const card = albumCard(page, 'Clube Da Esquina')
    await expect(card).toBeVisible()

    // simula outra aba que já adicionou o mesmo álbum
    const token = await tokenOf(page)
    const deezerId = Number((await card.getByRole('link').getAttribute('href'))!.split('/').pop())
    const res = await page.request.post('/api/estante/discs', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      data: { deezer_album_id: deezerId },
    })
    expect(res.status()).toBe(201)

    await card.getByRole('button', { name: '+ Adicionar' }).click()
    await expect(page.getByText('Esse álbum já está na sua estante.')).toBeVisible()
  })

  test('estante: nota, favoritar e remover', async () => {
    await page.goto('/estante')
    await expect(page.getByText('2 discos')).toBeVisible()
    const shelf = page.getByRole('list', { name: 'Discos na estante' })
    const selected = page.getByRole('complementary', { name: 'Disco selecionado' })

    // abre a lombada do disco
    await shelf.getByRole('button', { name: /^Discovery —/ }).click()
    await expect(selected.getByRole('heading', { name: ALBUM.title })).toBeVisible()

    await selected.getByRole('button', { name: '5 estrelas' }).click()
    await expect(selected.getByRole('group', { name: 'Nota 5 de 5' })).toBeVisible()
    await selected.getByRole('button', { name: 'Favoritar' }).click()
    await expect(selected.getByRole('button', { name: 'Remover dos favoritos' })).toBeVisible()

    // corrigir o gênero (PATCH /discs/{id} com genre)
    await selected.getByLabel('Gênero').fill('French House')
    await selected.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByText('Gênero salvo.')).toBeVisible()

    // persistiu
    await page.reload()
    await shelf.getByRole('button', { name: /^Discovery —/ }).click()
    await expect(selected.getByRole('group', { name: 'Nota 5 de 5' })).toBeVisible()
    await expect(selected.getByLabel('Gênero')).toHaveValue('French House')
    await print(page, '07-estante')

    const favorites = page.getByRole('button', { name: 'Só favoritos' })
    await favorites.click()
    await expect(favorites).toHaveAttribute('aria-pressed', 'true')
    await expect(shelf.getByRole('listitem')).toHaveCount(1)
    await favorites.click()
    await expect(shelf.getByRole('listitem')).toHaveCount(2)

    await shelf.getByRole('button', { name: /^Clube Da Esquina —/ }).click()
    await selected.getByRole('button', { name: 'Remover da estante' }).click()
    await expect(shelf.getByRole('listitem')).toHaveCount(1)
    await page.reload()
    await expect(shelf.getByRole('listitem')).toHaveCount(1)
  })
})

test('login de usuário existente continua funcionando', async ({ page }) => {
  await login(page, 'bruno@ladob.test', 'password')
})
