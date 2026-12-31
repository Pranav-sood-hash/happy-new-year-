import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'three-vendor': ['three', '@react-three/fiber'],
          'motion-vendor': ['framer-motion', 'gsap'],
          'export-vendor': ['html-to-image', 'jspdf'],
        },
      },
    },
  },
})
