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
    const words = /fabric first|bandung|2021|alphas|angels/i
    const found: string[] = []
    for (const root of ['dist', 'dist-ssr']) {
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

test.describe('FR-142 pemilih Produk', () => {
  test('AC-25 Women Core hanya CURFLEX, Women Graphic kosong dengan tombol kembali', async ({
    page,
  }) => {
    await page.goto('/produk?g=women&line=core')
    await settled(page)
    const row = page.getByRole('group', { name: 'Pilih tech' })
    await expect(row.getByRole('button')).toHaveText(['CURFLEX™'])

    await page.goto('/produk?g=women&line=graphic')
    await settled(page)
    await expect(page.getByText('Belum ada produk untuk pilihan ini')).toBeVisible()
    await page.getByRole('button', { name: 'Kembali ke pilihan sebelumnya' }).click()
    await expect(page).toHaveURL(/\/produk\?g=women$/)
    await expect(page.getByRole('group', { name: 'Pilih lini' })).toBeVisible()
  })

  test('AC-26 link yang dibagikan membuka pilihan yang sama, Back kembali satu tingkat', async ({
    page,
  }) => {
    await page.goto('/produk?g=men&line=core&tech=aezy&cut=regular')
    await settled(page)
    const trail = page.getByRole('navigation', { name: 'Pilihan produk' })
    await expect(trail.getByRole('button')).toHaveText([/Men/, /Core/, /AEZY™/, /Regular/])
    await expect(page.locator('article li[aria-current="true"]')).toContainText('Regular')

    await page.goto('/produk')
    await settled(page)
    await page.getByRole('button', { name: 'Men', exact: true }).click()
    await expect(page).toHaveURL(/\?g=men$/)
    await page.getByRole('button', { name: /^Core/ }).click()
    await expect(page).toHaveURL(/\?g=men&line=core$/)
    await page.getByRole('button', { name: 'AEZY™', exact: true }).click()
    await expect(page).toHaveURL(/\?g=men&line=core&tech=aezy$/)
    await page.goBack()
    await expect(page).toHaveURL(/\?g=men&line=core$/)
    await page.goBack()
    await expect(page).toHaveURL(/\?g=men$/)
  })

  test('query yang tidak valid dibersihkan ke tingkat valid terakhir', async ({ page }) => {
    await page.goto('/produk?g=men&line=core&tech=meltwrap&cut=regular')
    await settled(page)
    await expect(page).toHaveURL(/\/produk\?g=men&line=core$/)
    await page.goto('/produk?g=kids&line=core')
    await settled(page)
    await expect(page).toHaveURL(/\/produk$/)
  })

  test('keyboard penuh: Tab ke pilihan, Enter dan Space memilih', async ({ page }) => {
    await page.goto('/produk')
    await settled(page)
    const men = page.getByRole('button', { name: 'Men', exact: true })
    await men.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\?g=men$/)
    const core = page.getByRole('button', { name: /^Core/ })
    await core.focus()
    await page.keyboard.press('Space')
    await expect(page).toHaveURL(/\?g=men&line=core$/)
    // The trail is a row of buttons too: back to the gender level from the keyboard
    const genderStep = page.getByRole('button', { name: 'Gender: Men, ubah pilihan' })
    await genderStep.focus()
    await expect(genderStep).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/produk$/)
  })

  test('versi Inggris memakai Cut dan label kanal', async ({ page }) => {
    await page.goto('/en/produk?g=men&line=core&tech=aezy')
    await settled(page)
    await expect(page.getByRole('heading', { name: '04 Choose a cut' })).toBeVisible()
    await expect(page.locator('article').getByRole('link', { name: /^Buy on Shopee/ })).toHaveCount(
      2,
    )
  })
})

test.describe('FR-145, FR-146, FR-183 filter gender', () => {
  test('Teknologi, Beranda, dan Size mengikuti gender', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/teknologi#lab-curflex')
    await settled(page)
    await page.getByRole('group', { name: 'Gender' }).getByRole('button', { name: 'Women' }).click()
    await expect(page.getByText('01 cocok')).toBeVisible()
    await expect(page.locator('#lab-curflex .spec-label')).toHaveText('Women')
    await expect(page.locator('.tech-panel')).toContainText('CURFLEX™')

    await page.goto('/')
    await settled(page)
    await page
      .getByRole('group', { name: 'Saring Lab index menurut gender' })
      .getByRole('button', { name: 'Women' })
      .click()
    await expect(page.locator('dd').first()).toHaveText('01')

    await page.goto('/size')
    await settled(page)
    await expect(
      page.getByText('Pilih gender dulu untuk melihat tech dan potongannya.'),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Women' }).click()
    await expect(page.getByLabel('Tech').locator('option')).toHaveText(['CURFLEX™'])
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
      const dialog = page.getByRole('dialog')
      await expect(dialog).toContainText(/Masih ada \d+ tempat beli tanpa link Shopify/)
      await dialog.getByRole('button', { name: 'Pindah ke toko Shopify' }).click()
      await expect(page.getByText('Tombol beli sekarang menuju toko Shopify NVM.')).toBeVisible()

      const visitor = await browser.newContext({
        baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5175',
      })
      const pub = await visitor.newPage()
      await pub.goto('/produk?g=men&line=core&tech=aezy')
      await settled(pub)
      const card = pub.locator('article')
      await expect(card.getByRole('link', { name: /^Beli di toko NVM, Regular/ })).toHaveAttribute(
        'href',
        SHOPIFY_REGULAR,
      )
      await expect(card.getByRole('link', { name: /^Beli di Shopee, Polo/ })).toBeVisible()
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
      await flexe.getByRole('checkbox', { name: 'Women' }).check()
      expect((await saved).ok()).toBe(true)

      const visitor = await browser.newContext({
        baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5175',
      })
      const pub = await visitor.newPage()
      await pub.goto('/produk?g=women&line=core')
      await settled(pub)
      await expect(pub.getByRole('group', { name: 'Pilih tech' }).getByRole('button')).toHaveText([
        'CURFLEX™',
        'FLEXE™',
      ])
      await visitor.close()

      await page.goto('/admin/audit')
      await settled(page)
      await expect(page.getByRole('cell', { name: 'flexe', exact: true }).first()).toBeVisible()
    } finally {
      const res = await page.request.patch('/api/admin/techs/flexe', {
        headers: { 'X-CSRF-Token': csrf },
        data: { genders: ['men'] },
      })
      expect(res.ok()).toBe(true)
      await context.close()
    }
  })
})

test.describe('AC-30, AC-31 pemilih di dua tema dan dua bahasa', () => {
  test.describe.configure({ timeout: 240_000 })
  for (const theme of THEMES) {
    test(`tanpa scroll halaman, target 44 px, axe bersih, tema ${theme}`, async ({ page }) => {
      await useTheme(page, theme)
      const problems: string[] = []
      for (const width of [320, 375, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        for (const route of [
          '/produk?g=men&line=core&tech=aezy&cut=regular',
          '/en/produk?g=women&line=graphic',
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
