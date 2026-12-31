import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: false,
  },
  server: {
    proxy: {
      '/pops': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/vault': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
