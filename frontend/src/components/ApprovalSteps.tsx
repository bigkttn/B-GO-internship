import { Check, Circle, Clock, X } from 'lucide-react'
import type { Step, StepState } from '../lib/approval'

// ข้อความสถานะของแต่ละขั้นในแถบความคืบหน้าการอนุมัติ
const STATE_TEXT: Record<StepState, string> = {
  done: 'ผ่านแล้ว',
  current: 'กำลังรอ',
  todo: 'ยังไม่ถึง',
  rejected: 'ถูกปฏิเสธ',
}

// สไตล์วงกลม ข้อความ และเส้นเชื่อม แยกตามสถานะแต่ละขั้น (done / current / todo / rejected)
const CIRCLE_CLASSES: Record<StepState, string> = {
  done: 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950',
  current:
    'border-brand bg-blue-50 text-brand ring-4 ring-blue-100 dark:border-blue-400 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-900/60',
  todo: 'border-slate-300 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500',
  rejected: 'border-red-600 bg-red-600 text-white dark:border-red-500 dark:bg-red-500 dark:text-white',
}

const TEXT_CLASSES: Record<StepState, string> = {
  done: 'text-emerald-800 dark:text-emerald-300',
  current: 'font-bold text-brand dark:text-blue-300',
  todo: 'text-slate-500 dark:text-slate-400',
  rejected: 'font-semibold text-red-700 dark:text-red-400',
}

const CONNECTOR_CLASSES: Record<StepState, string> = {
  done: 'bg-emerald-500 dark:bg-emerald-500',
  current: 'bg-slate-200 dark:bg-slate-700',
  todo: 'bg-slate-200 dark:bg-slate-700',
  rejected: 'bg-red-300 dark:bg-red-800',
}

// เลือกไอคอนให้ตรงกับสถานะของขั้นนั้น
function StepIcon({ state }: { state: StepState }) {
  const props = { size: 15, 'aria-hidden': true as const }
  switch (state) {
    case 'done':
      return <Check {...props} strokeWidth={2.5} />
    case 'current':
      return <Clock {...props} strokeWidth={2.25} />
    case 'todo':
      return <Circle {...props} strokeWidth={2} />
    case 'rejected':
      return <X {...props} strokeWidth={2.5} />
  }
}

// แถบแสดงลำดับขั้นการอนุมัติ (2 ขั้นสำหรับ ≤ 5,000 บาท หรือ 3 ขั้นเมื่อต้องผ่านการเงิน)
export function ApprovalSteps({ steps }: { steps: Step[] }) {
  return (
    <ol
      aria-label="ขั้นการอนุมัติ"
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:gap-0 sm:px-5 sm:py-4 dark:border-slate-800 dark:bg-slate-900"
    >
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1
        return (
          <li
            key={step.label}
            data-state={step.state}
            aria-current={step.state === 'current' ? 'step' : undefined}
            className={`flex items-center gap-3 ${isLast ? 'sm:flex-none' : 'sm:flex-1'}`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors motion-reduce:transition-none ${CIRCLE_CLASSES[step.state]}`}
              >
                <StepIcon state={step.state} />
              </span>
              <span className={`text-sm leading-snug ${TEXT_CLASSES[step.state]}`}>
                {step.label}{' '}
                <small className="text-xs font-normal opacity-85">({STATE_TEXT[step.state]})</small>
              </span>
            </div>
            {!isLast && (
              <div
                aria-hidden="true"
                className={`mx-3 hidden h-0.5 flex-1 rounded-full sm:block ${CONNECTOR_CLASSES[step.state]}`}
              />
            )}
          </li>
        )
      })}
    </ol>
  )
}
