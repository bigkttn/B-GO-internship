import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import { ClaimList } from '../components/ClaimList'
import { STATE_CARD_PRIMARY_ACTION, StateCard } from '../components/StateCard'
import { useSelectedUser } from '../context/currentUser'

// manager เห็นใบที่รอหัวหน้าอนุมัติ, finance เห็นใบที่รอการเงินอนุมัติ (backend กรองให้เหลือเฉพาะใบที่มีสิทธิ์เห็น)
export function ApprovalsPage() {
  const user = useSelectedUser()

  if (user.role === 'employee') {
    return (
      <StateCard
        role="alert"
        tone="forbidden"
        title="ไม่มีสิทธิ์เข้าถึงหน้านี้"
        description="หน้านี้สำหรับหัวหน้าและฝ่ายการเงินเท่านั้น"
        action={
          <Link to="/claims" className={STATE_CARD_PRIMARY_ACTION}>
            <ArrowLeft size={16} aria-hidden="true" />
            กลับไปหน้ารายการใบเบิก
          </Link>
        }
      />
    )
  }

  // ข้อความอธิบายใต้หัวข้อหน้า แยกตามบทบาทของผู้อนุมัติ
  const stageText =
    user.role === 'manager'
      ? 'ใบเบิกของลูกทีมที่รอหัวหน้าตรวจสอบและอนุมัติ'
      : 'ใบเบิกยอดเกิน ฿5,000.00 ที่ผ่านหัวหน้าแล้วและรอฝ่ายการเงินอนุมัติ'

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">รอฉันอนุมัติ</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{stageText}</p>
      </div>
      <ClaimList
        status={user.role === 'manager' ? 'pending_manager' : 'pending_finance'}
        empty="ไม่มีใบเบิกที่รอคุณอนุมัติ"
      />
    </div>
  )
}
