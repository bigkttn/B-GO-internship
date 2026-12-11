import { ChevronLeft, ChevronRight } from 'lucide-react'

interface Props {
  page: number
  pageSize: number
  total: number
  onChange: (page: number) => void
}

// แถบเปลี่ยนหน้าแบบก่อนหน้า / ถัดไป คำนวณหน้าสุดท้ายจาก total และ pageSize
export function Pagination({ page, pageSize, total, onChange }: Props) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  // กันกรณี URL ระบุเลขหน้าเกินหน้าสุดท้าย กดย้อนกลับจะได้มาที่หน้าสุดท้ายจริง
  const prevPage = Math.min(page - 1, lastPage)

  return (
    <nav
      aria-label="เปลี่ยนหน้า"
      className="flex flex-wrap items-center justify-between gap-3 pt-1 text-sm text-slate-600 dark:text-slate-300"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(prevPage)}
        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-medium text-slate-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-slate-50 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:ring-blue-400"
      >
        <ChevronLeft size={16} aria-hidden="true" />
        ก่อนหน้า
      </button>
      <span className="font-medium tabular-nums">
        หน้า {page} จาก {lastPage}
      </span>
      <button
        type="button"
        disabled={page >= lastPage}
        onClick={() => onChange(page + 1)}
        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-medium text-slate-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-slate-50 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:ring-blue-400"
      >
        ถัดไป
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  )
}
