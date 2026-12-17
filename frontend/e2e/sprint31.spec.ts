import fs from 'node:fs'
import path from 'node:path'
import type { Tech } from '../src/api/types'
import {
  EN_ROUTES,
  expect,
  horizontalOverflow,
  PUBLIC_ROUTES,
  settled,
  smallTargets,
  test,
  THEMES,
  useTheme,
} from './support'

// Revision v1.3.4 (SRS 15.12): no code-drawn illustration, Produk for every visitor
const PROD = Boolean(process.env.E2E_BASE_URL)

test.describe('AC-38 tanpa ilustrasi dan PWA', () => {
  test('build produksi: canvas hanya di HTML Beranda, tanpa Swatch, FabricProbe, KnitDivider, dan manifest', () => {
    test.skip(!PROD, 'Hanya untuk hasil build produksi')
    const words = /Swatch|FabricProbe|KnitDivider|knit-bg|rel="manifest"|webmanifest|serviceWorker/
    const homes = [path.join('dist', 'index.html'), path.join('dist', 'en', 'index.html')]
    const found: string[] = []
    for (const file of fs.readdirSync('dist', { recursive: true }) as string[]) {
      const full = path.join('dist', file)
      if (!fs.statSync(full).isFile()) continue
      if (/icon-(192|512)\.png$|manifest|(^|[\\/])sw\.js$/.test(full)) found.push(full)
      if (!/\.(html|js|css|json)$/.test(full)) continue
      const text = fs.readFileSync(full, 'utf8')
      const match = text.match(words)
      if (match) found.push(`${full}: ${match[0]}`)
      // The Knit Field hero is the one canvas, prerendered only into the two Beranda pages
      const canvases = text.match(/<canvas/g)?.length ?? 0
      if (canvases !== (homes.includes(full) ? 1 : 0)) found.push(`${full}: ${canvases} canvas`)
    }
    expect(found).toEqual([])
  })

  test('hanya hero Beranda yang punya canvas, ikon PWA tidak ada', async ({ page, request }) => {
    for (const route of [...PUBLIC_ROUTES, ...EN_ROUTES]) {
      await page.goto(route)
      await settled(page)
      const home = route === '/' || route === '/en'
      await expect(page.locator('canvas'), route).toHaveCount(home ? 1 : 0)
      if (home)
        await expect(page.locator('section.hero > canvas[aria-hidden="true"]')).toHaveCount(1)
      await expect(page.locator('[data-swatch-host], .knit-bg'), route).toHaveCount(0)
    }
    await expect(page.locator('link[rel="manifest"]')).toHaveCount(0)
    for (const icon of ['/icon-192.png', '/icon-512.png']) {
      const res = await request.get(icon)
      // The dev server answers unknown paths with the app shell, never with an image
      expect(res.headers()['content-type'] ?? '', icon).not.toContain('image/png')
    }
  })
})

test('favicon baru: urutan tautan ikon dan SVG sebagai image/svg+xml', async ({
  page,
  request,
}) => {
  await page.goto('/')
  const links = await page
    .locator('head link[rel="icon"], head link[rel="apple-touch-icon"]')
    .evaluateAll((all) => all.map((el) => el.getAttribute('href')))
  expect(links).toEqual([
    '/favicon.ico',
    '/favicon-96.png',
    '/favicon.svg',
    '/apple-touch-icon.png',
  ])
  const svg = await request.get('/favicon.svg')
  expect(svg.status()).toBe(200)
  expect(svg.headers()['content-type']).toContain('image/svg+xml')
  for (const icon of ['/favicon.ico', '/favicon-96.png', '/apple-touch-icon.png']) {
    expect((await request.get(icon)).status(), icon).toBe(200)
  }
  const old = await request.get('/favicon-32.png')
  expect(old.headers()['content-type'] ?? '').not.toContain('image/png')
})

test.describe('AC-39 Produk untuk semua kalangan', () => {
  test('indeks lompat menuju kartu yang ada, satu grid urut nomor', async ({ page }) => {
    const techs = (await (await page.request.get('/api/techs?lang=id')).json()) as Tech[]
    await page.goto('/produk')
    await settled(page)
    const jump = page.getByRole('navigation', { name: 'Lompat ke kartu tech' })
    const links = jump.getByRole('link')
    await expect(links).toHaveCount(techs.length)
    for (const link of await links.all()) {
      const href = (await link.getAttribute('href')) ?? ''
      expect(href).toMatch(/^#produk-/)
      await expect(page.locator(href)).toHaveCount(1)
    }

    // One Core grid in API (sort) order, then Graphic, without gender headings
    const cards = page.getByRole('region', { name: 'Core' }).getByRole('article')
    await expect(cards).toHaveCount(techs.length)
    for (const [index, tech] of techs.entries()) {
      await expect(cards.nth(index)).toHaveAccessibleName(tech.name)
    }
    await expect(page.locator('section[data-group]')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: /^Untuk (pria|wanita)/ })).toHaveCount(0)

    await page.setViewportSize({ width: 375, height: 812 })
    await jump.getByRole('link', { name: 'CURFLEX' }).click()
    await expect(page.locator('#produk-curflex')).toBeInViewport()
  })

  test('kartu: nomor, potongan sebagai pilihan, tombol beli selebar kartu di HP, tautan detail', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/produk')
    await settled(page)
    const card = page.getByRole('article', { name: 'AEZY', exact: true })
    await expect(card.getByRole('radio')).toHaveText(['Regular', 'Polo'])
    await expect(card).toContainText('01')
    const button = card.getByRole('link', { name: /^Beli Regular di Shopee, AEZY/ })
    const [buttonBox, cardBox] = [await button.boundingBox(), await card.boundingBox()]
    // Full width inside the 16 px padding on each side
    expect(buttonBox!.width).toBeGreaterThanOrEqual(cardBox!.width - 2 * 16 - 2)
    const detail = card.getByRole('link', { name: 'Lihat detail AEZY' })
    await expect(detail).toHaveAttribute('href', '/teknologi#lab-aezy')
    // FR-181a: body text of the card is at least 16 px
    const sizes = await card
      .locator('p:not(.spec-label), [role="radio"], a')
      .evaluateAll((all) => all.map((el) => parseFloat(getComputedStyle(el).fontSize)))
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16)
  })

  test('indeks lompat bergeser di dalam wadahnya di 320, halaman tidak', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto('/produk')
    await settled(page)
    const jump = page.getByRole('navigation', { name: 'Lompat ke kartu tech' })
    const sizes = await jump.evaluate((el) => [el.scrollWidth, el.clientWidth])
    expect(sizes[0]).toBeGreaterThan(sizes[1])
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0)
  })

  test('FR-182a foto galeri berdasarkan kategori tanpa peka huruf besar kecil', async ({
    page,
  }) => {
    const image = { src: '/brand/nvm-logo.png', srcset: '/brand/nvm-logo.png 512w' }
    await page.route('**/api/gallery?*', (route) =>
      route.fulfill({
        json: [
          {
            id: 'a',
            category: 'AEZY',
            alt: 'AEZY Regular dipakai di luar ruang',
            caption: '',
            image: { ...image, width: 800, height: 600 },
          },
          {
            id: 'b',
            category: 'aezy',
            alt: 'Foto kedua',
            caption: '',
            image: { ...image, width: 800, height: 600 },
          },
          {
            id: 'c',
            category: 'Event',
            alt: 'Event',
            caption: '',
            image: { ...image, width: 800, height: 600 },
          },
        ],
      }),
    )
    await page.goto('/produk')
    await settled(page)
    const photo = page.getByRole('article', { name: 'AEZY', exact: true }).locator('img')
    await expect(photo).toHaveCount(1)
    await expect(photo).toHaveAttribute('alt', 'AEZY Regular dipakai di luar ruang')
    await expect(photo).toHaveAttribute('loading', 'lazy')
    await expect(photo).toHaveAttribute('width', '800')
    await expect(photo).toHaveAttribute('height', '600')
    // Only the matching tech gets a photo, the rest keep no empty room
    await expect(page.locator('article img')).toHaveCount(1)
    const box = await photo.boundingBox()
    expect(Math.abs(box!.height - (box!.width * 3) / 4)).toBeLessThan(2)
  })

  test('Graphic tanpa gambar karakter', async ({ page }) => {
    await page.goto('/produk')
    await settled(page)
    const graphic = page.getByRole('region', { name: 'Graphic' })
    await expect(graphic.locator('img, svg, picture')).toHaveCount(0)
  })
})

// The rest of AC-40 (Indonesian pages at all widths, English at 320 and 1440, with axe) is in
// public.spec.ts. This covers the English pages at the widths between.
test.describe('AC-40 versi Inggris di lebar tengah', () => {
  test.describe.configure({ timeout: 240_000 })
  for (const theme of THEMES) {
    test(`tema ${theme}: tanpa scroll horizontal dan target 44 px`, async ({ page }) => {
      await useTheme(page, theme)
      const problems: string[] = []
      for (const width of [375, 414, 768, 1024]) {
        await page.setViewportSize({ width, height: 900 })
        for (const route of EN_ROUTES) {
          await page.goto(route)
          await settled(page)
          const overflow = await horizontalOverflow(page)
          if (overflow > 0) problems.push(`${width} ${route}: luber ${overflow}px`)
          for (const target of await smallTargets(page))
            problems.push(`${width} ${route}: ${target}`)
        }
      }
      expect(problems).toEqual([])
    })
  }
})

test.describe('FR-184a konten tetap terlihat', () => {
  test('tanpa IntersectionObserver judul section tetap tampil', async ({ page }) => {
    await page.addInitScript(() => {
      delete (window as { IntersectionObserver?: unknown }).IntersectionObserver
    })
    await page.goto('/brand')
    await settled(page)
    await expect(page.getByRole('heading', { level: 2 })).toBeVisible()
    await expect(page.locator('.reveal-play')).toHaveCount(0)
  })

  test.describe('tanpa JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('halaman prerender terbaca utuh', async ({ page }) => {
      test.skip(!PROD, 'Prerender hanya ada di build produksi')
      for (const route of ['/', '/brand', '/produk']) {
        await page.goto(route)
        await expect(page.getByRole('heading', { level: 1 }), route).toBeVisible()
      }
      await page.goto('/brand')
      await expect(page.getByRole('heading', { level: 2 })).toBeVisible()
    })
  })
})
