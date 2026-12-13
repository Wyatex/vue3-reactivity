import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@repos': resolve(__dirname, 'repos'),
    },
  },
  server: {
    fs: {
      allow: ['.'],
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        redesign: resolve(__dirname, 'redesign/index.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('/repos/') || id.includes('\\repos\\') || id.includes('repoSources')) {
            return 'repo-raw-sources'
          }
          if (id.includes('node_modules')) {
            return 'vendor'
          }
        },
      },
    },
  },
})
