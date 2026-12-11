import { AlertTriangle, Loader2, RotateCcw } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { errorMessage } from '../api/errors'
import { reasonSchema } from '../lib/claimForm'

interface Props {
  title: string
  confirmLabel: string
  confirmTone?: 'danger' | 'primary'
  needReason?: boolean
  pending: boolean
  error: unknown
  onConfirm: (reason: string) => void
  onCancel: () => void
}

// หน้าต่างยืนยันก่อนทำสิ่งที่ย้อนกลับไม่ได้ ใช้ <dialog> ของ HTML
// แสดงอยู่ = เปิดอยู่: คนเรียกใช้ render ตอนจะเปิด และเลิก render ตอนจะปิด
export function ConfirmDialog({
  title,
  confirmLabel,
  confirmTone = 'danger',
  needReason,
  pending,
  error,
  onConfirm,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const reasonErrorId = useId()
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')

  useEffect(() => {
    // showModal: ทับทั้งหน้า, โฟกัสอยู่ในหน้าต่าง, กด Esc ปิดได้ (StrictMode เรียก effect 2 ครั้ง จึงเช็ก open ก่อน)
    if (ref.current && !ref.current.open) ref.current.showModal()
  }, [])

  // ตรวจเหตุผลด้วย reasonSchema เมื่อจำเป็น (กรณีปฏิเสธหรือส่งกลับ) ก่อนส่งค่ากลับให้ผู้เรียก
  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!needReason) return onConfirm('')
    const result = reasonSchema.safeParse(reason)
    if (!result.success) return setReasonError(result.error.issues[0].message)
    setReasonError('')
    onConfirm(result.data)
  }

  const isPrimary = confirmTone === 'primary'

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClick={(e) => {
        // คลิกพื้นที่ฉากหลังนอกกรอบหน้าต่างเพื่อปิด (ถ้าไม่ได้กำลังส่ง request)
        if (e.target === ref.current && !pending) onCancel()
      }}
      onCancel={(e) => {
        e.preventDefault() // กด Esc: ให้คนเรียกใช้เป็นคนปิด state จะได้ตรงกับหน้าจอ
        if (!pending) onCancel()
      }}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl motion-reduce:animate-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              isPrimary
                ? 'bg-blue-50 text-brand dark:bg-blue-950/70 dark:text-blue-400'
                : 'bg-red-50 text-red-600 dark:bg-red-950/70 dark:text-red-400'
            }`}
          >
            {isPrimary ? (
              <RotateCcw size={20} aria-hidden="true" />
            ) : (
              <AlertTriangle size={20} aria-hidden="true" />
            )}
          </div>
          <h2 id={titleId} className="pt-1 text-lg font-bold leading-snug text-slate-900 dark:text-slate-50">
            {title}
          </h2>
        </div>

        {needReason && (
          <div className="flex flex-col gap-1.5">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              เหตุผล
              <textarea
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value)
                  if (reasonError) setReasonError('')
                }}
                rows={3}
                aria-invalid={reasonError !== ''}
                aria-describedby={reasonError ? reasonErrorId : undefined}
                className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-brand dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-blue-400 ${
                  reasonError
                    ? 'border-red-500 bg-red-50/40 dark:border-red-500 dark:bg-red-950/20'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              />
            </label>
            {reasonError && (
              <p id={reasonErrorId} className="text-xs font-medium text-red-600 dark:text-red-400">
                {reasonError}
              </p>
            )}
          </div>
        )}

        {error !== null && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
          >
            {errorMessage(error)}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-slate-50 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:focus-visible:ring-blue-400"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={pending}
            className={`inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-[color,background-color,border-color,transform] motion-reduce:transition-none active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 ${
              isPrimary
                ? 'bg-brand text-white hover:bg-brand-hover focus-visible:ring-brand dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 dark:focus-visible:ring-blue-400'
                : 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500 dark:bg-red-600 dark:hover:bg-red-500'
            }`}
          >
            {pending && <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
            {pending ? 'กำลังดำเนินการ...' : confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}
