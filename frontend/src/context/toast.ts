import { createContext, useContext } from 'react'

export type ToastVariant = 'success' | 'info' | 'error'

export interface ToastValue {
  showToast: (message: string, variant?: ToastVariant) => void
}

export const ToastContext = createContext<ToastValue>({
  showToast: () => {},
})

export function useToast(): ToastValue {
  return useContext(ToastContext)
}
