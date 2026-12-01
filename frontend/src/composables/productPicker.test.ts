import { describe, expect, it } from 'vitest'
import type { Collab, Tech } from '@/api/types'
import { choose, depth, readPick, toQuery, upTo } from './productPicker'

const techs = [
  { key: 'curflex', fits: ['Regular', 'Fitted', 'Mini Fitted'] },
  { key: 'therco', fits: [] },
] as unknown as Tech[]
const collabs = [{ key: 'marvel' }] as unknown as Collab[]

describe('readPick', () => {
  it('membaca link lengkap yang dibagikan', () => {
    const query = { g: 'women', line: 'core', tech: 'curflex', cut: 'mini-fitted' }
    expect(readPick(query, techs, collabs)).toEqual(query)
  })

  it.each([
    [{ g: 'kids', line: 'core' }, {}],
    [{ line: 'core' }, {}],
    [{ g: 'men', line: 'kiddo' }, { g: 'men' }],
    [
      { g: 'men', line: 'core', tech: 'meltwrap' },
      { g: 'men', line: 'core' },
    ],
    [
      { g: 'men', line: 'core', tech: 'curflex', cut: 'polo' },
      { g: 'men', line: 'core', tech: 'curflex' },
    ],
    [
      { g: 'men', line: 'core', tech: 'therco', cut: 'regular' },
      { g: 'men', line: 'core', tech: 'therco' },
    ],
    [
      { g: 'men', line: 'graphic', tech: 'marvel', cut: 'regular' },
      { g: 'men', line: 'graphic', tech: 'marvel' },
    ],
    [
      { g: 'men', line: 'graphic', tech: 'unknown' },
      { g: 'men', line: 'graphic' },
    ],
    [{ g: ['men'], line: 'core' }, {}],
  ])('membersihkan %j menjadi tingkat valid terakhir %j', (query, want) => {
    expect(readPick(query, techs, collabs)).toEqual(want)
  })

  it('belum menolak key selama daftar masih dimuat', () => {
    const query = { g: 'women', line: 'core', tech: 'curflex', cut: 'fitted' }
    expect(readPick(query, null, null)).toEqual(query)
  })
})

describe('choose dan upTo', () => {
  it('turun satu tingkat menambah riwayat, ganti di tingkat yang sama mengganti riwayat', () => {
    const atLine = { g: 'men' as const, line: 'core' as const }
    const deeper = choose(atLine, 'tech', 'aezy')
    expect(deeper).toEqual({ next: { g: 'men', line: 'core', tech: 'aezy' }, push: true })
    const same = choose(deeper.next, 'tech', 'formlock')
    expect(same.push).toBe(false)
  })

  it('memilih ulang tingkat atas menghapus tingkat di bawahnya', () => {
    const full = { g: 'men' as const, line: 'core' as const, tech: 'aezy', cut: 'regular' }
    expect(choose(full, 'g', 'women')).toEqual({ next: { g: 'women' }, push: false })
    expect(upTo(full, 'tech')).toEqual({ g: 'men', line: 'core' })
    expect(depth(full)).toBe(4)
    expect(toQuery(upTo(full, 'line'))).toEqual({ g: 'men' })
  })
})
