import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@ui': path.resolve(__dirname, '../../packages/ui/src'),
      '@types': path.resolve(__dirname, '../../packages/types/src'), 
      '@utils': path.resolve(__dirname, '../../packages/utils/src'),
      '@db': path.resolve(__dirname, '../../packages/db/src'),
      '@lead': path.resolve(__dirname, './src/modules/lead-engine'),
      '@marketing': path.resolve(__dirname, './src/modules/marketing-engine'),
      '@database': path.resolve(__dirname, './src/modules/database'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_API_URL || 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
