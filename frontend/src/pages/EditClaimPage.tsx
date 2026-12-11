import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { useCategories, useClaim, useClaimActions } from '../api/queries'
import { BackButton } from '../components/BackButton'
import { ClaimForm } from '../components/ClaimForm'
import { QueryState } from '../components/QueryState'
import { STATE_CARD_PRIMARY_ACTION, StateCard } from '../components/StateCard'
import { useSelectedUser } from '../context/currentUser'
import { claimPermissions } from '../lib/approval'
import { rowsFromItems } from '../lib/claimForm'
import { NotFoundPage } from './NotFoundPage'

// ตรวจว่าเป็นจำนวนเต็มบวกที่ปลอดภัยต่อ Number ของ JavaScript (กัน overflow/500)
function parsePositiveId(rawId: string | undefined): number | null {
  if (!rawId || !/^[1-9]\d*$/.test(rawId)) return null
  const id = Number(rawId)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

// หน้าแก้ไขใบเบิก (/claims/:id/edit) ตรวจความถูกต้องของ :id จาก URL ก่อนโหลดข้อมูล
export function EditClaimPage() {
  const id = parsePositiveId(useParams().id)
  if (id === null) return <NotFoundPage />
  return <EditClaim id={id} />
}

// โหลดข้อมูลใบเบิกเดิม ประวัติ (เพื่อดึงเหตุผลตอนถูกส่งกลับ) และหมวดค่าใช้จ่ายสำหรับใส่ในฟอร์ม
function EditClaim({ id }: { id: number }) {
  const user = useSelectedUser()
  const claim = useClaim(user.id, id)
  const actions = useClaimActions(user.id, id)
  const categories = useCategories(user.id)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <BackButton fallback={`/claims/${id}`} />
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          แก้ไขใบเบิก #{id}
        </h2>
      </div>
      <QueryState query={claim}>
        {(c) =>
          !claimPermissions(user, c, undefined).canEdit ? (
            <StateCard
              role="alert"
              tone="forbidden"
              title="แก้ไขใบเบิกนี้ไม่ได้"
              description="แก้ไขใบเบิกนี้ไม่ได้ แก้ได้เฉพาะเจ้าของใบเมื่อเป็นร่างหรือถูกส่งกลับ"
              action={
                <Link to={`/claims/${id}`} className={STATE_CARD_PRIMARY_ACTION}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  ดูรายละเอียด
                </Link>
              }
            />
          ) : (
            <QueryState query={categories}>
              {(list) => (
                <ClaimForm
                  key={user.id}
                  claimId={c.id}
                  categories={list}
                  initialRows={rowsFromItems(c.items)}
                  returnReason={
                    c.status === 'returned' ? actions.data?.findLast((a) => a.action === 'return')?.reason : null
                  }
                />
              )}
            </QueryState>
          )
        }
      </QueryState>
    </div>
  )
}
