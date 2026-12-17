import type { Page } from '@playwright/test'
import type { Collab, Tech } from '../src/api/types'
import {
  axeViolations,
  expect,
  horizontalOverflow,
  PUBLIC_ROUTES,
  settled,
  smallTargets,
  test,
  THEMES,
  useTheme,
} from './support'

// Sprint 32: wider pages, Graphic beside Core, one buy button per card, FLEXE and AEZY 2 logos
const AEZY_REGULAR =
  'https://shopee.co.id/No-Void-Minds-AEZY-Regular-T-Shirt-Core-i.462123491.25438116155'
const AEZY_POLO = 'https://shopee.co.id/No-Void-Minds-AEZY-Polo-Shirt-Core-i.462123491.41081865803'

// Seeded collabs have no link, so these tests give some a made-up Shopee link in the browser only
async function collabsWithLinks(page: Page, extra = 0) {
  await page.route('**/api/collabs', async (route) => {
    const res = await route.fetch()
    const list = (await res.json()) as Collab[]
    const more = Array.from({ length: extra }, (_, i) => ({
      ...list[0]!,
      key: `uji-${i}`,
      name: `Uji ${i}`,
    }))
    const all = [...list, ...more].map((collab) =>
      collab.available
        ? { ...collab, url: 'https://shopee.co.id/novoidminds', channel: 'shopee' as const }
        : collab,
    )
    await route.fulfill({ response: res, json: all })
  })
}

test.describe('cara beli satu tombol', () => {
  test('memilih potongan mengubah tujuan tombol, satu tombol per kartu', async ({ page }) => {
    await page.goto('/produk')
    await settled(page)
    const card = page.getByRole('article', { name: 'AEZY', exact: true })
    const group = card.getByRole('radiogroup', { name: 'Potongan tersedia' })
    await expect(group.getByRole('radio')).toHaveText(['Regular', 'Polo'])
    await expect(group.getByRole('radio', { name: 'Regular' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    const buy = card.locator('[data-buy]')
    await expect(buy).toHaveCount(1)
    await expect(buy).toHaveText('Beli Regular di Shopee')
    await expect(buy).toHaveAttribute('href', AEZY_REGULAR)

    await group.getByRole('radio', { name: 'Polo' }).click()
    await expect(buy).toHaveText('Beli Polo di Shopee')
    await expect(buy).toHaveAttribute('href', AEZY_POLO)
    await expect(buy).toHaveAccessibleName('Beli Polo di Shopee, AEZY (buka di tab baru)')

    // A tech without cuts shows the one button straight away
    const therco = page.getByRole('article', { name: 'THERCO', exact: true })
    await expect(therco.getByRole('radiogroup')).toHaveCount(0)
    await expect(therco.locator('[data-buy]')).toHaveText('Beli di Shopee')
    // The old row of buttons per cut is gone everywhere
    for (const article of await page.locator('article.tech-card').all()) {
      expect(await article.locator('[data-buy]').count()).toBeLessThanOrEqual(1)
    }
  })

  for (const theme of THEMES) {
    test(`${theme}: tombol beli solid netral, collab sama tapi lebih kecil`, async ({ page }) => {
      await collabsWithLinks(page)
      await useTheme(page, theme)
      await page.setViewportSize({ width: 375, height: 812 })
      await page.goto('/produk')
      await settled(page)
      const solid = await page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.color = 'var(--fg)'
        document.body.append(probe)
        const color = getComputedStyle(probe).color
        probe.remove()
        return color
      })
      const card = page.getByRole('article', { name: 'AEZY', exact: true })
      const buy = card.locator('[data-buy]')
      await expect(buy).toHaveCSS('background-color', solid)
      // Below 768 px the button spans the card, inside its 16 px padding
      const [buyBox, cardBox] = [await buy.boundingBox(), await card.boundingBox()]
      expect(buyBox!.width).toBeGreaterThanOrEqual(cardBox!.width - 2 * 16 - 2)
      // The biggest control in the card
      for (const control of await card.locator('a, button').all()) {
        const box = (await control.boundingBox())!
        expect(box.width * box.height).toBeLessThanOrEqual(buyBox!.width * buyBox!.height)
      }

      const collab = page
        .getByRole('article', { name: 'Marvel' })
        .getByRole('link', { name: /^Beli di Shopee, Marvel/ })
      await expect(collab).toHaveCSS('background-color', solid)
      const collabBox = (await collab.boundingBox())!
      expect(collabBox.height).toBeLessThan(buyBox!.height)
      expect(collabBox.height).toBeGreaterThanOrEqual(44)
      expect(await smallTargets(page)).toEqual([])
      expect(await axeViolations(page)).toEqual([])
    })
  }

  test('1440: tombol beli sejajar untuk kartu dalam satu baris', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/produk')
    await settled(page)
    for (const list of await page.getByTestId('tech-list').all()) {
      const rows = new Map<number, number[]>()
      for (const item of await list.locator('> li').all()) {
        const buy = item.locator('[data-buy]')
        if ((await buy.count()) === 0) continue
        const top = Math.round((await item.boundingBox())!.y)
        rows.set(top, [...(rows.get(top) ?? []), (await buy.boundingBox())!.y])
      }
      for (const tops of rows.values()) {
        expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1)
      }
    }
  })

  test('kartu: ringkasan utuh, satu sorotan berurutan angka, skor, keunggulan', async ({
    page,
  }) => {
    await page.goto('/produk')
    await settled(page)
    for (const card of await page.locator('article.tech-card').all()) {
      const figures = await card.locator('.tech-figures').count()
      const scores = await card.getByRole('table').count()
      const features = await card.getByRole('list', { name: 'Keunggulan' }).count()
      expect(figures + scores + features).toBeLessThanOrEqual(1)
      if (features) {
        expect(
          await card.getByRole('list', { name: 'Keunggulan' }).locator('li').count(),
        ).toBeLessThanOrEqual(3)
      }
      // No clipped or ellipsized text anywhere in the card
      const text = await card.innerText()
      expect(text).not.toMatch(/(\.\.\.|\u2026)\s*$/m)
      const clipped = await card.locator('*').evaluateAll(
        (all) =>
          all.filter((el) => {
            const style = getComputedStyle(el)
            return style.textOverflow === 'ellipsis' || style.webkitLineClamp !== 'none'
          }).length,
      )
      expect(clipped).toBe(0)
    }
    const aezy = page.getByRole('article', { name: 'AEZY', exact: true })
    await expect(aezy).toContainText(
      'Ringan, lembut, lentur, dan adem untuk aktivitas sehari-hari.',
    )
    const table = aezy.getByRole('table')
    await expect(table).toBeVisible()
    await expect(table.getByRole('columnheader').last()).toHaveText('AEZY')
    await expect(table.getByText(/dari 5/).first()).toBeAttached()
    await expect(aezy.getByRole('list', { name: 'Keunggulan' })).toHaveCount(0)
    const therco = page.getByRole('article', { name: 'THERCO', exact: true })
    await expect(therco.getByRole('list', { name: 'Keunggulan' }).locator('li')).toHaveCount(3)
    await expect(therco.getByRole('table')).toHaveCount(0)
    await expect(page.getByText(/Tanpa pilihan potongan|Belum ada link beli:/)).toHaveCount(0)
  })

  test('setiap tech tepat satu kali dalam satu grid, tech dua gender juga', async ({ page }) => {
    // The seed has no tech for both genders, so FLEXE gets both in the browser only
    let techs: Tech[] = []
    await page.route('**/api/techs?*', async (route) => {
      const res = await route.fetch()
      techs = ((await res.json()) as Tech[]).map((tech) =>
        tech.key === 'flexe' ? { ...tech, genders: ['men', 'women'] } : tech,
      )
      await route.fulfill({ response: res, json: techs })
    })
    await page.goto('/produk')
    await settled(page)
    await expect(
      page.getByRole('article', { name: 'FLEXE', exact: true }).locator('[data-gender]'),
    ).toHaveText('Pria, Wanita')
    await expect(page.getByTestId('tech-list')).toHaveCount(1)
    const cards = page.getByTestId('tech-list').getByRole('article')
    await expect(cards).toHaveCount(techs.length)
    for (const [index, tech] of techs.entries()) {
      await expect(page.getByRole('article', { name: tech.name, exact: true })).toHaveCount(1)
      await expect(cards.nth(index)).toHaveAccessibleName(tech.name)
    }
  })

  test('di 768 ke atas tombol beli selebar isinya', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 })
    await page.goto('/produk')
    await settled(page)
    const card = page.getByRole('article', { name: 'AEZY', exact: true })
    const [buyBox, cardBox] = [
      await card.locator('[data-buy]').boundingBox(),
      await card.boundingBox(),
    ]
    expect(buyBox!.width).toBeLessThan(cardBox!.width - 2 * 24)
  })

  test('versi Inggris memakai label kanal dan potongan', async ({ page }) => {
    await page.goto('/en/produk')
    await settled(page)
    const card = page.getByRole('article', { name: 'AEZY', exact: true })
    await card
      .getByRole('radiogroup', { name: 'Available cuts' })
      .getByRole('radio', { name: 'Polo' })
      .click()
    await expect(card.locator('[data-buy]')).toHaveText('Buy Polo on Shopee')
  })
})

test.describe('tanpa tombol berwarna signal', () => {
  for (const theme of THEMES) {
    test(`${theme}: tombol utama solid netral, tidak ada tombol berisi signal`, async ({
      page,
    }) => {
      await useTheme(page, theme)
      const tokens = async () =>
        page.evaluate(() =>
          ['--fg', '--signal'].map((name) => {
            const probe = document.createElement('span')
            probe.style.color = `var(${name})`
            document.body.append(probe)
            const color = getComputedStyle(probe).color
            probe.remove()
            return color
          }),
        )
      for (const route of PUBLIC_ROUTES) {
        await page.goto(route)
        await settled(page)
        const [fg, signal] = await tokens()
        const filled = await page
          .locator('.btn')
          .evaluateAll(
            (all, color) =>
              all.filter((el) => getComputedStyle(el).backgroundColor === color).length,
            signal,
          )
        expect(filled, route).toBe(0)
        if (route === '/') {
          await expect(page.locator('main .btn-solid').first()).toHaveCSS('background-color', fg!)
        }
      }
    })
  }
})

test.describe('lebar dan Graphic di kanan', () => {
  for (const width of [320, 768, 1280, 1920]) {
    test(`${width}: tanpa scroll horizontal di halaman publik`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const route of PUBLIC_ROUTES) {
        await page.goto(route)
        await settled(page)
        expect(await horizontalOverflow(page), route).toBeLessThanOrEqual(0)
      }
    })
  }

  for (const width of [1440, 1680, 1920]) {
    test(`${width}: wadah memakai lebar layar, kartu mengisi baris, paragraf tetap pendek`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 })
      await page.goto('/produk')
      await settled(page)
      const wrap = (await page.locator('main .wrap').first().boundingBox())!
      expect(wrap.width).toBe(Math.min(width, 1680))
      // The last card of the first row ends near the Core column edge, no wide empty strip
      const list = page.getByTestId('tech-list').first()
      const listBox = (await list.boundingBox())!
      const right = await list
        .locator('> li')
        .evaluateAll((items) => Math.max(...items.map((li) => li.getBoundingClientRect().right)))
      expect(listBox.x + listBox.width - right).toBeLessThan(8)
      const columns = await list.evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
      )
      // 1440 leaves Core about 940 px beside Graphic, room for two 320 px columns
      expect(columns).toBeGreaterThanOrEqual(width >= 1680 ? 3 : 2)

      // Paragraphs keep a readable measure, about 60ch at most
      for (const route of PUBLIC_ROUTES) {
        await page.goto(route)
        await settled(page)
        const wide = await page.locator('main p').evaluateAll((all) =>
          all
            .filter((p) => {
              // The text itself, not the block, so a short label in a wide box passes
              const range = document.createRange()
              range.selectNodeContents(p)
              const probe = document.createElement('span')
              probe.textContent = '0'
              probe.style.position = 'absolute'
              p.append(probe)
              const ch = probe.getBoundingClientRect().width
              probe.remove()
              return range.getBoundingClientRect().width > 64 * ch
            })
            .map((p) => p.textContent!.slice(0, 40)),
        )
        expect(wide, route).toEqual([])
      }
    })
  }

  test('1280: Graphic kolom sempit di kanan, tetap terlihat saat Core di-scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/produk')
    await settled(page)
    const core = (await page.locator('section[aria-labelledby="core-title"]').boundingBox())!
    const graphic = page.locator('section[aria-labelledby="graphic-title"]')
    const box = (await graphic.boundingBox())!
    expect(box.x).toBeGreaterThan(core.x + core.width)
    expect(box.width).toBeLessThan(core.width / 2)
    expect(Math.abs(box.y - core.y)).toBeLessThan(8)

    // Halfway down Core, where the column must still hold below the header
    await page.evaluate((y) => window.scrollTo(0, y), core.y + core.height / 2 - 400)
    const heading = page.getByRole('heading', { name: 'Graphic', level: 2 })
    await expect(heading).toBeInViewport()
    // Below the fixed 64 px header, never under it
    expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(64)
  })

  test('1280: Graphic yang lebih tinggi dari layar bisa di-scroll sendiri', async ({ page }) => {
    await collabsWithLinks(page, 30)
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/produk')
    await settled(page)
    const graphic = page.locator('section[aria-labelledby="graphic-title"]')
    const [scroll, client] = await graphic.evaluate((el) => [el.scrollHeight, el.clientHeight])
    expect(scroll).toBeGreaterThan(client)
    expect((await graphic.boundingBox())!.height).toBeLessThanOrEqual(720 - 96)
    expect(await axeViolations(page)).toEqual([])
  })

  test('1279: Graphic turun ke bawah Core', async ({ page }) => {
    await page.setViewportSize({ width: 1279, height: 800 })
    await page.goto('/produk')
    await settled(page)
    const core = (await page.locator('section[aria-labelledby="core-title"]').boundingBox())!
    const graphic = (await page.locator('section[aria-labelledby="graphic-title"]').boundingBox())!
    expect(graphic.y).toBeGreaterThan(core.y + core.height)
  })
})

test.describe('logo FLEXE dan AEZY 2', () => {
  for (const theme of THEMES) {
    test(`${theme}: FLEXE memakai logonya, AEZY 2 logo AEZY dengan teks 2`, async ({ page }) => {
      await useTheme(page, theme)
      await page.goto('/produk')
      await settled(page)
      const flexe = page.getByRole('article', { name: 'FLEXE', exact: true }).first()
      await expect(flexe.locator('h4 .tech-mark-logo')).toBeVisible()
      await expect(flexe.locator('h4 .tech-mark-logo')).toHaveCSS(
        'mask-image',
        /\/brand\/tech\/flexe\.png/,
      )
      const aezy2 = page.getByRole('article', { name: 'AEZY 2', exact: true })
      await expect(aezy2.locator('h4 .tech-mark-logo')).toHaveCSS(
        'mask-image',
        /\/brand\/tech\/aezy\.png/,
      )
      await expect(aezy2.locator('h4 .tech-mark-suffix')).toHaveText('2')
      const res = await page.request.get('/brand/tech/flexe.png')
      expect(res.headers()['content-type']).toContain('image/png')
    })
  }
})

// Sprint 32 revision: the Knit Field hero is back on Beranda, the Lab index section is gone
test.describe('Revisi Beranda: hero Knit Field', () => {
  const image = (page: Page) =>
    page.locator('section.hero canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())

  test('hero tanpa logo tech dan tanpa Lab index, dua tombol tetap, axe bersih', async ({
    page,
  }) => {
    for (const theme of THEMES) {
      await useTheme(page, theme)
      await page.goto('/')
      await settled(page)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Engineered to perfection.')
      const hero = page.locator('section.hero')
      await expect(hero.getByRole('link', { name: /^Lihat \d+ material system$/ })).toBeVisible()
      await expect(hero.getByRole('link', { name: /^Beli di Shopee/ })).toBeVisible()
      await expect(page.getByRole('navigation', { name: 'Material system' })).toHaveCount(0)
      await expect(page.locator('#lab-index-title')).toHaveCount(0)
      await expect(page.getByText(/Lab index/i)).toHaveCount(0)
      await expect(page.getByRole('group', { name: /gender/i })).toHaveCount(0)
      expect(await axeViolations(page), theme).toEqual([])
    }
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto('/en')
    await settled(page)
    expect(await horizontalOverflow(page)).toBe(0)
    expect(await smallTargets(page)).toEqual([])
  })

  test('bereaksi pada pointer lalu berhenti sendiri', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await settled(page)
    const before = await image(page)
    expect(before.length).toBeGreaterThan(1000)
    await page.mouse.move(500, 300)
    await page.mouse.move(640, 360, { steps: 8 })
    await page.waitForTimeout(120)
    expect(await image(page)).not.toBe(before)

    // Pointer leaves the hero: the spring settles and the frame loop stops
    await page.mouse.move(640, 899)
    await page.waitForTimeout(3000)
    const rest = await image(page)
    await page.waitForTimeout(300)
    expect(await image(page)).toBe(rest)
  })

  test('berhenti saat tab tersembunyi dan saat hero keluar layar', async ({ page }) => {
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window)
      ;(window as unknown as { frames: number }).frames = 0
      window.requestAnimationFrame = (cb) => {
        ;(window as unknown as { frames: number }).frames++
        return raf(cb)
      }
    })
    const frames = () => page.evaluate(() => (window as unknown as { frames: number }).frames)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await settled(page)

    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    const hidden = await frames()
    await page.mouse.move(500, 300)
    await page.mouse.move(640, 360, { steps: 8 })
    await page.waitForTimeout(200)
    expect(await frames()).toBe(hidden)

    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await page.mouse.move(700, 380, { steps: 8 })
    await page.waitForTimeout(100)
    expect(await frames()).toBeGreaterThan(hidden)

    // Still springing back, then scrolled away: the observer stops the loop
    // Beranda is shorter than two screens, so a test-only spacer lets the hero leave the viewport
    await page.evaluate(() => {
      document.body.append(Object.assign(document.createElement('div'), { style: 'height:200vh' }))
      window.scrollTo(0, document.body.scrollHeight)
    })
    await expect(page.locator('section.hero')).not.toBeInViewport()
    await page.waitForTimeout(200)
    const away = await frames()
    await page.waitForTimeout(400)
    expect(await frames()).toBe(away)
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('kanvas digambar diam dan tidak bereaksi', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('/')
      await settled(page)
      const before = await image(page)
      expect(before.length).toBeGreaterThan(1000)
      await page.mouse.move(600, 300)
      await page.mouse.move(700, 350, { steps: 5 })
      await page.waitForTimeout(200)
      expect(await image(page)).toBe(before)
    })
  })

  test('hero tetap terbaca dan tombol bekerja bila kanvas gagal', async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null
    })
    await page.goto('/')
    await settled(page)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('section.hero p')).toBeVisible()
    await page
      .locator('section.hero')
      .getByRole('link', { name: /^Lihat/ })
      .click()
    await expect(page).toHaveURL(/\/teknologi$/)
  })
})
