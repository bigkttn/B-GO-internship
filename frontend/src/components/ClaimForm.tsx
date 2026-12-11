import { AlertCircle, AlertTriangle, ArrowRight, Loader2, Plus, Save, Send, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { errorMessage, fieldMessage } from '../api/errors'
import { useSaveClaim } from '../api/queries'
import type { Category } from '../api/types'
import { useSelectedUser } from '../context/currentUser'
import { useToast } from '../context/toast'
import { approvalCount, ONE_STEP_LIMIT } from '../lib/approval'
import { emptyRow, sumSatang, validateRows, type FieldErrors, type ItemRow } from '../lib/claimForm'
import { formatBaht } from '../lib/money'

interface Props {
  claimId?: number // ไม่มี = ใบใหม่
  categories: Category[]
  initialRows: ItemRow[]
  returnReason?: string | null
}

type RowField = Exclude<keyof ItemRow, 'key'>

const INPUT_BASE =
  'min-h-10 w-full min-w-0 rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-brand dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-blue-400'
const INPUT_OK = 'border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600'
const INPUT_ERR = 'border-red-500 bg-red-50/40 dark:border-red-500 dark:bg-red-950/20'

// ฟอร์มเพิ่ม/แก้ไขรายการค่าใช้จ่าย ใช้ร่วมกันทั้งหน้าสร้างใบใหม่และหน้าแก้ไขใบเดิม
export function ClaimForm({ claimId, categories, initialRows, returnReason }: Props) {
  const user = useSelectedUser()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const save = useSaveClaim(user.id, claimId)
  const [rows, setRows] = useState(initialRows)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saved, setSaved] = useState(false)

  // คำนวณจาก rows ทุกครั้งที่ render ไม่เก็บแยกใน state จึงตรงกับที่พิมพ์เสมอ
  const totalSatang = sumSatang(rows)
  const steps = approvalCount(totalSatang)
  const isTwoSteps = steps === 2
  const meterPercent = Math.min(100, Math.round((totalSatang / ONE_STEP_LIMIT) * 100))

  // อัปเดตค่าในช่องที่พิมพ์ พร้อมล้าง error เฉพาะช่องนั้นและปลดสถานะ saved
  function updateRow(index: number, field: RowField, value: string) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[`items.${index}.${field}`] // แก้ช่องไหน error ของช่องนั้นหายไป
      return next
    })
    setSaved(false)
  }

  // ลบแถวรายการตาม index และล้าง error เดิมทั้งหมดเพราะเลขลำดับแถวเลื่อน
  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index))
    setErrors({}) // ลำดับแถวเลื่อน error ที่ผูกกับเลขแถวเดิมจึงใช้ไม่ได้แล้ว
    setSaved(false)
  }

  // ตรวจความถูกต้องด้วย Zod ก่อนส่งไป backend (submit=false บันทึกร่าง, submit=true ส่งอนุมัติ)
  function handleSave(submit: boolean) {
    const result = validateRows(rows)
    if (!result.ok) return setErrors(result.errors)
    if (submit && result.items.length === 0) return setErrors({ items: 'ต้องมีอย่างน้อย 1 รายการก่อนส่ง' })
    setErrors({})

    save.mutate(
      { items: result.items, submit },
      {
        onSuccess: (id) => {
          if (submit) {
            showToast('ส่งใบเบิกเรียบร้อยแล้ว', 'success')
            navigate(`/claims/${id}`)
          } else if (claimId === undefined) {
            showToast('บันทึกร่างเรียบร้อยแล้ว', 'success')
            navigate(`/claims/${id}/edit`, { replace: true })
          } else {
            showToast('บันทึกร่างเรียบร้อยแล้ว', 'success')
            setSaved(true)
          }
        },
        onError: (err) => {
          // backend บอกว่าผิดช่องไหน (เช่น items.1.category_id) แสดงที่ช่องนั้น
          if (err instanceof ApiError && err.field) setErrors({ [err.field]: fieldMessage(err) })
        },
      },
    )
  }

  // กดปุ่ม submit ของฟอร์ม (หรือกด Enter) ถือว่าบันทึกร่าง
  function onSubmit(e: FormEvent) {
    e.preventDefault()
    handleSave(false)
  }

  // ผูกช่องกับข้อความ error ให้ screen reader อ่านต่อกัน
  const invalid = (name: string) => ({
    'aria-invalid': name in errors,
    'aria-describedby': name in errors ? `${name}-error` : undefined,
  })
  const inputClass = (name: string) => `${INPUT_BASE} ${name in errors ? INPUT_ERR : INPUT_OK}`
  const errorText = (name: string) =>
    errors[name] && (
      <p
        id={`${name}-error`}
        className="mt-1.5 flex items-start gap-1 text-xs font-medium leading-snug text-red-600 dark:text-red-400"
      >
        <AlertCircle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>{errors[name]}</span>
      </p>
    )

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {returnReason && (
        <div
          role="note"
          className="rounded-xl border border-orange-200 bg-orange-50/80 p-4 shadow-2xs dark:border-orange-900/70 dark:bg-orange-950/40"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600 dark:bg-orange-950/80 dark:text-orange-400">
              <AlertTriangle size={18} aria-hidden="true" />
            </div>
            <div>
              <strong className="block text-sm font-bold text-orange-900 dark:text-orange-200">
                ใบนี้ถูกส่งกลับให้แก้ไข
              </strong>
              <p className="mt-0.5 text-sm text-orange-800 dark:text-orange-100">เหตุผล: {returnReason}</p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {rows.map((row, i) => (
          <fieldset
            key={row.key}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
          >
            <legend className="sr-only">รายการที่ {i + 1}</legend>

            <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                รายการที่ {i + 1}
              </span>
              <button
                type="button"
                onClick={() => removeRow(i)}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-red-50 hover:text-red-700 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-red-500 dark:text-slate-400 dark:hover:bg-red-950/60 dark:hover:text-red-300"
              >
                <Trash2 size={14} aria-hidden="true" />
                ลบรายการที่ {i + 1}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.6fr)]">
              <div className="min-w-0">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  หมวด
                  <select
                    value={row.category_id}
                    onChange={(e) => updateRow(i, 'category_id', e.target.value)}
                    className={inputClass(`items.${i}.category_id`)}
                    {...invalid(`items.${i}.category_id`)}
                  >
                    <option value="">— เลือกหมวด —</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                {errorText(`items.${i}.category_id`)}
              </div>

              <div className="min-w-0">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`item-${row.key}-amount`}
                    className="text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    จำนวนเงิน (บาท)
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium text-slate-400 dark:text-slate-500"
                    >
                      ฿
                    </span>
                    <input
                      id={`item-${row.key}-amount`}
                      inputMode="decimal"
                      placeholder="0.00"
                      value={row.amount}
                      onChange={(e) => updateRow(i, 'amount', e.target.value)}
                      className={`${inputClass(`items.${i}.amount`)} pl-7 tabular-nums`}
                      {...invalid(`items.${i}.amount`)}
                    />
                  </div>
                </div>
                {errorText(`items.${i}.amount`)}
              </div>

              <div className="min-w-0">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  วันที่
                  <input
                    type="date"
                    value={row.expense_date}
                    onChange={(e) => updateRow(i, 'expense_date', e.target.value)}
                    className={`${inputClass(`items.${i}.expense_date`)} max-w-full appearance-none tabular-nums [&::-webkit-date-and-time-value]:text-left`}
                    {...invalid(`items.${i}.expense_date`)}
                  />
                </label>
                {errorText(`items.${i}.expense_date`)}
              </div>

              <div className="min-w-0">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  รายละเอียด
                  <input
                    placeholder="เช่น ค่าน้ำมันรถ, ค่าเดินทางไปพบลูกค้า"
                    value={row.description}
                    onChange={(e) => updateRow(i, 'description', e.target.value)}
                    className={inputClass(`items.${i}.description`)}
                    {...invalid(`items.${i}.description`)}
                  />
                </label>
                {errorText(`items.${i}.description`)}
              </div>
            </div>
          </fieldset>
        ))}
      </div>

      <div>
        <button
          type="button"
          aria-label="+ เพิ่มรายการ"
          onClick={() => {
            setRows((prev) => [...prev, emptyRow()])
            setSaved(false)
          }}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-slate-400 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:border-brand hover:bg-blue-50/50 hover:text-brand active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:bg-blue-950/40 dark:hover:text-blue-300 dark:focus-visible:ring-blue-400"
        >
          <Plus size={16} aria-hidden="true" />
          <span>เพิ่มรายการ</span>
        </button>
      </div>

      {errors.items && (
        <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
          {errors.items}
        </p>
      )}

      {/* Real-time 5,000 THB Threshold Progress Meter */}
      <div
        className={`rounded-xl border p-4 shadow-2xs transition-colors motion-reduce:transition-none ${
          isTwoSteps
            ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900/70 dark:bg-amber-950/30'
            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
        }`}
      >
        <p className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100" aria-live="polite">
          ยอดรวม {formatBaht(totalSatang / 100)} · ต้องผ่านการอนุมัติ {steps} ขั้น (
          {steps === 1 ? 'หัวหน้า' : 'หัวหน้า → ฝ่ายการเงิน'})
        </p>
        <div
          role="progressbar"
          aria-label="สัดส่วนยอดรวมเทียบเพดาน 5,000 บาท"
          aria-valuenow={meterPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
        >
          <div
            style={{ width: `${meterPercent}%` }}
            className={`h-full rounded-full transition-all duration-150 motion-reduce:transition-none ${
              isTwoSteps ? 'bg-amber-500 dark:bg-amber-400' : 'bg-brand dark:bg-blue-400'
            }`}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs tabular-nums text-slate-600 dark:text-slate-400">
          <span>฿0.00</span>
          <span>
            {isTwoSteps ? 'เกิน ฿5,000.00 (ต้องผ่านฝ่ายการเงิน)' : 'เพดาน 1 ขั้น: ฿5,000.00'}
          </span>
        </div>
      </div>

      {save.isError && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
        >
          {errorMessage(save.error)}
        </p>
      )}

      {/* Sticky bottom action bar on mobile (<640px), normal flow on desktop */}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-2.5 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-xs sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none dark:border-slate-800 dark:bg-slate-950/95 dark:sm:bg-transparent">
        <button
          type="submit"
          disabled={save.isPending}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-slate-50 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:ring-blue-400"
        >
          {save.isPending ? (
            <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Save size={16} aria-hidden="true" />
          )}
          {save.isPending ? 'กำลังบันทึก...' : 'บันทึกร่าง'}
        </button>
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => handleSave(true)}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-brand-hover active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 dark:focus-visible:ring-blue-400"
        >
          <Send size={16} aria-hidden="true" />
          ส่งใบเบิก
        </button>
        {claimId !== undefined && (
          <Link
            to={`/claims/${claimId}`}
            className={
              saved
                ? 'inline-flex min-h-10 items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-brand transition-colors motion-reduce:transition-none hover:bg-brand-soft hover:text-brand-hover dark:text-brand-dark dark:hover:bg-sky-950/70'
                : 'inline-flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors motion-reduce:transition-none hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50'
            }
          >
            {saved ? (
              <>
                <span>ดูรายละเอียด</span>
                <ArrowRight size={15} aria-hidden="true" />
              </>
            ) : (
              'ยกเลิก'
            )}
          </Link>
        )}
      </div>
    </form>
  )
}
