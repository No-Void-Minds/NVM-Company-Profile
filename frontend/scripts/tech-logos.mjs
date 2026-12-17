// Builds public/brand/tech/<key>.png from the white logos in brand-src/tech (FR-166).
// Run it again when a logo changes: node scripts/tech-logos.mjs
// The printed ratios go into TECH_LOGOS in src/components/TechMark.vue.
// sharp is installed into a temp folder on each run, so it never becomes a dependency.
import { execSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SHARP = 'sharp@0.34.4'
const HEIGHT = 160
const SOURCES = {
  aezy: 'Aezy-white.png',
  formlock: 'logo formlockwhite.png',
  puffmax: 'PUFFMAX-white.png',
  antshell: 'antshell-white.png',
  curflex: 'curflex-white.png',
  therco: 'therco-white.png',
  flexe: 'nvm-flexe.png',
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'brand', 'tech')
mkdirSync(out, { recursive: true })

const temp = mkdtempSync(join(tmpdir(), 'nvm-tech-logos-'))
try {
  execSync(`npm install --no-save --no-audit --no-fund --prefix "${temp}" ${SHARP}`, {
    stdio: 'inherit',
  })
  const sharp = createRequire(join(temp, 'package.json'))('sharp')
  for (const [key, file] of Object.entries(SOURCES)) {
    // Trim the empty border so the mask height is the logo height
    const trimmed = await sharp(join(root, 'brand-src', 'tech', file))
      .ensureAlpha()
      .trim({ threshold: 0 })
      .png()
      .toBuffer()
    const info = await sharp(trimmed)
      .resize({ height: HEIGHT })
      .png({ compressionLevel: 9, palette: true })
      .toFile(join(out, `${key}.png`))
    console.log(`${key}: ${info.width} / ${info.height}`)
  }
} finally {
  try {
    rmSync(temp, { recursive: true, force: true })
  } catch {
    // Windows keeps sharp's native library locked until this process exits
    console.log(`folder sementara ${temp} bisa dihapus manual`)
  }
}
