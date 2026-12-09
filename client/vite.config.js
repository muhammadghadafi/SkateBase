import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  // motion + react-markdown push the main chunk a little past the default 500 kB.
  build: { chunkSizeWarningLimit: 700 },
  server: {
    port: 5173,
    open: true,
    // Proxy API calls to the SkateBase backend (runs on localhost:3000).
    // This keeps frontend↔backend communication same-origin in dev so no CORS
    // configuration is required on the backend (backend is read-only).
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})