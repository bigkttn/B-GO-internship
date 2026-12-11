import { z } from 'zod'
import type { ExpenseItem, ItemInput } from '../api/types'

const MAX_SATANG = 999_999_999_999 // 9,999,999,999.99 บาท ตาม api-spec ข้อ 4.1.7

// แถวในฟอร์ม เก็บเป็นข้อความตามที่ผู้ใช้พิมพ์ แปลงเป็นตัวเลขตอน validate เท่านั้น
export interface ItemRow {
  key: number // ใช้เป็น key ของ React อย่างเดียว ไม่ส่งไป backend
  category_id: string
  amount: string
  expense_date: string
  description: string
}

export type FieldErrors = Record<string, string> // key รูปแบบเดียวกับ field ของ backend เช่น items.1.amount

// แปลงข้อความจำนวนเงินเป็นสตางค์ (จำนวนเต็ม) โดยไม่ผ่านทศนิยมของ JavaScript เลย
// '12.5' → 1250, '0.1' → 10 คืน null ถ้าไม่ใช่ตัวเลขที่มีทศนิยมไม่เกิน 2 ตำแหน่ง
export function parseSatang(text: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text.trim())
  if (!match) return null
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
}

// ยอดรวมของทุกแถวเป็นสตางค์ แถวที่ยังพิมพ์ไม่ถูกนับเป็น 0 ยอดจึงขยับตามทันทีที่พิมพ์
export function sumSatang(rows: ItemRow[]): number {
  return rows.reduce((sum, row) => sum + (parseSatang(row.amount) ?? 0), 0)
}

// กฎเดียวกับ backend (POST /claims/:id/items ใน api-spec) ผิดตรงไหนแสดงที่ช่องนั้น
const itemSchema = z.object({
  category_id: z.string().min(1, 'กรุณาเลือกหมวด').transform(Number),
  amount: z
    .string()
    // ดักเลขติดลบก่อน เพื่อให้ขึ้น "จำนวนเงินต้องมากกว่า 0" แทนข้อความแจ้งรูปแบบทศนิยมผิด
    .refine((val) => !/^-\d+(?:\.\d{1,2})?$/.test(val.trim()), 'จำนวนเงินต้องมากกว่า 0')
    .transform(parseSatang)
    .pipe(
      z
        .number({ error: 'กรอกเป็นตัวเลข ทศนิยมไม่เกิน 2 ตำแหน่ง' })
        .min(1, 'จำนวนเงินต้องมากกว่า 0')
        .max(MAX_SATANG, 'จำนวนเงินต้องไม่เกิน 9,999,999,999.99'),
    ),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'กรุณาเลือกวันที่'),
  description: z.string().trim().min(1, 'กรุณากรอกรายละเอียด').max(500, 'รายละเอียดยาวไม่เกิน 500 ตัวอักษร'),
})

const claimFormSchema = z.object({ items: z.array(itemSchema).max(100, 'ใส่ได้ไม่เกิน 100 รายการ') })

// ตรวจเหตุผลตอนปฏิเสธหรือส่งกลับใบเบิก (ห้ามเว้นว่างหรือพิมพ์แต่ช่องว่าง)
export const reasonSchema = z.string().trim().min(1, 'กรุณากรอกเหตุผล').max(1000, 'เหตุผลยาวไม่เกิน 1000 ตัวอักษร')

// ตรวจทุกแถว ผ่านแล้วได้ข้อมูลพร้อมส่ง backend ไม่ผ่านได้ error แยกตามช่อง
export function validateRows(rows: ItemRow[]): { ok: true; items: ItemInput[] } | { ok: false; errors: FieldErrors } {
  const result = claimFormSchema.safeParse({ items: rows })
  if (!result.success) {
    const errors: FieldErrors = {}
    for (const issue of result.error.issues) errors[issue.path.join('.')] ??= issue.message
    return { ok: false, errors }
  }
  // แปลงสตางค์กลับเป็นบาทตอนส่งเท่านั้น การหารด้วย 100 ได้เลขที่ JSON แสดงเป็นทศนิยม 2 ตำแหน่งตรงตัว
  const items = result.data.items.map((item) => ({ ...item, amount: item.amount / 100 }))
  return { ok: true, items }
}

// key ของแถวใหม่ติดลบ ไม่ชนกับ id ของรายการจาก backend ซึ่งเป็นบวกเสมอ
let lastKey = 0

export function emptyRow(): ItemRow {
  lastKey -= 1
  return { key: lastKey, category_id: '', amount: '', expense_date: '', description: '' }
}

// แปลงรายการค่าใช้จ่ายที่ดึงจาก backend ให้เป็นรูปแบบข้อความสำหรับใส่ในฟอร์มแก้ไข
export function rowsFromItems(items: ExpenseItem[]): ItemRow[] {
  return items.map((item) => ({
    key: item.id,
    category_id: String(item.category_id),
    amount: String(item.amount),
    expense_date: item.expense_date,
    description: item.description,
  }))
}
