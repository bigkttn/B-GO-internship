import { ArrowLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'

// ย้อนกลับหน้าก่อนหน้า ตัวกรองและเลขหน้าใน URL ของหน้าก่อนจึงยังอยู่
// ถ้าหน้านี้เป็นหน้าแรกที่เปิดในแอป (เช่น เปิดจากลิงก์ที่มีคนส่งมา) ไม่มีหน้าก่อนหน้า จึงไปที่ fallback แทน
export function BackButton({ fallback = '/claims' }: { fallback?: string }) {
  const navigate = useNavigate()
  const location = useLocation()

  function goBack() {
    if (location.key === 'default') navigate(fallback)
    else navigate(-1)
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex min-h-10 self-start cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-2xs transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-50 dark:focus-visible:ring-brand-dark"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      <span>กลับ</span>
    </button>
  )
}
