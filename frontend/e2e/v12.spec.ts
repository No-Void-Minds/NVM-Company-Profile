import { EN_ROUTES, expect, PUBLIC_ROUTES, settled, test, useTheme } from './support'

const PROD = Boolean(process.env.E2E_BASE_URL)

test.describe('AC-17 tema', () => {
  test('pengunjung baru melihat tema terang', async ({ page }) => {
    await page.goto('/')
    await settled(page)
    const html = page.locator('html')
    await expect(html).not.toHaveAttribute('data-theme', 'dark')
    await expect(html).toHaveCSS('color-scheme', 'light')
    await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(243, 242, 238)')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f3f2ee')
    await expect(page.getByRole('button', { name: 'Tema gelap' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  test('pilih gelap, reload, tetap gelap tanpa kedip', async ({ page }) => {
    // Records the theme when <body> is created, after the head script and before any paint.
    await page.addInitScript(() => {
      new MutationObserver((records, observer) => {
        if (document.body) {
          ;(window as unknown as { themeAtBody: string }).themeAtBody =
            document.documentElement.dataset.theme ?? 'light'
          observer.disconnect()
        }
      }).observe(document, { childList: true, subtree: true })
    })
    await page.goto('/teknologi')
    await settled(page)
    const toggle = page.getByRole('button', { name: 'Tema gelap' })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#08090b')

    await page.reload()
    expect(
      await page.evaluate(() => (window as unknown as { themeAtBody: string }).themeAtBody),
    ).toBe('dark')
    await settled(page)
    await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(8, 9, 11)')
    await expect(page.getByRole('button', { name: 'Tema gelap' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#08090b')

    await page.getByRole('button', { name: 'Tema gelap' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })

  test('storage diblokir: tema terang tetap jalan, tombol tetap bekerja', async ({ page }) => {
    // The Vite dev client reads localStorage itself, so only the built site is judged here
    test.skip(!PROD, 'klien dev Vite ikut membaca localStorage')
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('blocked', 'SecurityError')
        },
      })
    })
    await page.goto('/')
    await settled(page)
    await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(243, 242, 238)')
    await page.getByRole('button', { name: 'Tema gelap' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })

  test('FR-104 logo memakai warna teks tema', async ({ page }) => {
    await page.goto('/')
    const logo = page.locator('.brand-logo')
    await expect(logo).toHaveCSS('background-color', 'rgb(17, 19, 23)')
    await page.getByRole('button', { name: 'Tema gelap' }).click()
    await expect(logo).toHaveCSS('background-color', 'rgb(232, 235, 239)')
  })

  test('FR-102 skrip tema lolos CSP di build produksi', async ({ page }) => {
    test.skip(!PROD, 'CSP hanya dipasang oleh Nginx dan serve-dist')
    const response = await page.goto('/')
    expect(response?.headers()['content-security-policy']).toContain("'sha256-")
    await useTheme(page, 'dark')
    await page.goto('/brand')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })
})

test.describe('AC-19 dua bahasa', () => {
  for (const route of EN_ROUTES) {
    test(`${route} berbahasa Inggris`, async ({ page }) => {
      await page.goto(route)
      await settled(page)
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('.skip-link')).toHaveText('Skip to content')
      await expect(page.getByRole('contentinfo')).toContainText('Privacy policy')
      // No Indonesian UI text from the dictionary leaks into the English page
      const body = await page.locator('body').innerText()
      for (const word of ['Lewati ke konten', 'Beli di Shopee', 'Kebijakan privasi', 'Memuat']) {
        expect(body, word).not.toContain(word)
      }
    })
  }

  test('menu Inggris tetap di /en', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/en')
    const links = page.getByRole('navigation', { name: 'Main menu' }).getByRole('link')
    await expect(links).toHaveCount(8)
    for (const href of await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))) {
      expect(href).toMatch(/^\/en\//)
    }
    await links.filter({ hasText: 'Technology' }).click()
    await expect(page).toHaveURL(/\/en\/teknologi$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })

  test('FR-111 tombol ID / EN menjaga halaman dan hash', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/teknologi#lab-formlock')
    await settled(page)
    // The tagline is the store text in both languages (FR-167), the comparator sentence is not
    await expect(page.getByText('Dibandingkan dengan Common polycotton.')).toBeVisible()
    await page.getByRole('link', { name: /Read this page in English/ }).click()
    await expect(page).toHaveURL(/\/en\/teknologi#lab-formlock$/)
    await settled(page)
    await expect(
      page.getByRole('heading', { level: 2, name: 'FORMLOCK', exact: true }),
    ).toBeVisible()
    await expect(page.getByText('Compared with Common polycotton.')).toBeVisible()
    await page.getByRole('link', { name: /Bahasa Indonesia/ }).click()
    await expect(page).toHaveURL(/\/teknologi#lab-formlock$/)
    await expect(page).not.toHaveURL(/\/en\//)
    await expect(page.getByText('Dibandingkan dengan Common polycotton.')).toBeVisible()
  })

  test('FR-111 query ikut terbawa', async ({ page }) => {
    await page.goto('/size?tech=curflex&fit=Fitted')
    await settled(page)
    await page.getByRole('link', { name: /Read this page in English/ }).click()
    await expect(page).toHaveURL(/\/en\/size\?tech=curflex&fit=Fitted$/)
    await settled(page)
    await expect(page.getByLabel('Cut', { exact: true })).toHaveValue('Fitted')
  })

  test.describe('FR-110 browser berbahasa Inggris tidak dialihkan', () => {
    test.use({ locale: 'en-US' })
    test('root tetap Indonesia', async ({ page }) => {
      await page.goto('/')
      await settled(page)
      await expect(page).toHaveURL(/\/$/)
      await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    })
  })

  test('FR-115 transkrip memakai atribut lang', async ({ page }) => {
    await page.route('**/api/testimonials', (route) =>
      route.fulfill({
        json: [
          {
            id: '00000000-0000-4000-8000-000000000001',
            source: 'shopee',
            review_date: '2026-10-01',
            tech_key: null,
            rating: 5,
            transcript: 'Bahannya adem.',
            lang: 'id',
            image: { src: '/brand/nvm-logo.png', srcset: '', width: 4, height: 3 },
          },
        ],
      }),
    )
    await page.goto('/en/testimoni')
    await settled(page)
    await page.getByText('Read the transcript').click()
    await expect(page.getByText('Bahannya adem.')).toHaveAttribute('lang', 'id')
  })
})

test.describe('AC-21 prerender dan sitemap', () => {
  test.skip(!PROD, 'HTML prerender hanya ada di build produksi')

  for (const route of [...PUBLIC_ROUTES.slice(0, -1), ...EN_ROUTES.slice(0, -1)]) {
    test(`${route} punya lang, canonical, hreflang`, async ({ request }) => {
      const html = await (await request.get(route)).text()
      const lang = route.startsWith('/en') ? 'en' : 'id'
      const base = route.startsWith('/en') ? route.slice(3) || '/' : route
      const en = base === '/' ? '/en' : `/en${base}`
      expect(html).toContain(`<html lang="${lang}">`)
      // Absolute when the build has VITE_PUBLIC_BASE_URL (as on the VM), root relative otherwise
      const href = (path: string) =>
        new RegExp(`href="(https?://[^/"]+)?${path.replace(/[.?]/g, '\\$&')}"`)
      expect(html).toMatch(new RegExp(`rel="canonical" ${href(lang === 'en' ? en : base).source}`))
      expect(html).toMatch(new RegExp(`hreflang="id" ${href(base).source}`))
      expect(html).toMatch(new RegExp(`hreflang="en" ${href(en).source}`))
      expect(html).toMatch(new RegExp(`hreflang="x-default" ${href(base).source}`))
      expect(html).toContain(`og:locale" content="${lang === 'en' ? 'en_US' : 'id_ID'}"`)
      // Real markup, not the empty shell
      expect(html).toContain('<main id="main"')
    })
  }

  test('sitemap memuat kedua bahasa', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text()
    expect(xml.match(/<url>/g)).toHaveLength(20)
    expect(xml).toContain('/en/teknologi</loc>')
    expect(xml).toContain('hreflang="x-default"')
  })
})

// FR-176: the ruler is gone, the visitor's place in the chart is the marked row itself
test('Size menandai baris terpilih langsung, tanpa penggaris', async ({ page }) => {
  await page.goto('/size?tech=aezy&fit=Regular')
  await settled(page)
  await expect(page.locator('tr[aria-current="true"]')).toHaveCount(0)
  await page.getByLabel('Tinggi badan (cm)').fill('175')
  const row = page.locator('tr[aria-current="true"]')
  await expect(row.locator('td').first()).toContainText('L')
  await expect(row.locator('td').first()).toHaveCSS('background-color', 'rgb(232, 230, 224)')
  await expect(row.locator('td').first()).toHaveCSS('transition-duration', '0s')
  await expect(page.locator('.ruler, .size-marker')).toHaveCount(0)
})
