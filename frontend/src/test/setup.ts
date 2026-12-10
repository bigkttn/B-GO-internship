// เพิ่ม matcher เช่น toBeInTheDocument() ให้ expect ของ Vitest
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// ล้างหน้าจอที่ render, fetch ปลอม และ localStorage หลังทุก test ไม่ให้ test ก่อนหน้าส่งผลต่อ test ถัดไป
afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    localStorage.clear()
})