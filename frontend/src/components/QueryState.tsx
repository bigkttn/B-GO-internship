import type { UseQueryResult } from '@tanstack/react-query'
import { ArrowLeft, Inbox, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ApiError, isClientError } from '../api/client'
import { errorMessage } from '../api/errors'
import { STATE_CARD_PRIMARY_ACTION, StateCard, type StateCardTone } from './StateCard'

export interface QueryStateProps<T> {
  query: UseQueryResult<T>
  isEmpty?: (data: T) => boolean
  empty?: ReactNode
  emptyAction?: ReactNode
  children: (data: T) => ReactNode
}

// แสดงผลข้อมูลจาก useQuery ให้ครบ 4 สถานะในที่เดียว: กำลังโหลด, error, ว่าง, มีข้อมูล
export function QueryState<T>({
  query,
  isEmpty,
  empty = 'ไม่มีข้อมูล',
  emptyAction,
  children,
}: QueryStateProps<T>) {
  if (query.isPending) {
    return (
      <div role="status" className="flex flex-col gap-3 py-2">
        <span className="sr-only">กำลังโหลด...</span>
        <div
          aria-hidden="true"
          className="animate-pulse motion-reduce:animate-none overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-4 w-20 rounded bg-slate-200 dark:bg-slate-700" />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <div className="flex flex-col gap-2">
                  <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-24 rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-6 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-20 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (query.isError) {
    let tone: StateCardTone = 'error'
    let title = 'เกิดข้อผิดพลาด'
    if (query.error instanceof ApiError) {
      if (query.error.status === 401 || query.error.status === 403) {
        tone = 'forbidden'
        title = 'ไม่มีสิทธิ์เข้าถึง'
      } else if (query.error.status === 404) {
        tone = 'not-found'
        title = 'ไม่พบข้อมูล'
      }
    }

    return (
      <StateCard
        role="alert"
        tone={tone}
        title={title}
        description={errorMessage(query.error)}
        action={
          isClientError(query.error) ? (
            <Link to="/claims" className={STATE_CARD_PRIMARY_ACTION}>
              <ArrowLeft size={16} aria-hidden="true" />
              กลับไปหน้ารายการใบเบิก
            </Link>
          ) : (
            <button type="button" onClick={() => query.refetch()} className={STATE_CARD_PRIMARY_ACTION}>
              <RefreshCw size={16} aria-hidden="true" />
              ลองใหม่
            </button>
          )
        }
      />
    )
  }

  if (isEmpty?.(query.data)) {
    return (
      <div className="my-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center shadow-2xs dark:border-slate-700 dark:bg-slate-900/60">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Inbox size={24} aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{empty}</p>
        {emptyAction && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{emptyAction}</div>}
      </div>
    )
  }

  return children(query.data)
}
