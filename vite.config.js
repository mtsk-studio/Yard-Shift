import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 100000 },
  server: { host: '127.0.0.1' },
})
