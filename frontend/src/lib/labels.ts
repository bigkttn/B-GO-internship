import type { ActionType, ClaimStatus } from '../api/types'

// ชื่อสถานะภาษาไทยที่ผู้ใช้เห็น ใช้ที่เดียวทั้งแอป
export const STATUS_LABEL: Record<ClaimStatus, string> = {
  draft: 'ร่าง',
  pending_manager: 'รอหัวหน้าอนุมัติ',
  pending_finance: 'รอการเงินอนุมัติ',
  approved: 'อนุมัติแล้ว',
  rejected: 'ถูกปฏิเสธ',
  returned: 'ถูกส่งกลับให้แก้ไข',
}

// ชื่อการดำเนินการภาษาไทยสำหรับแสดงในประวัติการดำเนินการ (Timeline)
export const ACTION_LABEL: Record<ActionType, string> = {
  submit: 'ส่งใบเบิก',
  approve: 'อนุมัติ',
  reject: 'ปฏิเสธ',
  return: 'ส่งกลับให้แก้ไข',
}
