import { expect, test } from 'vitest'
import { emptyRow, parseSatang, sumSatang, validateRows, type ItemRow } from './claimForm'

function row(amount: string, extra: Partial<ItemRow> = {}): ItemRow {
  return { ...emptyRow(), category_id: '1', expense_date: '2026-12-01', description: 'ค่าทางด่วน', amount, ...extra }
}

test('แปลงข้อความเป็นสตางค์ และปฏิเสธรูปแบบที่ไม่ใช่เงิน', () => {
  expect(parseSatang('12.5')).toBe(1250)
  expect(parseSatang(' 0.05 ')).toBe(5)
  expect(parseSatang('1,000')).toBeNull()
  expect(parseSatang('1.234')).toBeNull()
  expect(parseSatang('-1')).toBeNull()
})

test('ยอดรวม 0.1 + 0.2 ได้ 0.30 พอดี ไม่ใช่ 0.30000000000000004', () => {
  expect(0.1 + 0.2).not.toBe(0.3) // ปัญหาของ JavaScript ที่โจทย์เตือน
  expect(sumSatang([row('0.1'), row('0.2')])).toBe(30)
  expect(sumSatang([row('0.1'), row('abc')])).toBe(10) // แถวที่ยังพิมพ์ไม่ถูกนับเป็น 0
})

test('validate บอก error ตามแถวและช่องในรูปแบบเดียวกับ backend', () => {
  const result = validateRows([row('100'), row('0', { description: '   ', category_id: '' })])
  expect(result).toEqual({
    ok: false,
    errors: {
      'items.1.category_id': 'กรุณาเลือกหมวด',
      'items.1.amount': 'จำนวนเงินต้องมากกว่า 0',
      'items.1.description': 'กรุณากรอกรายละเอียด',
    },
  })

  expect(validateRows([row('-2')])).toEqual({
    ok: false,
    errors: {
      'items.0.amount': 'จำนวนเงินต้องมากกว่า 0',
    },
  })
})

test('ผ่าน validate แล้วได้ข้อมูลพร้อมส่ง backend', () => {
  expect(validateRows([row('1500.5', { description: '  แท็กซี่  ' })])).toEqual({
    ok: true,
    items: [{ category_id: 1, amount: 1500.5, expense_date: '2026-12-01', description: 'แท็กซี่' }],
  })
})
