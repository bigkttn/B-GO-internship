import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import { useCategories } from '../api/queries'
import { BackButton } from '../components/BackButton'
import { ClaimForm } from '../components/ClaimForm'
import { QueryState } from '../components/QueryState'
import { STATE_CARD_PRIMARY_ACTION, StateCard } from '../components/StateCard'
import { useSelectedUser } from '../context/currentUser'
import { emptyRow } from '../lib/claimForm'

// หน้าสร้างใบเบิกใหม่ (/claims/new) เข้าใช้งานได้เฉพาะบทบาท employee เท่านั้น
export function NewClaimPage() {
  const user = useSelectedUser()
  const categories = useCategories(user.id)

  if (user.role !== 'employee') {
    return (
      <StateCard
        role="alert"
        tone="forbidden"
        title="ไม่มีสิทธิ์สร้างใบเบิก"
        description="เฉพาะพนักงานเท่านั้นที่สร้างใบเบิกได้"
        action={
          <Link to="/claims" className={STATE_CARD_PRIMARY_ACTION}>
            <ArrowLeft size={16} aria-hidden="true" />
            กลับไปหน้ารายการใบเบิก
          </Link>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <BackButton />
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">สร้างใบเบิก</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          เพิ่มรายการค่าใช้จ่ายหลายแถวได้ หากไม่เกิน ฿5,000.00 ผ่านหัวหน้าขั้นเดียว เกินกว่านั้นผ่านฝ่ายการเงินต่อ
        </p>
      </div>
      <QueryState query={categories}>
        {/* key = ผู้ใช้ สลับผู้ใช้แล้วฟอร์มเริ่มใหม่ ไม่ค้างข้อมูลที่คนก่อนพิมพ์ */}
        {(list) => <ClaimForm key={user.id} categories={list} initialRows={[emptyRow()]} />}
      </QueryState>
    </div>
  )
}
