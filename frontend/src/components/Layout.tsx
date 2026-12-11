import { ClipboardCheck, Moon, Plus, ReceiptText, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useClaims, useUsers } from '../api/queries'
import type { ClaimStatus } from '../api/types'
import { useCurrentUser } from '../context/currentUser'
import { useTheme } from '../context/theme'
import { UserPicker } from './UserPicker'

// สไตล์ลิงก์เมนูในส่วนหัว แยกสถานะปกติและหน้าที่กำลังเปิดอยู่
const NAV_BASE =
  'inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors'
const NAV_IDLE = 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50'
const NAV_ACTIVE = 'bg-brand-soft text-brand font-semibold dark:bg-sky-950/70 dark:text-brand-dark'

function navLinkClass({ isActive }: { isActive: boolean }) {
  return `${NAV_BASE} ${isActive ? NAV_ACTIVE : NAV_IDLE}`
}

// ลิงก์ "รอฉันอนุมัติ" พร้อมตัวเลข badge แสดงจำนวนใบที่รออนุมัติ (ใช้เฉพาะ manager และ finance)
function PendingApprovalsLink({ userId, role }: { userId: number; role: 'manager' | 'finance' }) {
  const pendingStatus: ClaimStatus = role === 'manager' ? 'pending_manager' : 'pending_finance'
  // ใช้ query key เดียวกับหน้า ApprovalsPage เพื่อให้ TanStack Query แชร์ cache โดยไม่ยิง request ซ้ำ
  const pending = useClaims(userId, { status: pendingStatus, page: 1, page_size: 20 })
  const count = pending.data?.total ?? 0

  return (
    <>
      <NavLink to="/approvals" aria-label="รอฉันอนุมัติ" className={navLinkClass}>
        <ClipboardCheck size={16} aria-hidden="true" />
        <span>รอฉันอนุมัติ</span>
        {count > 0 && (
          <span
            aria-hidden="true"
            className="ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-brand px-1.5 py-0.5 text-xs font-semibold leading-none text-white tabular-nums dark:bg-brand-dark dark:text-slate-950"
          >
            {count}
          </span>
        )}
      </NavLink>
      <span className="sr-only" aria-live="polite">
        {count > 0 ? `มีใบเบิกรอคุณอนุมัติ ${count} รายการ` : ''}
      </span>
    </>
  )
}

// โครงทุกหน้า: ส่วนหัว (ชื่อระบบ, เมนูตาม role, ตัวเลือกผู้ใช้, สลับธีม) แล้วตามด้วยเนื้อหาของหน้าที่ <Outlet />
export function Layout() {
  const { user } = useCurrentUser()
  const users = useUsers()
  const { theme, toggleTheme } = useTheme()

  let content: ReactNode
  if (user) content = <Outlet />
  // รายชื่อยังโหลดไม่เสร็จ ยังไม่รู้ว่าเลือกใครไว้ จึงแสดงกำลังโหลด ไม่ให้ "กรุณาเลือกผู้ใช้" กะพริบ
  else if (users.isPending) {
    content = (
      <p role="status" className="py-8 text-center text-sm font-medium text-slate-600 dark:text-slate-300">
        กำลังโหลด...
      </p>
    )
  } else {
    content = (
      <div className="mx-auto my-8 max-w-md rounded-xl border border-slate-200 bg-white px-6 py-8 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand dark:bg-sky-950/70 dark:text-brand-dark">
          <ReceiptText size={24} aria-hidden="true" />
        </div>
        <p className="text-base font-medium text-slate-800 dark:text-slate-100">กรุณาเลือกผู้ใช้ที่มุมขวาบน</p>
      </div>
    )
  }

  return (
    <div className="min-h-svh bg-slate-50 text-slate-900 dark:bg-surface-dark dark:text-slate-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg dark:focus:bg-brand-dark dark:focus:text-slate-950"
      >
        ข้ามไปเนื้อหาหลัก
      </a>

      <header className="sticky top-0 z-30 border-t-[3px] border-t-brand border-b border-slate-200 bg-white/95 backdrop-blur dark:border-t-brand-dark dark:border-slate-800 dark:bg-surface-dark-elevated/95">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white dark:bg-brand-dark dark:text-slate-950"
            >
              <ReceiptText size={18} />
            </span>
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-slate-50">
              ระบบเบิกค่าใช้จ่าย
            </h1>
          </div>

          {user && (
            <nav aria-label="เมนูหลัก" className="flex flex-wrap items-center gap-1">
              <NavLink to="/claims" end className={navLinkClass}>
                <ReceiptText size={16} aria-hidden="true" />
                <span>ใบเบิก</span>
              </NavLink>
              {user.role !== 'employee' && <PendingApprovalsLink userId={user.id} role={user.role} />}
              {user.role === 'employee' && (
                <NavLink to="/claims/new" aria-label="+ สร้างใบเบิก" className={navLinkClass}>
                  <Plus size={16} aria-hidden="true" />
                  <span>สร้างใบเบิก</span>
                </NavLink>
              )}
            </nav>
          )}

          <div className="ml-auto flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
            <UserPicker />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-[color,background-color,border-color,transform] motion-reduce:transition-none hover:bg-slate-100 hover:text-slate-900 active:scale-[0.96] motion-reduce:active:scale-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-5xl px-4 pt-7 pb-16">
        {content}
      </main>
    </div>
  )
}
