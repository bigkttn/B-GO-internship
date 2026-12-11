// เพิ่ม matcher เช่น toBeInTheDocument() ให้ expect ของ Vitest
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// jsdom ยังไม่มี showModal/close ของ <dialog> จำลองแค่การเปิดปิด (ไม่ได้จำลองการทับหน้าและกัก focus)
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
HTMLDialogElement.prototype.close = function () {
  this.open = false
}

// ล้างหน้าจอที่ render, fetch ปลอม, localStorage และคลาส dark หลังทุก test ไม่ให้ test ก่อนหน้าส่งผลต่อ test ถัดไป
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})
