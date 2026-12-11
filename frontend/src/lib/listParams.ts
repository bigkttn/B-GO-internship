import type { ClaimStatus } from '../api/types'
import { STATUS_LABEL } from './labels'

// อ่านค่าจาก URL ซึ่งผู้ใช้พิมพ์แก้เองได้ ค่าที่ไม่ถูกต้องให้ใช้ค่า default แทน ไม่ส่งค่าแปลก ๆ ไปที่ backend
export function parseStatus(value: string | null): ClaimStatus | undefined {
  return value !== null && isClaimStatus(value) ? value : undefined
}

export function parsePage(value: string | null): number {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 && page <= 1_000_000 ? page : 1
}

function isClaimStatus(value: string): value is ClaimStatus {
  return Object.hasOwn(STATUS_LABEL, value)
}
