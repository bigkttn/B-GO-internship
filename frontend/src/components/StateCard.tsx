import { AlertCircle, FileQuestion, ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'

// โทนของการ์ดแจ้งสถานะทั้งหน้า: ไม่มีสิทธิ์ (403/role), ไม่พบข้อมูล (404), ระบบขัดข้อง (5xx)
export type StateCardTone = 'forbidden' | 'not-found' | 'error'

// สีวงกลมไอคอนแยกตามโทนของสถานะ
const TONE_ICON_CLASS: Record<StateCardTone, string> = {
  forbidden: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
  'not-found': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  error: 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400',
}

function ToneIcon({ tone }: { tone: StateCardTone }) {
  const props = { size: 24, 'aria-hidden': true as const }
  switch (tone) {
    case 'forbidden':
      return <ShieldAlert {...props} />
    case 'not-found':
      return <FileQuestion {...props} />
    case 'error':
      return <AlertCircle {...props} />
  }
}

// คลาสปุ่มหลักที่ใช้ร่วมกันในการ์ดแจ้งสถานะ (เช่น กลับไปหน้ารายการใบเบิก, ลองใหม่)
export const STATE_CARD_PRIMARY_ACTION =
  'inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white shadow-2xs transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-brand-hover active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 dark:focus-visible:ring-brand-dark'

// การ์ดแจ้งสถานะจัดกึ่งกลางหน้าจอ ใช้ร่วมกันทั้ง error 403/404/5xx, หน้าไม่มีสิทธิ์ และหน้า 404
export function StateCard({
  tone,
  title,
  description,
  action,
  role,
}: {
  tone: StateCardTone
  title: string
  description: ReactNode
  action?: ReactNode
  role?: 'alert'
}) {
  return (
    <div
      role={role}
      className="mx-auto my-8 flex w-full max-w-md flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full ${TONE_ICON_CLASS[tone]}`}>
        <ToneIcon tone={tone} />
      </div>
      <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400">{description}</p>
      {action && <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">{action}</div>}
    </div>
  )
}
