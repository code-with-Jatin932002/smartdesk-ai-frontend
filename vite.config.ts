import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        // Long-lived vendor chunks so app deploys don't invalidate library caches.
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined
          if (/[\/](recharts|d3-|victory-vendor)/.test(id)) return 'charts'
          if (/[\/](react-markdown|remark-|micromark|mdast-|unified|hast-)/.test(id)) return 'markdown'
          if (/[\/](@reduxjs|react-redux|redux|immer|reselect)/.test(id)) return 'redux'
          if (/[\/](react|react-dom|react-router|scheduler)[\/]/.test(id)) return 'react'
          return undefined
        },
      },
    },
  },
})
