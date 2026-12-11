import { createContext, useContext } from 'react'

// โทนสีของการแจ้งเตือนชั่วคราว (Toast) มุมขวาล่าง
export type ToastVariant = 'success' | 'info' | 'error'

export interface ToastValue {
  showToast: (message: string, variant?: ToastVariant) => void
}

// ค่าเริ่มต้นเป็นฟังก์ชันว่าง กัน error กรณี component ถูก render นอก ToastProvider
export const ToastContext = createContext<ToastValue>({
  showToast: () => {},
})

// ใช้ใน component เพื่อสั่งเด้งข้อความแจ้งผล เช่น บันทึกร่าง อนุมัติ หรือลบใบเบิกสำเร็จ
export function useToast(): ToastValue {
  return useContext(ToastContext)
}
