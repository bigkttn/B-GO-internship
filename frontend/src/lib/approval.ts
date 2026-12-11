import type { Claim, ClaimStatus, User } from '../api/types'

export const ONE_STEP_LIMIT = 500_000 // 5,000 บาท เป็นสตางค์ ยอดไม่เกินนี้ (รวม 5,000 พอดี) หัวหน้าอนุมัติขั้นเดียวจบ

// จำนวนขั้นอนุมัติตามยอดรวม (สตางค์): 1 = หัวหน้า, 2 = หัวหน้า แล้ว finance
export function approvalCount(totalSatang: number): 1 | 2 {
  return totalSatang > ONE_STEP_LIMIT ? 2 : 1
}

export type StepState = 'done' | 'current' | 'todo' | 'rejected'

export interface Step {
  label: string
  state: StepState
}

// ขั้นทั้งหมดของใบเบิก พร้อมสถานะของแต่ละขั้น
// rejectedFrom = สถานะก่อนถูกปฏิเสธ (จากประวัติ) บอกว่าถูกปฏิเสธที่ขั้นหัวหน้าหรือ finance
export function approvalSteps(totalSatang: number, status: ClaimStatus, rejectedFrom?: ClaimStatus): Step[] {
  const labels = ['ส่งใบเบิก', 'หัวหน้าอนุมัติ']
  if (approvalCount(totalSatang) === 2) labels.push('การเงินอนุมัติ')

  // ลำดับของขั้นที่กำลังรอ ขั้นก่อนหน้านี้ผ่านแล้ว ขั้นหลังจากนี้ยังไม่ถึง
  const currentIndex: Record<ClaimStatus, number> = {
    draft: 0,
    returned: 0,
    pending_manager: 1,
    pending_finance: 2,
    approved: labels.length,
    rejected: rejectedFrom === 'pending_finance' ? 2 : 1,
  }
  const at = currentIndex[status]

  return labels.map((label, i) => {
    if (i < at) return { label, state: 'done' }
    if (i > at) return { label, state: 'todo' }
    return { label, state: status === 'rejected' ? 'rejected' : 'current' }
  })
}

// สิ่งที่ผู้ใช้ทำกับใบนี้ได้ ตรงกับตารางข้อ 3 ใน docs/screens.md
// ช่วยแค่ซ่อนปุ่ม backend ยังตรวจสิทธิ์ทุก request อยู่ดี
export function claimPermissions(user: User, claim: Claim, owner: User | undefined) {
  const isOwner = claim.owner_id === user.id
  const editable = isOwner && (claim.status === 'draft' || claim.status === 'returned')
  const canDecide =
    !isOwner &&
    ((claim.status === 'pending_manager' && user.role === 'manager' && owner?.manager_id === user.id) ||
      (claim.status === 'pending_finance' && user.role === 'finance'))

  return {
    canEdit: editable,
    canSubmit: editable && claim.items.length > 0,
    canDecide,
  }
}
