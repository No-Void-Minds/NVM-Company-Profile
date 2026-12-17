import fs from 'node:fs'
import type { Tech } from '../src/api/types'
import { axeViolations, expect, settled, test, THEMES, useTheme } from './support'

// Revision v1.3.3 (SRS 15.11): tech data from the store Lab. Every number is checked against
// the seed the migration was generated from, so the page can never drift from the store.
type SeedTech = Pick<
  Tech,
  | 'key'
  | 'name'
  | 'visible'
  | 'metrics'
  | 'metric_comparator'
  | 'scores'
  | 'score_comparator'
  | 'color_light'
  | 'color_dark'
  | 'logo_suffix'
>
const SEED: SeedTech[] = JSON.parse(
  fs.readFileSync('../backend/internal/db/seed/techs.json', 'utf8'),
)
const shown = SEED.filter((tech) => tech.visible)
const withMetrics = shown.filter((tech) => tech.metrics.length > 0)
const withScores = shown.filter((tech) => tech.scores.length > 0)

function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`
}

test.describe('AC-34 angka perbandingan selalu dengan pembanding dan sama dengan seed', () => {
  test('panel Teknologi: semua angka dan skor per tech', async ({ page }) => {
    expect(withMetrics.length).toBeGreaterThan(0)
    expect(withScores.length).toBeGreaterThan(0)
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const tech of shown) {
      await page.goto(`/teknologi#lab-${tech.key}`)
      await settled(page)
      const panel = page.locator('.tech-panel')
      await expect(panel.getByRole('heading', { level: 2, name: tech.name })).toBeVisible()

      const figures = panel.locator('.tech-figures li')
      await expect(figures).toHaveCount(tech.metrics.length)
      for (const [i, metric] of tech.metrics.entries()) {
        await expect(figures.nth(i).locator('p')).toHaveText([
          `Hingga ${metric.value}`,
          metric.label,
          metric.note,
        ])
      }
      await expect(panel.getByText(`Dibandingkan dengan ${tech.metric_comparator}.`)).toHaveCount(
        tech.metrics.length > 0 ? 1 : 0,
      )

      const table = panel.getByRole('table')
      await expect(table).toHaveCount(tech.scores.length > 0 ? 1 : 0)
      if (tech.scores.length === 0) continue
      await expect(table.locator('caption')).toHaveText(
        `Skor skala 5, dibandingkan dengan ${tech.score_comparator}.`,
      )
      await expect(table.getByRole('columnheader')).toHaveText([
        'Aspek',
        tech.score_comparator,
        tech.name,
      ])
      const rows = table.locator('tbody tr')
      await expect(rows).toHaveCount(tech.scores.length)
      for (const [i, score] of tech.scores.entries()) {
        await expect(rows.nth(i).getByRole('rowheader')).toHaveText(score.name)
        await expect(rows.nth(i).getByRole('cell')).toHaveText([
          `${score.base} dari 5`,
          `${score.tech} dari 5`,
        ])
        await expect(rows.nth(i).locator('td').first().locator('[data-filled="true"]')).toHaveCount(
          score.base,
        )
        await expect(rows.nth(i).locator('td').last().locator('[data-filled="true"]')).toHaveCount(
          score.tech,
        )
      }
    }
  })

  test('kartu Produk: satu angka teratas dengan pembanding, versi Inggris memakai label toko', async ({
    page,
  }) => {
    for (const [path, upTo, compared] of [
      ['/produk', 'Hingga', 'Dibandingkan dengan'],
      ['/en/produk', 'Up to', 'Compared with'],
    ] as const) {
      await page.goto(path)
      await settled(page)
      for (const tech of shown) {
        const card = page.getByRole('article', { name: tech.name, exact: true })
        const figures = card.locator('.tech-figures')
        if (tech.metrics.length === 0) {
          await expect(figures).toHaveCount(0)
          continue
        }
        const top = tech.metrics[0]
        await expect(figures.locator('li')).toHaveCount(1)
        await expect(figures.locator('li p')).toHaveText([
          `${upTo} ${top.value}`,
          top.label,
          top.note,
        ])
        await expect(figures).toContainText(`${compared} ${tech.metric_comparator}.`)
      }
      // No figure anywhere on the page without its comparator sentence (FR-168)
      const all = page.locator('.tech-figures')
      await expect(all).toHaveCount(withMetrics.length)
      for (const block of await all.all()) {
        await expect(block.getByText(new RegExp(`^${compared} .+\\.$`))).toHaveCount(1)
      }
    }
  })
})

test.describe('AC-35 warna tech', () => {
  for (const theme of THEMES) {
    test(`logo, nama teks, dan teks tambahan memakai warna tech, tema ${theme}`, async ({
      page,
    }) => {
      await useTheme(page, theme)
      await page.goto('/produk')
      await settled(page)
      for (const tech of shown) {
        const mark = page
          .getByRole('article', { name: tech.name, exact: true })
          .locator('.tech-mark')
        const want = rgb(theme === 'dark' ? tech.color_dark : tech.color_light)
        await expect(mark).toHaveCSS('color', want)
        const logo = mark.locator('.tech-mark-logo')
        if ((await logo.count()) > 0) await expect(logo).toHaveCSS('background-color', want)
      }
      const cotton = page.getByRole('article', { name: 'AEZY COTTON', exact: true })
      await expect(cotton.locator('.tech-mark-suffix')).toHaveText('COTTON')
      await expect(cotton.locator('.tech-mark-logo')).toBeVisible()
      const formlock2 = page.getByRole('article', { name: 'FORMLOCK 2', exact: true })
      await expect(formlock2.locator('.tech-mark-suffix')).toHaveText('2')
      // Migration 0009: AEZY 2 reuses the AEZY logo with the suffix 2, like FORMLOCK 2
      const aezy2 = page.getByRole('article', { name: 'AEZY 2', exact: true })
      await expect(aezy2.locator('.tech-mark-suffix')).toHaveText('2')
      await expect(aezy2.locator('.tech-mark-logo')).toBeVisible()
      expect(await axeViolations(page)).toEqual([])

      await page.goto('/teknologi#lab-formlock-2')
      await settled(page)
      expect(await axeViolations(page)).toEqual([])
    })
  }

  test('warna tech tidak dipakai di tombol beli', async ({ page }) => {
    await page.goto('/produk')
    await settled(page)
    const tech = shown.find((t) => t.key === 'aezy')!
    const button = page
      .getByRole('article', { name: 'AEZY', exact: true })
      .getByRole('link', { name: /^Beli Regular di Shopee/ })
    await expect(button).not.toHaveCSS('color', rgb(tech.color_light))
  })
})

test.describe('AC-36 Your day', () => {
  test('enam pilihan dengan label toko, Banyak angin menampilkan ANTSHELL', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/teknologi')
    await settled(page)
    const group = page.getByRole('group', { name: 'Harimu' })
    await expect(group.getByRole('button')).toHaveText([
      'Semua',
      'Gampang gerah',
      'Tetap rapi',
      'Banyak gerak',
      'Mau yang lembut',
      'Banyak angin',
      'Butuh lapisan',
    ])
    await group.getByRole('button', { name: 'Banyak angin' }).click()
    await expect(page.getByText('01 cocok')).toBeVisible()
    await expect(page.locator('.index-row:not(.index-row-dim)')).toHaveText([/ANTSHELL/])
  })
})

test.describe('FR-173, FR-174 status usulan dan bagian kosong', () => {
  test('status usulan hanya menampilkan tanda tech dan satu kalimat', async ({ page }) => {
    await page.route('**/api/techs?*', async (route) => {
      const response = await route.fetch()
      const techs = (await response.json()) as Tech[]
      for (const tech of techs) if (tech.key === 'flexe') tech.status = 'usulan'
      await route.fulfill({ response, json: techs })
    })
    await page.goto('/produk')
    await settled(page)
    const card = page.getByRole('article', { name: 'FLEXE', exact: true })
    await expect(card).toContainText('Detail lengkap sistem ini masih kami tulis.')
    await expect(card.getByRole('link', { name: /^Beli di/ })).toHaveCount(0)
    await expect(card).not.toContainText('Engineered for Comfort.')

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/teknologi#lab-flexe')
    await settled(page)
    const panel = page.locator('.tech-panel')
    await expect(panel).toContainText('Detail lengkap sistem ini masih kami tulis.')
    await expect(panel.getByRole('table')).toHaveCount(0)
    await expect(panel.getByRole('link', { name: /di toko Shopee/ })).toHaveCount(0)
  })

  test('panel mengikuti urutan toko dan melewati bagian tanpa data', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/teknologi#lab-formlock-2')
    await settled(page)
    const panel = page.locator('.tech-panel')
    // textContent, because spec labels are uppercased by CSS
    const text = ((await panel.textContent()) ?? '').replace(/\s+/g, ' ')
    const order = [
      'Anti Buncit',
      'Sudah Rapi, Kini Nyaman.',
      'Engineered with Countour Conditioning Technology',
      'Co-engineered with creora',
      'Lebih baik dalam mempertahankan siluet dan tegas',
      'Hingga 1.4x',
      'Dibandingkan dengan Common polycotton.',
      'Struktur kain',
      'Spandex creora',
      'Material',
      'Polycotton Spandex',
      '200-220 GSM',
    ]
    let at = -1
    for (const part of order) {
      const next = text.indexOf(part, at + 1)
      expect(next, part).toBeGreaterThan(at)
      at = next
    }
    // FORMLOCK 2 has no advantages and no score table in the store data
    await expect(panel.getByText('Keunggulan')).toHaveCount(0)
    await expect(panel.getByRole('table')).toHaveCount(0)

    await page.goto('/teknologi#lab-therco')
    await settled(page)
    await expect(panel.locator('.tech-figures')).toHaveCount(0)
    await expect(panel.getByText('Berat', { exact: true })).toHaveCount(0)
    await expect(panel.getByText('Pullover Hoodie')).toBeVisible()
    await expect(panel.getByText('Cool Touch')).toBeVisible()
  })
})
