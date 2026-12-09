import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // motion + react-markdown push the main chunk a little past the default 500 kB.
  build: { chunkSizeWarningLimit: 700 },
  server: {
    port: 5173,
    open: true,
    // Dev: request ke /api, /uploads dan /socket.io diteruskan ke backend (localhost:3000)
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:3000',
        ws: true,
      },
    },
  },
})
