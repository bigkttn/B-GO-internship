import { Banknote, ListOrdered, User as UserIcon } from 'lucide-react'
import { useParams } from 'react-router'
import { useCategories, useClaim, useClaimActions, useUsers } from '../api/queries'
import type { ActionType, Claim, ClaimAction, User } from '../api/types'
import { ApprovalSteps } from '../components/ApprovalSteps'
import { BackButton } from '../components/BackButton'
import { ClaimActions } from '../components/ClaimActions'
import { StatusBadge } from '../components/ClaimTable'
import { QueryState } from '../components/QueryState'
import { useSelectedUser } from '../context/currentUser'
import { approvalSteps } from '../lib/approval'
import { formatDate, formatDateTime } from '../lib/datetime'
import { ACTION_LABEL, STATUS_LABEL } from '../lib/labels'
import { formatBaht, toSatang } from '../lib/money'
import { NotFoundPage } from './NotFoundPage'

// ตรวจว่าเป็นจำนวนเต็มบวกที่ปลอดภัยต่อ Number ของ JavaScript (กัน overflow/500 เช่น /claims/9223372036854775808)
function parsePositiveId(rawId: string | undefined): number | null {
  if (!rawId || !/^[1-9]\d*$/.test(rawId)) return null
  const id = Number(rawId)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

// สีจุดบนเส้น timeline ประวัติการดำเนินการ แยกตามประเภทของ action
const TIMELINE_DOT_CLASSES: Record<ActionType, string> = {
  submit: 'bg-brand ring-blue-100 dark:bg-blue-400 dark:ring-blue-950',
  approve: 'bg-emerald-600 ring-emerald-100 dark:bg-emerald-400 dark:ring-emerald-950',
  return: 'bg-orange-500 ring-orange-100 dark:bg-orange-400 dark:ring-orange-950',
  reject: 'bg-red-600 ring-red-100 dark:bg-red-400 dark:ring-red-950',
}

// หน้ารายละเอียดใบเบิก (/claims/:id) ตรวจ :id จาก URL ก่อนส่งต่อไปโหลดข้อมูล
export function ClaimDetailPage() {
  const id = parsePositiveId(useParams().id)
  if (id === null) return <NotFoundPage />
  return <ClaimDetail id={id} />
}

// โหลดใบเบิก ประวัติ และรายชื่อผู้ใช้ (เพื่อหาหัวหน้าของเจ้าของใบสำหรับตรวจสิทธิ์ปุ่มอนุมัติ)
function ClaimDetail({ id }: { id: number }) {
  const user = useSelectedUser()
  const claim = useClaim(user.id, id)
  const actions = useClaimActions(user.id, id)
  const users = useUsers()
  const owner = claim.data ? users.data?.find((u) => u.id === claim.data.owner_id) : undefined

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <BackButton />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              ใบเบิก #{id}
            </h2>
            {claim.data && <StatusBadge status={claim.data.status} />}
          </div>
          {claim.data && (
            <div className="shrink-0">
              <ClaimActions user={user} claim={claim.data} owner={owner} />
            </div>
          )}
        </div>
      </div>

      <QueryState query={claim}>
        {(c) => (
          <div className="flex flex-col gap-7">
            <ClaimSummary claim={c} actions={actions.data ?? []} owner={owner} />

            <section className="flex flex-col gap-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                ประวัติการดำเนินการ
              </h3>
              <QueryState
                query={actions}
                isEmpty={(list) => list.length === 0}
                empty="ยังไม่เคยส่งใบเบิกนี้"
              >
                {(list) => <History actions={list} />}
              </QueryState>
            </section>
          </div>
        )}
      </QueryState>
    </div>
  )
}

// ส่วนสรุปข้อมูลใบเบิก: การ์ดสรุป 3 ช่อง, แถบขั้นอนุมัติ และตารางรายการค่าใช้จ่าย
function ClaimSummary({
  claim,
  actions,
  owner,
}: {
  claim: Claim
  actions: ClaimAction[]
  owner: User | undefined
}) {
  const user = useSelectedUser()
  const categories = useCategories(user.id)
  const categoryName = (id: number) => categories.data?.find((c) => c.id === id)?.name ?? `หมวด #${id}`
  const rejectedFrom = actions.findLast((a) => a.action === 'reject')?.from_status

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-brand dark:bg-blue-950/60 dark:text-blue-400">
            <UserIcon size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">ผู้เบิก</dt>
            <dd className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
              {owner?.name ?? `ผู้ใช้ #${claim.owner_id}`}
            </dd>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <ListOrdered size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">จำนวนรายการ</dt>
            <dd className="text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {claim.items.length} รายการ
            </dd>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Banknote size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">ยอดรวม</dt>
            <dd className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50">
              {formatBaht(claim.total_amount)}
            </dd>
          </div>
        </div>
      </dl>

      <ApprovalSteps steps={approvalSteps(toSatang(claim.total_amount), claim.status, rejectedFrom)} />

      <section className="flex flex-col gap-3">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">รายการค่าใช้จ่าย</h3>
        {claim.items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-600 shadow-2xs dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
            ยังไม่มีรายการ
          </p>
        ) : (
          <div className="sm:overflow-hidden sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:shadow-2xs dark:sm:border-slate-800 dark:sm:bg-slate-900">
            <table className="block w-full border-collapse text-sm sm:table">
              <thead className="hidden border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold text-slate-600 sm:table-header-group dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    วันที่
                  </th>
                  <th scope="col" className="px-4 py-3">
                    หมวด
                  </th>
                  <th scope="col" className="px-4 py-3">
                    รายละเอียด
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    จำนวนเงิน
                  </th>
                </tr>
              </thead>
              <tbody className="block space-y-3 sm:table-row-group sm:space-y-0 sm:divide-y sm:divide-slate-100 dark:sm:divide-slate-800">
                {claim.items.map((item) => (
                  <tr
                    key={item.id}
                    className="block rounded-xl border border-slate-200 bg-white p-3.5 sm:table-row sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900 dark:sm:bg-transparent dark:sm:hover:bg-slate-800/40"
                  >
                    <td
                      data-label="วันที่"
                      className="flex items-center justify-between gap-3 py-1.5 tabular-nums text-slate-700 before:text-xs before:font-medium before:text-slate-500 before:content-[attr(data-label)] sm:table-cell sm:whitespace-nowrap sm:px-4 sm:py-3.5 sm:before:hidden dark:text-slate-200 dark:before:text-slate-400"
                    >
                      {formatDate(item.expense_date)}
                    </td>
                    <td
                      data-label="หมวด"
                      className="flex items-center justify-between gap-3 py-1.5 text-slate-700 before:text-xs before:font-medium before:text-slate-500 before:content-[attr(data-label)] sm:table-cell sm:whitespace-nowrap sm:px-4 sm:py-3.5 sm:before:hidden dark:text-slate-200 dark:before:text-slate-400"
                    >
                      {categoryName(item.category_id)}
                    </td>
                    <td
                      data-label="รายละเอียด"
                      className="flex items-start justify-between gap-3 py-1.5 text-right text-slate-900 before:shrink-0 before:text-xs before:font-medium before:text-slate-500 before:content-[attr(data-label)] sm:table-cell sm:px-4 sm:py-3.5 sm:text-left sm:before:hidden dark:text-slate-100 dark:before:text-slate-400"
                    >
                      {item.description}
                    </td>
                    <td
                      data-label="จำนวนเงิน"
                      className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2.5 font-semibold tabular-nums text-slate-900 before:text-xs before:font-medium before:text-slate-500 before:content-[attr(data-label)] sm:table-cell sm:whitespace-nowrap sm:border-t-0 sm:px-4 sm:py-3.5 sm:text-right sm:before:hidden dark:border-slate-800 dark:text-slate-100 dark:before:text-slate-400"
                    >
                      {formatBaht(item.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

// แสดงประวัติการดำเนินการของใบเบิกเรียงตามลำดับเวลา พร้อมเหตุผลเมื่อถูกส่งกลับหรือปฏิเสธ
function History({ actions }: { actions: ClaimAction[] }) {
  const users = useUsers()
  const nameOf = (id: number) => users.data?.find((u) => u.id === id)?.name ?? `ผู้ใช้ #${id}`

  return (
    <ol className="relative flex flex-col gap-4 border-l-2 border-slate-200 pl-6 list-none dark:border-slate-700">
      {actions.map((a) => {
        const actorName = nameOf(a.actor_id)
        const initial = actorName.slice(0, 1).toUpperCase()
        return (
          <li key={a.id} className="relative">
            <span
              aria-hidden="true"
              className={`absolute -left-[31px] top-1.5 h-3 w-3 rounded-full ring-4 ${TIMELINE_DOT_CLASSES[a.action]}`}
            />
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {initial}
                </span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{actorName}</span>
                <strong className="text-brand dark:text-blue-400">{ACTION_LABEL[a.action]}</strong>
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  ({STATUS_LABEL[a.from_status]} → {STATUS_LABEL[a.to_status]})
                </span>
                <time
                  dateTime={a.created_at}
                  className="ml-auto text-xs tabular-nums text-slate-500 dark:text-slate-400"
                >
                  {formatDateTime(a.created_at)}
                </time>
              </div>
              {a.reason && (
                <p className="mt-2.5 rounded-r-lg border-l-3 border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:border-slate-600 dark:bg-slate-800/70 dark:text-slate-200">
                  เหตุผล: {a.reason}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
