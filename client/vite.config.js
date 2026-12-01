import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Puerto 5173 y proxy de /api hacia el backend de server/ (issue #70).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
})
