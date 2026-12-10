import { ApiError } from './client'

// ข้อความที่ผู้ใช้เห็น ตรงกับตารางข้อ 5 ใน docs/screens.md ห้ามแสดง code หรือ message ดิบจาก backend
const MESSAGES: Partial<Record<string, string>> = {
    VALIDATION_ERROR: 'ข้อมูลที่ส่งไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
    UNAUTHENTICATED: 'ไม่พบผู้ใช้ที่เลือก กรุณาเลือกผู้ใช้ใหม่',
    FORBIDDEN: 'คุณไม่มีสิทธิ์ดูหรือทำรายการกับใบเบิกนี้',
    SELF_APPROVAL: 'ไม่สามารถอนุมัติ ปฏิเสธ หรือส่งกลับใบเบิกของตัวเองได้',
    NOT_FOUND: 'ไม่พบใบเบิกนี้ อาจถูกลบไปแล้ว',
    CATEGORY_NOT_FOUND: 'ไม่พบหมวดค่าใช้จ่ายนี้ กรุณาเลือกใหม่',
    INVALID_STATUS: 'สถานะใบเบิกเปลี่ยนไปแล้ว อาจมีคนดำเนินการก่อนหน้า หน้าจอแสดงข้อมูลล่าสุดให้แล้ว',
    EMPTY_CLAIM: 'ต้องมีอย่างน้อย 1 รายการก่อนส่ง',
    TOTAL_TOO_LARGE: 'ยอดรวมของใบเบิกเกินจำนวนที่ระบบรองรับ',
    NETWORK_ERROR: 'เชื่อมต่อระบบไม่ได้ กรุณาตรวจสอบว่า backend ทำงานอยู่',
}

const FALLBACK = 'เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง'

// errorMessage แปล error อะไรก็ได้เป็นข้อความภาษาไทย ใช้กับข้อความรวมด้านบนหน้าหรือฟอร์ม
export function errorMessage(err: unknown): string {
    if (err instanceof ApiError) return MESSAGES[err.code] ?? FALLBACK
    return FALLBACK
}

// fieldMessage ใช้แสดงใต้ช่องที่ backend บอกมาใน field
export function fieldMessage(err: ApiError): string{
    return err.code === 'CATEGORY_NOT_FOUND' ? errorMessage(err): 'ข้อมูลในช่องนี้ไม่ถูกต้อง'
}