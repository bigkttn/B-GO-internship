import { expect, test } from 'vitest'
import type { Claim, ExpenseItem, User } from '../api/types'
import { approvalCount, approvalSteps, claimPermissions } from './approval'

const TS = '2026-12-01T00:00:00Z'

const ITEM: ExpenseItem = {
  id: 1,
  claim_id: 10,
  category_id: 1,
  amount: 100,
  expense_date: '2026-12-01',
  description: 'ค่าเดินทาง',
  created_at: TS,
  updated_at: TS,
}

function makeUser(overrides: Partial<User> & Pick<User, 'id' | 'role'>): User {
  return {
    name: `User ${overrides.id}`,
    email: `u${overrides.id}@example.com`,
    manager_id: null,
    created_at: TS,
    updated_at: TS,
    ...overrides,
  }
}

function makeClaim(overrides: Partial<Claim> = {}): Claim {
  return {
    id: 10,
    owner_id: 1,
    status: 'draft',
    total_amount: 100,
    submitted_at: null,
    created_at: TS,
    updated_at: TS,
    items: [ITEM],
    ...overrides,
  }
}

test('ไม่เกิน 5,000 บาท (รวม 5,000 พอดี) อนุมัติ 1 ขั้น เกินแล้ว 2 ขั้น', () => {
  expect(approvalCount(500_000)).toBe(1)
  expect(approvalCount(500_001)).toBe(2)
})

test('ขั้นที่ผ่านแล้ว กำลังรอ และยังไม่ถึง ตามสถานะของใบ', () => {
  expect(approvalSteps(730_000, 'pending_finance').map((s) => s.state)).toEqual(['done', 'done', 'current'])
  expect(approvalSteps(120_000, 'approved').map((s) => s.state)).toEqual(['done', 'done'])
  expect(approvalSteps(320_000, 'rejected').map((s) => s.state)).toEqual(['done', 'rejected'])
})

test('สิทธิ์การแก้ไข ส่ง และอนุมัติ ตรงตามเจ้าของ หัวหน้าตรง ฝ่ายการเงิน และห้ามอนุมัติใบตัวเอง', () => {
  const owner = makeUser({ id: 1, role: 'employee', manager_id: 3 })
  const directManager = makeUser({ id: 3, role: 'manager' })
  const wrongManager = makeUser({ id: 4, role: 'manager' })
  const finance = makeUser({ id: 5, role: 'finance' })

  // เจ้าของแก้ไขได้เมื่อเป็น draft หรือ returned และส่งได้เมื่อมีอย่างน้อย 1 รายการ
  expect(claimPermissions(owner, makeClaim({ status: 'draft', items: [] }), owner)).toEqual({
    canEdit: true,
    canSubmit: false,
    canDecide: false,
  })
  expect(claimPermissions(owner, makeClaim({ status: 'returned', items: [ITEM] }), owner)).toEqual({
    canEdit: true,
    canSubmit: true,
    canDecide: false,
  })
  expect(claimPermissions(owner, makeClaim({ status: 'pending_manager' }), owner)).toEqual({
    canEdit: false,
    canSubmit: false,
    canDecide: false,
  })

  // หัวหน้าของเจ้าของใบอนุมัติได้ตอน pending_manager ส่วนหัวหน้าคนอื่นไม่ได้
  const pendingManagerClaim = makeClaim({ status: 'pending_manager' })
  expect(claimPermissions(directManager, pendingManagerClaim, owner)).toEqual({
    canEdit: false,
    canSubmit: false,
    canDecide: true,
  })
  expect(claimPermissions(wrongManager, pendingManagerClaim, owner)).toEqual({
    canEdit: false,
    canSubmit: false,
    canDecide: false,
  })

  // ฝ่ายการเงินอนุมัติได้เฉพาะตอน pending_finance
  const pendingFinanceClaim = makeClaim({ status: 'pending_finance' })
  expect(claimPermissions(finance, pendingFinanceClaim, owner)).toEqual({
    canEdit: false,
    canSubmit: false,
    canDecide: true,
  })
  expect(claimPermissions(finance, pendingManagerClaim, owner)).toEqual({
    canEdit: false,
    canSubmit: false,
    canDecide: false,
  })

  // ห้ามอนุมัติใบตัวเอง แม้มี role ที่ตรงกับสถานะ
  const selfManager = makeUser({ id: 3, role: 'manager', manager_id: 3 })
  expect(claimPermissions(selfManager, makeClaim({ owner_id: 3, status: 'pending_manager' }), selfManager)).toEqual({
    canEdit: false,
    canSubmit: false,
    canDecide: false,
  })
  expect(claimPermissions(finance, makeClaim({ owner_id: 5, status: 'pending_finance' }), finance)).toEqual({
    canEdit: false,
    canSubmit: false,
    canDecide: false,
  })
})
