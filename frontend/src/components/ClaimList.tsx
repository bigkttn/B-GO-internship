import { Banknote, FileText, Layers } from 'lucide-react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { useClaims } from '../api/queries'
import type { ClaimStatus } from '../api/types'
import { useSelectedUser } from '../context/currentUser'
import { parsePage } from '../lib/listParams'
import { formatBaht, toSatang } from '../lib/money'
import { ClaimTable } from './ClaimTable'
import { Pagination } from './Pagination'
import { QueryState } from './QueryState'

const PAGE_SIZE = 20

// รายการใบเบิกแบบแบ่งหน้า เลขหน้าเก็บใน URL (?page=) ใช้ทั้งหน้าใบเบิกและหน้ารอฉันอนุมัติ
export function ClaimList({
  status,
  empty,
  emptyAction,
}: {
  status?: ClaimStatus
  empty: string
  emptyAction?: ReactNode
}) {
  const user = useSelectedUser()
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parsePage(searchParams.get('page'))
  const claims = useClaims(user.id, { status, page, page_size: PAGE_SIZE })

  function goToPage(next: number) {
    // เปลี่ยนแค่ page ค่าอื่นใน URL (เช่น status) คงเดิม
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev)
      params.set('page', String(next))
      return params
    })
  }

  return (
    <QueryState
      query={claims}
      isEmpty={(data) => data.total === 0}
      empty={empty}
      emptyAction={emptyAction}
    >
      {(data) => {
        // คำนวณยอดรวมในหน้านี้เป็นสตางค์ (จำนวนเต็ม) เลี่ยงปัญหาทศนิยม JavaScript
        const pageTotalSatang = data.data.reduce((sum, c) => sum + toSatang(c.total_amount), 0)

        return (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-brand dark:bg-blue-950/60 dark:text-blue-400">
                  <FileText size={18} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">ใบเบิกทั้งหมด</p>
                  <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {data.total} ใบ
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Layers size={18} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">แสดงในหน้านี้</p>
                  <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {data.data.length} ใบ
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Banknote size={18} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">ยอดรวมในหน้านี้</p>
                  <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatBaht(pageTotalSatang / 100)}
                  </p>
                </div>
              </div>
            </div>

            {data.data.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-600 shadow-2xs dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                ไม่มีรายการในหน้านี้
              </p>
            ) : (
              <ClaimTable claims={data.data} />
            )}

            <Pagination
              page={page}
              pageSize={data.page_size}
              total={data.total}
              onChange={goToPage}
            />
          </div>
        )
      }}
    </QueryState>
  )
}
