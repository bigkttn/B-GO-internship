import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastVariant } from './toast'

interface ToastItem {
  id: number
  message: string
  variant: ToastVariant
}

const AUTO_DISMISS_MS = 3500

const VARIANT_CLASS: Record<ToastVariant, string> = {
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/95 dark:text-emerald-100',
  info: 'border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-800 dark:bg-sky-950/95 dark:text-sky-100',
  error: 'border-red-200 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950/95 dark:text-red-100',
}

const ICON_CLASS: Record<ToastVariant, string> = {
  success: 'text-emerald-700 dark:text-emerald-400',
  info: 'text-sky-700 dark:text-sky-400',
  error: 'text-red-700 dark:text-red-400',
}

function ToastIcon({ variant }: { variant: ToastVariant }) {
  const className = `mt-0.5 shrink-0 ${ICON_CLASS[variant]}`
  if (variant === 'success') return <CheckCircle2 size={18} className={className} aria-hidden="true" />
  if (variant === 'error') return <AlertCircle size={18} className={className} aria-hidden="true" />
  return <Info size={18} className={className} aria-hidden="true" />
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)
  const timers = useRef<Map<number, number>>(new Map())

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'success') => {
      nextId.current += 1
      const id = nextId.current
      setToasts((prev) => [...prev, { id, message, variant }])
      const timer = window.setTimeout(() => {
        timers.current.delete(id)
        setToasts((prev) => prev.filter((item) => item.id !== id))
      }, AUTO_DISMISS_MS)
      timers.current.set(id, timer)
    },
    [],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      for (const timer of activeTimers.values()) window.clearTimeout(timer)
      activeTimers.clear()
    }
  }, [])

  return (
    <ToastContext value={{ showToast }}>
      {children}
      <div
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`animate-toast-enter pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium shadow-lg ${VARIANT_CLASS[toast.variant]}`}
          >
            <ToastIcon variant={toast.variant} />
            <p className="m-0 flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="ปิดการแจ้งเตือน"
              className="-m-1 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-current/70 transition-colors hover:bg-black/5 hover:text-current dark:hover:bg-white/10"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}
