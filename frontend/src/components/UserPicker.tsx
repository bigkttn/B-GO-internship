import { errorMessage } from '../api/errors'
import { useUsers } from '../api/queries'
import type { Role } from '../api/types'
import { useCurrentUser } from '../context/currentUser'

// ชื่อบทบาทภาษาไทยและสีป้ายสำหรับแสดงข้าง dropdown เลือกผู้ใช้
const ROLE_LABEL: Record<Role, string> = {
  employee: 'พนักงาน',
  manager: 'หัวหน้า',
  finance: 'ฝ่ายการเงิน',
}

const ROLE_BADGE_CLASS: Record<Role, string> = {
  employee:
    'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
  manager: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/70 dark:text-sky-200',
  finance:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200',
}

// ตัวเลือกสลับผู้ใช้ที่มุมขวาบนแทนระบบ login และแสดงป้ายบทบาทของคนที่เลือกอยู่
export function UserPicker() {
  const users = useUsers()
  const { user, setUserId } = useCurrentUser()
  if (users.isError) {
    return (
      <p role="alert" className="m-0 text-sm font-medium text-red-700 dark:text-red-300">
        {errorMessage(users.error)}
      </p>
    )
  }

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex-initial">
      <label className="inline-flex min-w-0 flex-1 items-center gap-2 text-sm font-medium text-slate-700 sm:flex-initial dark:text-slate-200">
        <span className="shrink-0">ผู้ใช้:</span>
        <select
          value={user?.id ?? ''}
          disabled={users.isPending}
          onChange={(e) => setUserId(e.target.value ? Number(e.target.value) : null)}
          className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-normal text-slate-900 transition-colors hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:flex-initial dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600"
        >
          <option value="">{users.isPending ? 'กำลังโหลด...' : '- เลือกผู้ใช้ -'}</option>
          {users.data?.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.role})
            </option>
          ))}
        </select>
      </label>
      {user && (
        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ROLE_BADGE_CLASS[user.role]}`}
        >
          {ROLE_LABEL[user.role]}
        </span>
      )}
    </div>
  )
}
