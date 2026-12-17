import fs from 'node:fs'
import path from 'node:path'
import type { Page } from '@playwright/test'
import {
  adminPage,
  axeViolations,
  expect,
  horizontalOverflow,
  settled,
  smallTargets,
  test,
  THEMES,
  useTheme,
} from './support'

// Revision v1.3 (SRS section 15): gender structure, buy switch, copy removed in D-03
const AEZY_REGULAR =
  'https://shopee.co.id/No-Void-Minds-AEZY-Regular-T-Shirt-Core-i.462123491.25438116155'
const SHOPIFY_REGULAR = 'https://novoidminds.id/products/uji-aezy-regular'

async function csrfOf(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const me = await fetch('/api/admin/me').then((r) => r.json())
    return me.csrf_token as string
  })
}

test.describe('AC-24 teks yang dihapus (build produksi)', () => {
  test('dist dan prerender kedua bahasa bersih', () => {
    test.skip(!process.env.E2E_BASE_URL, 'Hanya untuk hasil build produksi')
    // FR-165: no trademark sign, written literally, escaped, or as an entity
    const words = /fabric first|bandung|2021|alphas|angels|™|\\u2122|&trade;|&#8482;/i
    const found: string[] = []
    for (const root of ['dist']) {
      for (const file of fs.readdirSync(root, { recursive: true }) as string[]) {
        const full = path.join(root, file)
        if (!fs.statSync(full).isFile() || !/\.(html|js|css|json|xml|txt)$/.test(full)) continue
        const match = fs.readFileSync(full, 'utf8').match(words)
        if (match) found.push(`${full}: ${match[0]}`)
      }
    }
    expect(found).toEqual([])
  })
})

test.describe('FR-142 Produk sebagai landing', () => {
  test('AC-25 semua tech dan collab tampil sekaligus, masing-masing dengan label gender', async ({
    page,
  }) => {
    await page.goto('/produk')
    await settled(page)
    const core = page.getByRole('region', { name: 'Core' })
    await expect(core.getByRole('article')).toHaveCount(10)
    const label = (name: string) =>
      page.getByRole('article', { name, exact: true }).locator('[data-gender]')
    await expect(label('AEZY')).toHaveText('Pria')
    await expect(label('CURFLEX')).toHaveText('Wanita')
    await expect(label('THERCO')).toHaveText('Wanita')
    await expect(label('FLEXE')).toHaveText('Wanita')
    await expect(page.getByText('MELTWRAP')).toHaveCount(0)
    const graphic = page.getByRole('region', { name: 'Graphic' })
    await expect(graphic.getByRole('article')).toHaveCount(10)
    await expect(label('Marvel')).toHaveText('Pria')
    for (const item of await page.getByRole('article').all()) {
      await expect(item.locator('[data-gender]')).toHaveText(/^(Pria|Wanita)(, (Pria|Wanita))?$/)
    }
  })

  test('AC-26 link lama ?tech= menggulir ke item itu, g, line, dan cut diabaikan', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/produk?g=women&line=core&tech=puffmax&cut=regular')
    await settled(page)
    await expect(page.locator('#produk-puffmax')).toBeInViewport()
    await expect(page.locator('#produk-aezy')).not.toBeInViewport()
    // g=women does not filter: the men techs still show
    await expect(page.getByRole('region', { name: 'Core' }).getByRole('article')).toHaveCount(10)

    await page.goto('/produk?g=men&line=graphic&tech=zootopia')
    await settled(page)
    await expect(page.locator('#produk-zootopia')).toBeInViewport()

    // A key that no longer exists, or a broken value, opens the page at the top without an error
    await page.goto('/produk?g=kids&line=x&tech=tidak-ada&cut=y')
    await settled(page)
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport()
  })

  test('keyboard: dari indeks lompat ke kartu, panah memilih potongan, Tab ke tombol beli', async ({
    page,
  }) => {
    await page.goto('/produk')
    await settled(page)
    await page
      .getByRole('navigation', { name: 'Lompat ke kartu tech' })
      .getByRole('link', { name: 'AEZY', exact: true })
      .focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#produk-aezy$/)
    // The card has no control before its cut choice, so the first Tab lands on the picked cut
    await page.keyboard.press('Tab')
    const card = page.getByRole('article', { name: 'AEZY', exact: true })
    const regular = card.getByRole('radio', { name: 'Regular' })
    const polo = card.getByRole('radio', { name: 'Polo' })
    await expect(regular).toBeFocused()
    await expect(regular).toHaveAttribute('aria-checked', 'true')
    // Arrows move choice and focus together and wrap at both ends
    await page.keyboard.press('ArrowRight')
    await expect(polo).toBeFocused()
    await expect(polo).toHaveAttribute('aria-checked', 'true')
    await expect(regular).toHaveAttribute('aria-checked', 'false')
    await page.keyboard.press('ArrowRight')
    await expect(regular).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(polo).toBeFocused()
    // Only the picked cut is a Tab stop, so the next Tab is the one buy button
    await page.keyboard.press('Tab')
    const buy = card.getByRole('link', { name: /^Beli Polo di Shopee, AEZY/ })
    await expect(buy).toBeFocused()
    await expect(buy).toHaveAttribute('href', /Polo/i)
  })

  test('versi Inggris memakai Cut dan label kanal', async ({ page }) => {
    await page.goto('/en/produk')
    await settled(page)
    const card = page.getByRole('article', { name: 'AEZY', exact: true })
    await expect(card.getByText('Available cuts')).toBeVisible()
    await expect(card.getByRole('radio')).toHaveText(['Regular', 'Polo'])
    await expect(card.getByRole('link', { name: /^Buy .*on Shopee/ })).toHaveCount(1)
    await expect(card.getByRole('link', { name: /^Buy Regular on Shopee, AEZY/ })).toBeVisible()
    await expect(page.getByRole('article', { name: 'THERCO', exact: true })).not.toContainText(
      'No cut options',
    )
    await expect(card.locator('[data-gender]')).toHaveText('Men')
  })
})

test.describe('FR-165, FR-166 nama dan logo tech', () => {
  const WITH_LOGO = ['aezy', 'formlock', 'puffmax', 'antshell', 'curflex', 'therco', 'flexe']
  // AEZY 2, AEZY COTTON, and FORMLOCK 2 reuse their family logo with a suffix (FR-171).
  // Every visible tech now has a logo; MELTWRAP is hidden.
  const MARKS = 10

  test('Produk dan Teknologi memakai logo, nama tetap terbaca', async ({ page }) => {
    await page.goto('/produk')
    await settled(page)
    const aezy = page.getByRole('article', { name: 'AEZY', exact: true })
    const logo = aezy.locator('h4 .tech-mark-logo')
    await expect(logo).toHaveAttribute('aria-hidden', 'true')
    await expect(aezy.getByRole('heading', { name: 'AEZY', exact: true })).toBeVisible()
    const flexe = page.getByRole('article', { name: 'FLEXE', exact: true })
    await expect(flexe.locator('h4 .tech-mark-logo')).toBeVisible()
    await expect(flexe.getByRole('heading', { name: 'FLEXE', exact: true })).toBeVisible()
    await expect(page.getByTestId('tech-list').locator('.tech-mark-logo')).toHaveCount(MARKS)

    // Every listed file exists, so no logo is a broken mask
    for (const key of WITH_LOGO) {
      const res = await page.request.get(`/brand/tech/${key}.png`)
      expect(res.ok(), key).toBe(true)
      expect(res.headers()['content-type']).toContain('image/png')
    }

    await page.goto('/teknologi#lab-formlock')
    await settled(page)
    await expect(page.locator('.index-row .tech-mark-logo')).toHaveCount(MARKS)
    const title = page.getByRole('heading', { level: 2, name: 'FORMLOCK', exact: true })
    await expect(title.locator('.tech-mark-logo')).toBeVisible()
    expect((await title.locator('.tech-mark-logo').boundingBox())!.height).toBeGreaterThan(24)
  })

  test('kotak logo berukuran tetap sebelum file dimuat, jadi layout tidak bergeser', async ({
    page,
  }) => {
    // Hold the files back until the box is measured
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route('**/brand/tech/*.png', async (route) => {
      await held
      await route.continue()
    })
    await page.goto('/produk', { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('article', { name: 'CURFLEX', exact: true })).toBeVisible()
    const box = await page
      .getByRole('article', { name: 'CURFLEX', exact: true })
      .locator('.tech-mark-logo')
      .boundingBox()
    expect(box!.height).toBe(24)
    expect(Math.round(box!.width)).toBe(Math.round((24 * 946) / 160))
    release()
    await settled(page)
  })

  for (const theme of THEMES) {
    test(`forced-colors: logo tetap terlihat, tema ${theme}`, async ({ page }) => {
      await useTheme(page, theme)
      await page.emulateMedia({ forcedColors: 'active' })
      await page.goto('/teknologi#lab-aezy')
      await settled(page)
      const look = await page.locator('.tech-panel .tech-mark-logo').evaluate((el) => {
        const style = getComputedStyle(el)
        return {
          fill: style.backgroundColor,
          text: getComputedStyle(el.parentElement!).color,
          mask: style.maskImage || style.getPropertyValue('-webkit-mask-image'),
        }
      })
      expect(look.fill).toBe(look.text)
      expect(look.fill).not.toBe('rgba(0, 0, 0, 0)')
      expect(look.mask).toContain('/brand/tech/aezy.png')
    })
  }
})

test.describe('FR-145, FR-146, FR-183 filter gender', () => {
  test('Teknologi, Beranda, dan Size mengikuti gender', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/teknologi#lab-curflex')
    await settled(page)
    await page.getByRole('group', { name: 'Gender' }).getByRole('button', { name: 'Women' }).click()
    // SRS 15.3 v1.3.2: CURFLEX, THERCO, and FLEXE
    await expect(page.getByText('03 cocok')).toBeVisible()
    await expect(page.locator('#lab-curflex .spec-label')).toHaveText('Women')
    await expect(page.locator('.tech-panel')).toContainText('CURFLEX')

    await page.goto('/')
    await settled(page)
    await page
      .getByRole('group', { name: 'Saring Lab index menurut gender' })
      .getByRole('button', { name: 'Women' })
      .click()
    await expect(page.locator('dd').first()).toHaveText('03')

    await page.goto('/size')
    await settled(page)
    await expect(
      page.getByText('Pilih gender dulu untuk melihat tech dan potongannya.'),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Women' }).click()
    await expect(page.getByLabel('Tech').locator('option')).toHaveText([
      'CURFLEX',
      'THERCO',
      'FLEXE',
    ])
    await expect(page.getByLabel('Potongan').locator('option')).toHaveText([
      'Regular',
      'Fitted',
      'Mini Fitted',
    ])
  })
})

test.describe('FR-150 sampai FR-157 saklar tujuan beli (admin)', () => {
  test('AC-27 saklar shopify memindah tombol yang punya link Shopify, AC-28 host baru menolak host lama', async ({
    browser,
  }) => {
    const { context, page } = await adminPage(browser)
    await page.goto('/admin/pengaturan')
    await settled(page)
    const csrf = await csrfOf(page)
    const headers = { 'X-CSRF-Token': csrf }
    const before = (await (await page.request.get('/api/admin/techs')).json()).find(
      (t: { key: string }) => t.key === 'aezy',
    )
    const shopeeLinks = before.links.filter((l: { channel: string }) => l.channel === 'shopee')
    try {
      const saved = await page.request.patch('/api/admin/techs/aezy', {
        headers,
        data: {
          links: [...shopeeLinks, { fit: 'Regular', url: SHOPIFY_REGULAR, channel: 'shopify' }],
        },
      })
      expect(saved.ok()).toBe(true)

      // The warning names the empty Shopify links before saving, it does not block (FR-155)
      await page.reload()
      await settled(page)
      await page.getByRole('button', { name: 'Pindah ke toko Shopify' }).click()
      const dialog = page.getByRole('alertdialog')
      await expect(dialog).toContainText(/Masih ada \d+ tempat beli tanpa link Shopify/)
      await dialog.getByRole('button', { name: 'Pindah ke toko Shopify' }).click()
      await expect(page.getByText('Tombol beli sekarang menuju toko Shopify NVM.')).toBeVisible()

      const visitor = await browser.newContext({
        baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5175',
      })
      const pub = await visitor.newPage()
      await pub.goto('/produk')
      await settled(pub)
      const card = pub.getByRole('article', { name: 'AEZY', exact: true })
      await expect(
        card.getByRole('link', { name: /^Beli Regular di toko NVM, AEZY/ }),
      ).toHaveAttribute('href', SHOPIFY_REGULAR)
      // Polo has no Shopify link yet, so it falls back to Shopee and the label says so
      await card.getByRole('radio', { name: 'Polo' }).click()
      await expect(card.getByRole('link', { name: /^Beli Polo di Shopee, AEZY/ })).toBeVisible()
      await expect(pub.getByText(/Harga dan stok selalu mengikuti toko NVM/)).toBeVisible()
      await visitor.close()

      // AC-28: after the host changes, a new link on the old host is refused, the stored one stays
      expect(
        (
          await page.request.put('/api/admin/settings/shopify-host', {
            headers,
            data: { host: 'novoidminds.com' },
          })
        ).ok(),
      ).toBe(true)
      const refused = await page.request.patch('/api/admin/techs/aezy', {
        headers,
        data: {
          links: [
            ...shopeeLinks,
            { fit: 'Regular', url: SHOPIFY_REGULAR, channel: 'shopify' },
            {
              fit: 'Polo',
              url: 'https://novoidminds.id/products/uji-aezy-polo',
              channel: 'shopify',
            },
          ],
        },
      })
      expect(refused.status()).toBe(400)
      expect((await refused.json()).error.fields['links_shopify.Polo']).toContain('novoidminds.com')
      const after = (await (await page.request.get('/api/admin/techs')).json()).find(
        (t: { key: string }) => t.key === 'aezy',
      )
      expect(after.links.map((l: { url: string }) => l.url)).toContain(SHOPIFY_REGULAR)

      await page.goto('/admin/audit')
      await settled(page)
      await expect(
        page.getByRole('cell', { name: 'buy-channel', exact: true }).first(),
      ).toBeVisible()
      await expect(
        page.getByRole('cell', { name: 'shopify-host', exact: true }).first(),
      ).toBeVisible()
    } finally {
      await page.request.put('/api/admin/settings/buy-channel', {
        headers,
        data: { channel: 'shopee' },
      })
      await page.request.put('/api/admin/settings/shopify-host', {
        headers,
        data: { host: 'novoidminds.id' },
      })
      const restored = await page.request.patch('/api/admin/techs/aezy', {
        headers,
        data: { links: shopeeLinks },
      })
      expect(restored.ok()).toBe(true)
      expect(
        (await (await page.request.get('/api/techs?lang=id')).json())
          .find((t: { key: string }) => t.key === 'aezy')
          .links.find((l: { fit: string }) => l.fit === 'Regular').url,
      ).toBe(AEZY_REGULAR)
      await context.close()
    }
  })

  test('AC-29 gender dari admin tampil setelah reload dan tercatat', async ({ browser }) => {
    const { context, page } = await adminPage(browser)
    await page.goto('/admin/katalog')
    await settled(page)
    const csrf = await csrfOf(page)
    const flexe = page.locator('li[data-tech="flexe"]')
    try {
      const saved = page.waitForResponse(
        (res) => res.url().endsWith('/api/admin/techs/flexe') && res.request().method() === 'PATCH',
      )
      await flexe.getByRole('checkbox', { name: 'Pria', exact: true }).check()
      expect((await saved).ok()).toBe(true)

      const visitor = await browser.newContext({
        baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5175',
      })
      const pub = await visitor.newPage()
      await pub.goto('/produk')
      await settled(pub)
      // Made for both genders, FLEXE shows once, in the men and women group
      const cards = pub.getByRole('article', { name: 'FLEXE', exact: true })
      await expect(cards).toHaveCount(1)
      await expect(
        pub
          .locator('section[data-group="unisex"]')
          .getByRole('article', { name: 'FLEXE', exact: true }),
      ).toHaveCount(1)
      await expect(cards.first().locator('[data-gender]')).toHaveText('Pria, Wanita')
      await expect(pub.locator('#produk-flexe')).toHaveCount(1)
      await visitor.close()

      await page.goto('/admin/audit')
      await settled(page)
      await expect(page.getByRole('cell', { name: 'flexe', exact: true }).first()).toBeVisible()
    } finally {
      const res = await page.request.patch('/api/admin/techs/flexe', {
        headers: { 'X-CSRF-Token': csrf },
        data: { genders: ['women'] },
      })
      expect(res.ok()).toBe(true)
      await context.close()
    }
  })
})

test.describe('AC-30, AC-31 Produk, Teknologi, dan Size di dua tema dan dua bahasa', () => {
  test.describe.configure({ timeout: 240_000 })
  for (const theme of THEMES) {
    test(`tanpa scroll halaman, target 44 px, axe bersih, tema ${theme}`, async ({ page }) => {
      await useTheme(page, theme)
      const problems: string[] = []
      for (const width of [320, 375, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        for (const route of [
          '/produk',
          '/en/produk',
          '/teknologi',
          '/en/teknologi',
          '/size?g=men',
          '/en/size?g=women',
        ]) {
          await page.goto(route)
          await settled(page)
          const overflow = await horizontalOverflow(page)
          if (overflow > 0) problems.push(`${width} ${route}: overflow ${overflow}px`)
          if (width === 320 || width === 1440) {
            for (const small of await smallTargets(page))
              problems.push(`${width} ${route}: kecil ${small}`)
            for (const v of await axeViolations(page)) problems.push(`${width} ${route}: axe ${v}`)
          }
        }
      }
      expect(problems).toEqual([])
    })
  }
})
