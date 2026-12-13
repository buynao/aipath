import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        // three.js 单独成块:课程文字改动时,用户不必重新下载 3D 引擎
        manualChunks: { three: ['three'] },
      },
    },
  },
})
