import { CheckCircle2, ChevronRight, Clock, FileEdit, Landmark, RotateCcw, XCircle } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useUsers } from '../api/queries'
import type { Claim, ClaimStatus } from '../api/types'
import { STATUS_LABEL } from '../lib/labels'
import { formatBaht } from '../lib/money'

// สีกรอบ พื้นหลัง และตัวอักษรของป้ายสถานะครบทั้ง 6 สถานะ
const STATUS_BADGE_CLASSES: Record<ClaimStatus, string> = {
  draft:
    'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
  pending_manager:
    'border-blue-200 bg-blue-50 text-brand dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  pending_finance:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  approved:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  rejected:
    'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300',
  returned:
    'border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
}

// ไอคอนประกอบป้ายสถานะ เพื่อไม่ให้สื่อความหมายด้วยสีเพียงอย่างเดียว
function StatusIcon({ status }: { status: ClaimStatus }) {
  const props = { size: 14, className: 'shrink-0', 'aria-hidden': true as const }
  switch (status) {
    case 'draft':
      return <FileEdit {...props} />
    case 'pending_manager':
      return <Clock {...props} />
    case 'pending_finance':
      return <Landmark {...props} />
    case 'approved':
      return <CheckCircle2 {...props} />
    case 'rejected':
      return <XCircle {...props} />
    case 'returned':
      return <RotateCcw {...props} />
  }
}

// ป้ายแสดงสถานะใบเบิก (ไอคอน + ชื่อสถานะภาษาไทย) ใช้ทั้งในตารางและหน้ารายละเอียด
export function StatusBadge({ status }: { status: ClaimStatus }) {
  return (
    <span
      data-status={status}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_CLASSES[status]}`}
    >
      <StatusIcon status={status} />
      {STATUS_LABEL[status]}
    </span>
  )
}

// ใช้ <table> เดียวทั้งหน้าจอ desktop และมือถือ (ไม่ซ้ำลิงก์ใน DOM)
// จอกว้างแสดงเป็นตาราง, จอมือถือ (<640px) แปลงแถวเป็นการ์ดด้วย CSS + data-label ไม่มี horizontal scroll
export function ClaimTable({ claims }: { claims: Claim[] }) {
  const navigate = useNavigate()
  const users = useUsers()
  const nameOf = (id: number) => users.data?.find((u) => u.id === id)?.name ?? `ผู้ใช้ #${id}`

  return (
    <div className="sm:overflow-hidden sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:shadow-2xs dark:sm:border-slate-800 dark:sm:bg-slate-900">
      <table className="block w-full border-collapse text-sm sm:table">
        <thead className="hidden border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold text-slate-600 sm:table-header-group dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
          <tr>
            <th scope="col" className="px-4 py-3">
              เลขที่
            </th>
            <th scope="col" className="px-4 py-3">
              ผู้เบิก
            </th>
            <th scope="col" className="px-4 py-3">
              สถานะ
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              ยอดรวม
            </th>
            <th scope="col" className="w-10 px-2 py-3">
              <span className="sr-only">ดูรายละเอียด</span>
            </th>
          </tr>
        </thead>
        <tbody className="block space-y-3 sm:table-row-group sm:space-y-0 sm:divide-y sm:divide-slate-100 dark:sm:divide-slate-800">
          {claims.map((c) => (
            <tr
              key={c.id}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                if ((e.target as HTMLElement).closest('a, button')) return
                if (window.getSelection()?.toString()) return
                navigate(`/claims/${c.id}`)
              }}
              className="group block cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs transition-colors motion-reduce:transition-none sm:table-row sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900 dark:sm:bg-transparent dark:sm:hover:bg-slate-800/40"
            >
              <td
                data-label="เลขที่"
                className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5 before:text-xs before:font-medium before:text-slate-500 before:content-[attr(data-label)] sm:table-cell sm:border-b-0 sm:px-4 sm:py-3.5 sm:before:hidden dark:border-slate-800 dark:before:text-slate-400"
              >
                <Link
                  to={`/claims/${c.id}`}
                  className="font-semibold text-brand underline-offset-2 hover:text-brand-hover hover:underline dark:text-blue-400 dark:hover:text-blue-300"
                >
                  ใบเบิก #{c.id}
                </Link>
              </td>
              <td
                data-label="ผู้เบิก"
                className="flex items-center justify-between gap-3 py-2 text-slate-700 before:text-xs before:font-medium before:text-slate-500 before:content-[attr(data-label)] sm:table-cell sm:px-4 sm:py-3.5 sm:before:hidden dark:text-slate-200 dark:before:text-slate-400"
              >
                {nameOf(c.owner_id)}
              </td>
              <td
                data-label="สถานะ"
                className="flex items-center justify-between gap-3 py-2 before:text-xs before:font-medium before:text-slate-500 before:content-[attr(data-label)] sm:table-cell sm:px-4 sm:py-3.5 sm:before:hidden dark:before:text-slate-400"
              >
                <StatusBadge status={c.status} />
              </td>
              <td
                data-label="ยอดรวม"
                className="flex items-center justify-between gap-3 pt-2.5 font-semibold tabular-nums text-slate-900 before:text-xs before:font-medium before:text-slate-500 before:content-[attr(data-label)] sm:table-cell sm:px-4 sm:py-3.5 sm:text-right sm:before:hidden dark:text-slate-100 dark:before:text-slate-400"
              >
                {formatBaht(c.total_amount)}
              </td>
              <td className="hidden sm:table-cell sm:px-3 sm:py-3.5 sm:text-right">
                <ChevronRight
                  size={16}
                  aria-hidden="true"
                  className="inline-block text-slate-400 transition-transform motion-reduce:transition-none group-hover:translate-x-0.5 group-hover:text-brand dark:text-slate-500 dark:group-hover:text-brand-dark"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
