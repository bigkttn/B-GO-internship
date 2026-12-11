/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // อ่านไฟล์ .env ทุกตัวแปร (prefix '' = ไม่จำกัดเฉพาะ VITE_) ใช้ใน config เท่านั้น ไม่ถูกส่งไปที่ browser
  const env = loadEnv(mode, process.cwd(), '')
  // browser เรียก /api ที่ origin เดียวกับหน้าเว็บ แล้ว Vite ส่งต่อไป backend จึงไม่ติด CORS
  const proxy = { '/api': env.API_PROXY_TARGET || 'http://localhost:8080' }

  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
    preview: { proxy },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
    },
  }
})
