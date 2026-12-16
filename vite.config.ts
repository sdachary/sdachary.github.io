import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react-dom')) return 'vendor'
          if (id.includes('node_modules/react')) return 'vendor'
          if (id.includes('node_modules/motion')) return 'motion'
          if (id.includes('node_modules/@xyflow')) return 'xyflow'
          if (id.includes('node_modules/three')) return 'three'
        },
      },
    },
  },
})