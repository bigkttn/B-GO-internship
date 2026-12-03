# API Spec: ระบบเบิกค่าใช้จ่ายพร้อมการอนุมัติ

## 4.1 ข้อตกลงร่วม

- **4.1.1 Base path:** `/api/v1` (เช่น `GET /api/v1/categories`)
- **4.1.2 Content-Type:** `application/json` สำหรับ request และ response ที่มี body
- **4.1.3 การระบุตัวตน:** ทุก request ต้องส่ง header `X-User-ID` เป็น ID ของผู้ใช้ (จำนวนเต็ม > 0) เช่น `X-User-ID: 1`
  - ถ้าไม่ส่ง, ไม่ใช่ตัวเลข, เป็น 0 หรือไม่พบผู้ใช้ จะได้ `401 UNAUTHENTICATED`
- **4.1.4 รูปแบบ error:** ทุก error ในระบบตอบกลับเป็น JSON รูปแบบเดียวกัน

  ```json
  { "error": { "code": "INVALID_STATUS", "message": "สถานะใบเบิกไม่อนุญาตให้ทำรายการนี้" } }
  ```

  - `code` รหัส error สำหรับให้โปรแกรมฝั่ง client แยกกรณี (ดูตาราง 4.2)
  - `message` คำอธิบายภาษาไทยสำหรับคนอ่าน
- **4.1.5 รูปแบบวันเวลา**
  - วันเวลา (`created_at`, `updated_at`, `submitted_at`) ใช้ ISO 8601 พร้อม timezone เช่น `2026-12-03T10:34:29+07:00`
  - วันที่ (`expense_date`) ใช้ `YYYY-MM-DD` เช่น `2026-12-03`
- **4.1.6 Pagination:** ใช้กับทุก endpoint ที่คืนรายการแบบแบ่งหน้า

  ```
  Query:    page       integer  optional, ค่าเริ่มต้น 1, ต้อง >= 1
            page_size  integer  optional, ค่าเริ่มต้น 20, ต้องอยู่ระหว่าง 1–100
  Response: { "data": [...], "page": 1, "page_size": 20, "total": 135 }
  ```

  - `total` คือจำนวนรายการทั้งหมดที่ตรงเงื่อนไข ไม่ใช่จำนวนในหน้านี้
  - ถ้า `page` หรือ `page_size` ไม่ใช่ตัวเลขหรือเกินช่วง จะได้ `400 VALIDATION_ERROR`

## 4.2 ตาราง Error Code

| Code | HTTP Status | ความหมาย | ที่มา |
| --- | --- | --- | --- |
| `VALIDATION_ERROR` | 400 | ข้อมูลที่ส่งมาไม่ถูกต้อง (field ขาด, ผิดรูปแบบ, JSON พัง) | handler |
| `UNAUTHENTICATED` | 401 | ไม่มี `X-User-ID` หรือไม่พบผู้ใช้ในระบบ | Auth middleware |
| `FORBIDDEN` | 403 | ไม่มีสิทธิ์ทำรายการนี้ (role ไม่ตรง หรือไม่ใช่ใบของตัวเอง/ลูกทีม) | service |
| `SELF_APPROVAL` | 403 | ห้ามอนุมัติ ปฏิเสธ หรือส่งกลับใบเบิกของตัวเอง | service |
| `NOT_FOUND` | 404 | ไม่พบใบเบิก รายการ หมวดหมู่ หรือ endpoint | service / Fiber |
| `METHOD_NOT_ALLOWED` | 405 | path ถูกต้องแต่ใช้ HTTP method ไม่รองรับ | Fiber |
| `INVALID_STATUS` | 409 | สถานะใบเบิกไม่อนุญาตให้ทำรายการนี้ (เช่น แก้ใบที่ส่งแล้ว, อนุมัติซ้ำ) | service |
| `EMPTY_CLAIM` | 409 | ส่งใบเบิกที่ยังไม่มีรายการค่าใช้จ่าย | service |
| `NO_MANAGER` | 409 | เจ้าของใบเบิกไม่มีหัวหน้าสำหรับอนุมัติขั้นแรก | service |
| `REQUEST_ERROR` | อื่น ๆ | error อื่น ๆ จาก framework (เช่น body ใหญ่เกินกำหนด) | Fiber |
| `INTERNAL_ERROR` | 500 | เกิดข้อผิดพลาดภายในระบบ | ระบบ / ErrorHandler |