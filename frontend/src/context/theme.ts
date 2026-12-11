import { createContext, useContext } from 'react'

// โหมดสีของหน้าเว็บ รองรับโหมดสว่างและโหมดมืด
export type Theme = 'light' | 'dark'

export interface ThemeValue {
  theme: Theme
  toggleTheme: () => void // สลับระหว่าง light ↔ dark และบันทึกใน localStorage
}

// ค่าเริ่มต้นใช้เมื่อไม่มี ThemeProvider ครอบ (เช่น ในบาง test)
export const ThemeContext = createContext<ThemeValue>({
  theme: 'light',
  toggleTheme: () => {},
})

// ดึงธีมปัจจุบันและฟังก์ชันสลับธีมจาก ThemeProvider
export function useTheme(): ThemeValue {
  return useContext(ThemeContext)
}
