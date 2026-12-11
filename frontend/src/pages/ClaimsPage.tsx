import { Plus, RotateCcw } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import type { ClaimStatus } from '../api/types'
import { ClaimList } from '../components/ClaimList'
import { useSelectedUser } from '../context/currentUser'
import { STATUS_LABEL } from '../lib/labels'
import { parseStatus } from '../lib/listParams'

// สไตล์ปุ่มตัวกรองสถานะแบบ chip แยกสถานะที่ถูกเลือกและยังไม่ถูกเลือก
const CHIP_BASE =
  'inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 py-1.5 text-sm font-medium transition-[color,background-color,border-color,transform] motion-reduce:transition-none active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand dark:focus-visible:ring-blue-400'
const CHIP_ACTIVE =
  'border-brand bg-brand text-white dark:border-blue-500 dark:bg-blue-500 dark:text-slate-950'
const CHIP_IDLE =
  'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'

// หน้ารายการใบเบิกหลัก (/claims) อ่านและเก็บตัวกรองสถานะไว้ใน URL (?status=)
export function ClaimsPage() {
  const user = useSelectedUser()
  const [searchParams, setSearchParams] = useSearchParams()
  const status = parseStatus(searchParams.get('status'))

  function changeStatus(value: string) {
    // เปลี่ยนตัวกรองแล้วกลับไปหน้า 1 เสมอ เพราะเลขหน้าเดิมอาจเกินจำนวนหน้าของผลลัพธ์ใหม่
    setSearchParams(value ? { status: value } : {})
  }

  const statusEntries = Object.entries(STATUS_LABEL) as [ClaimStatus, string][]

  // ปุ่มทางออกในสถานะว่าง: ถ้ากรองอยู่ให้ล้างตัวกรอง ถ้ายังไม่มีใบเบิกเลยและเป็นพนักงานให้กดสร้างใบใหม่
  const emptyAction = status ? (
    <button
      type="button"
      onClick={() => changeStatus('')}
      className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-slate-50 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:ring-blue-400"
    >
      <RotateCcw size={16} aria-hidden="true" />
      ล้างตัวกรอง
    </button>
  ) : user.role === 'employee' ? (
    <Link
      to="/claims/new"
      aria-label="+ สร้างใบเบิกใหม่"
      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-brand-hover active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 dark:focus-visible:ring-blue-400"
    >
      <Plus size={16} aria-hidden="true" />
      <span>สร้างใบเบิกใหม่</span>
    </Link>
  ) : undefined

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">ใบเบิก</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          รายการใบเบิกค่าใช้จ่ายตามสิทธิ์ของคุณ กดเลือกสถานะเพื่อกรองได้ทันที
        </p>
      </div>

      <div role="group" aria-label="กรองตามสถานะ" className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={status === undefined}
          onClick={() => changeStatus('')}
          className={`${CHIP_BASE} ${status === undefined ? CHIP_ACTIVE : CHIP_IDLE}`}
        >
          ทั้งหมด
        </button>
        {statusEntries.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={status === value}
            onClick={() => changeStatus(value)}
            className={`${CHIP_BASE} ${status === value ? CHIP_ACTIVE : CHIP_IDLE}`}
          >
            {label}
          </button>
        ))}
      </div>

      <ClaimList
        status={status}
        empty={status ? 'ไม่มีใบเบิกในสถานะนี้' : 'ยังไม่มีใบเบิก'}
        emptyAction={emptyAction}
      />
    </div>
  )
}
