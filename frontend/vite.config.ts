import { existsSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const backend = 'http://127.0.0.1:8082'
const publicDir = fileURLToPath(new URL('./public', import.meta.url))

// Like try_files $uri =404 in nginx.conf: a missing font is a 404, not the SPA page. The paid DIN
// files are not in the repo, and without this the browser tries to parse index.html as a font.
const missingFonts404: Plugin = {
  name: 'missing-fonts-404',
  configureServer(server) {
    server.middlewares.use('/fonts/', (req, res, next) => {
      const path = decodeURIComponent((req.url ?? '').split('?')[0])
      if (existsSync(`${publicDir}/fonts${path}`)) return next()
      res.statusCode = 404
      res.end()
    })
  },
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), missingFonts404],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
  server: {
    host: '127.0.0.1',
    port: 5175,
    strictPort: true,
    proxy: {
      '/api': backend,
      '/media': backend,
      '/sitemap.xml': backend,
      '/robots.txt': backend,
    },
  },
})
