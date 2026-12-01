// State of the stepped product picker on Produk (FR-142): Gender, Line, Tech or Collab, Cut.
// It lives in the query (?g=men&line=core&tech=aezy&cut=regular) so a link can be shared.
import type { Collab, Gender, Tech } from '@/api/types'
import { handleize } from '@/composables/site'

export type Line = 'core' | 'graphic'

export const GENDERS: Gender[] = ['men', 'women']
export const LINES: Line[] = ['core', 'graphic']
export const LEVELS = ['g', 'line', 'tech', 'cut'] as const
export type Level = (typeof LEVELS)[number]

export interface Pick {
  g?: Gender
  line?: Line
  // A tech key on Core, a collab key on Graphic
  tech?: string
  // handleize of one of the tech fits, so the link reads cut=mini-fitted
  cut?: string
}

function text(query: Record<string, unknown>, key: Level): string | undefined {
  const value = query[key]
  return typeof value === 'string' && value !== '' ? value : undefined
}

export function isGender(value: unknown): value is Gender {
  return value === 'men' || value === 'women'
}

// Keeps the longest valid prefix, so a broken or outdated shared link lands on its last good
// level. A list that is still loading (null) cannot rule a key out yet.
export function readPick(
  query: Record<string, unknown>,
  techs: Tech[] | null,
  collabs: Collab[] | null,
): Pick {
  const g = text(query, 'g')
  if (!isGender(g)) return {}
  const line = text(query, 'line')
  if (line !== 'core' && line !== 'graphic') return { g }
  const key = text(query, 'tech')
  if (!key) return { g, line }

  if (line === 'graphic') {
    // Collabs have no cuts, so a cut in the query is dropped
    if (collabs && !collabs.some((collab) => collab.key === key)) return { g, line }
    return { g, line, tech: key }
  }
  const tech = techs?.find((item) => item.key === key)
  if (techs && !tech) return { g, line }
  const cut = text(query, 'cut')
  if (!cut || (tech && !tech.fits.some((fit) => handleize(fit) === cut))) {
    return { g, line, tech: key }
  }
  return { g, line, tech: key, cut }
}

export function toQuery(pick: Pick): Record<string, string> {
  const query: Record<string, string> = {}
  for (const level of LEVELS) {
    const value = pick[level]
    if (value) query[level] = value
  }
  return query
}

// The deepest level that holds a value, 0 when nothing is picked
export function depth(pick: Pick): number {
  return LEVELS.filter((level) => pick[level]).length
}

// Picking a value drops every deeper level. Going one level deeper is a new history entry,
// so the browser Back button returns to the previous level. Changing a choice on a level that
// was already set replaces the entry.
export function choose(pick: Pick, level: Level, value: string): { next: Pick; push: boolean } {
  const index = LEVELS.indexOf(level)
  const next: Pick = {}
  for (const kept of LEVELS.slice(0, index)) {
    if (pick[kept]) Object.assign(next, { [kept]: pick[kept] })
  }
  Object.assign(next, { [level]: value })
  return { next, push: !pick[level] }
}

// Back to a level: that level and everything deeper is cleared
export function upTo(pick: Pick, level: Level): Pick {
  const next: Pick = {}
  for (const kept of LEVELS.slice(0, LEVELS.indexOf(level))) {
    if (pick[kept]) Object.assign(next, { [kept]: pick[kept] })
  }
  return next
}
