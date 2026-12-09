# API Spec: ระบบเบิกค่าใช้จ่ายพร้อมการอนุมัติ

## 4.1 ข้อตกลงร่วม

- **4.1.1 Base path:** `/api/v1` (เช่น `GET /api/v1/categories`)
- **4.1.2 Content-Type:** `application/json` สำหรับ request และ response ที่มี body
- **4.1.3 การระบุตัวตน:** ทุก request ต้องส่ง header `X-User-ID` เป็น ID ของผู้ใช้ (จำนวนเต็ม > 0) เช่น `X-User-ID: 1`
  - ถ้าไม่ส่ง, ไม่ใช่ตัวเลข, เป็น 0 หรือไม่พบผู้ใช้ จะได้ `401 UNAUTHENTICATED`
  - ยกเว้น `GET /api/v1/users` ที่ไม่ต้องส่ง (ตัวเลือกผู้ใช้ของ frontend ต้องโหลดรายชื่อก่อนรู้ว่าเป็นใคร)
- **4.1.4 รูปแบบ error:** ทุก error ในระบบตอบกลับเป็น JSON รูปแบบเดียวกัน

    ```json
  { "error": { "code": "VALIDATION_ERROR", "message": "amount ต้องมากกว่า 0", "field": "items.1.amount" } }
  ```

  - `code` รหัส error สำหรับให้โปรแกรมฝั่ง client แยกกรณี (ดูตาราง 4.2)
  - `message` คำอธิบายภาษาไทยสำหรับคนอ่าน
  - `field` (มีเฉพาะ error ที่ผูกกับช่องใดช่องหนึ่ง) ชื่อ field ที่ผิด ถ้าอยู่ในรายการจะบอกแถวด้วย เช่น `items.1.amount` = แถวที่ 2 (เริ่มนับจาก 0)
- **4.1.5 รูปแบบวันเวลา**
  - วันเวลา (`created_at`, `updated_at`, `submitted_at`) ใช้ ISO 8601 พร้อม timezone เช่น `2026-12-03T10:34:29+07:00`
  - วันที่ (`expense_date`) ใช้ `YYYY-MM-DD` เช่น `2026-12-03`
- **4.1.6 Pagination:** ใช้กับทุก endpoint ที่คืนรายการแบบแบ่งหน้า

  ```
  Query:    page       integer  optional, ค่าเริ่มต้น 1, ต้องอยู่ระหว่าง 1–1000000
            page_size  integer  optional, ค่าเริ่มต้น 20, ต้องอยู่ระหว่าง 1–100
  Response: { "data": [...], "page": 1, "page_size": 20, "total": 135 }
  ```

  - `total` คือจำนวนรายการทั้งหมดที่ตรงเงื่อนไข ไม่ใช่จำนวนในหน้านี้
  - ถ้า `page` หรือ `page_size` ไม่ใช่ตัวเลขหรือเกินช่วง จะได้ `400 VALIDATION_ERROR`
- **4.1.7 จำนวนเงิน** (`amount`, `total_amount`)
  - เป็นตัวเลข JSON (ไม่ใส่เครื่องหมายคำพูด) ทศนิยมไม่เกิน 2 ตำแหน่ง เช่น `1500.5`
  - `amount` ต่อรายการ 0.01 – 9999999999.99 (เก็บใน DB เป็น `numeric(12,2)`)
  - ยอดรวมของใบเกินเพดานนี้ไม่ได้เช่นกัน จะได้ `409 TOTAL_TOO_LARGE`
  - ระบบตัด 0 ท้ายทศนิยมตอนส่งออก เช่น เก็บ `1500.50` จะตอบกลับเป็น `1500.5`

## 4.2 ตาราง Error Code

| Code | HTTP Status | ความหมาย | ที่มา |
| --- | --- | --- | --- |
| `VALIDATION_ERROR` | 400 | ข้อมูลที่ส่งมาไม่ถูกต้อง (field ขาด, ผิดรูปแบบ, JSON พัง) | handler |
| `UNAUTHENTICATED` | 401 | ไม่มี `X-User-ID` หรือไม่พบผู้ใช้ในระบบ | Auth middleware |
| `FORBIDDEN` | 403 | ไม่มีสิทธิ์ทำรายการนี้ (role ไม่ตรง หรือไม่ใช่ใบของตัวเอง/ลูกทีม) | service |
| `SELF_APPROVAL` | 403 | ห้ามอนุมัติ ปฏิเสธ หรือส่งกลับใบเบิกของตัวเอง | service |
| `NOT_FOUND` | 404 | ไม่พบใบเบิก รายการในใบ หรือ endpoint | service / Fiber |
| `CATEGORY_NOT_FOUND` | 404 | ไม่พบหมวดค่าใช้จ่าย (`category_id`) ที่ระบุ | service |
| `METHOD_NOT_ALLOWED` | 405 | path ถูกต้องแต่ใช้ HTTP method ไม่รองรับ | Fiber |
| `INVALID_STATUS` | 409 | สถานะใบเบิกไม่อนุญาตให้ทำรายการนี้ (เช่น แก้ใบที่ส่งแล้ว, อนุมัติซ้ำ) | service |
| `EMPTY_CLAIM` | 409 | ส่งใบเบิกที่ยังไม่มีรายการค่าใช้จ่าย | service |
| `TOTAL_TOO_LARGE` | 409 | เพิ่มหรือแก้รายการแล้วยอดรวมของใบเกิน 9999999999.99 | repository |
| `REQUEST_ERROR` | อื่น ๆ | error อื่น ๆ จาก framework (เช่น body ใหญ่เกินกำหนด) | Fiber |
| `INTERNAL_ERROR` | 500 | เกิดข้อผิดพลาดภายในระบบ | ระบบ / ErrorHandler |
## 4.3 รายการ endpoint

> ทุก endpoint ต้องส่ง header `X-User-ID` (ยกเว้น `GET /api/v1/users`) และอาจได้ `500 INTERNAL_ERROR` เมื่อระบบขัดข้อง (เช่น ฐานข้อมูลล่ม) จึงไม่เขียนซ้ำในแต่ละ endpoint

### GET /api/v1/me

```
GET /api/v1/me
ดูข้อมูลผู้ใช้ที่กำลังเรียก (ตาม X-User-ID)
Role: ทุก role

Headers:  X-User-ID (required)

200 OK
{ "id": 1, "name": "Somchai", "email": "somchai@example.com", "role": "employee", "manager_id": 3,
  "created_at": "2026-12-03T10:34:29+07:00", "updated_at": "2026-12-03T10:34:29+07:00" }

Errors:
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
```

### GET /api/v1/users

```
GET /api/v1/users
ดูรายชื่อผู้ใช้ทั้งหมด เรียงตาม id ใช้ทำตัวเลือกผู้ใช้ และแสดงชื่อแทน id ในประวัติ
Role: ทุกคน ไม่ต้องส่ง X-User-ID (endpoint เดียวในระบบที่ไม่ต้องส่ง)

200 OK
[ { "id": 1, "name": "Somchai", "email": "somchai@example.com", "role": "employee", "manager_id": 3,
    "created_at": "2026-12-03T10:34:29+07:00", "updated_at": "2026-12-03T10:34:29+07:00" },
  { "id": 3, "name": "Manee", "email": "manee@example.com", "role": "manager", "manager_id": null,
    "created_at": "2026-12-03T10:34:29+07:00", "updated_at": "2026-12-03T10:34:29+07:00" } ]

Errors:
405 METHOD_NOT_ALLOWED  ใช้ method อื่นที่ไม่ใช่ GET (ถ้าไม่ส่ง X-User-ID จะได้ 401 UNAUTHENTICATED ก่อน)
```

### GET /api/v1/categories

```
GET /api/v1/categories
ดูหมวดค่าใช้จ่ายทั้งหมด (ใช้เลือก category_id ตอนเพิ่มรายการ)
Role: ทุก role

Headers:  X-User-ID (required)

200 OK
[ { "id": 1, "name": "ค่าเดินทาง" }, { "id": 2, "name": "ค่าอาหาร" }, { "id": 3, "name": "ค่าที่พัก" } ]

Errors:
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
```

### POST /api/v1/claims

```
POST /api/v1/claims
สร้างใบเบิกใหม่ในสถานะ draft ผู้เรียกเป็นเจ้าของใบ
Role: employee

Headers:  X-User-ID (required)
Body:     ไม่มี

201 Created
{ "id": 3, "owner_id": 1, "status": "draft", "total_amount": 0, "submitted_at": null,
  "created_at": "2026-12-03T10:34:29+07:00", "updated_at": "2026-12-03T10:34:29+07:00", "items": [] }

Errors:
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 FORBIDDEN          ผู้เรียกไม่ใช่ employee
```

### GET /api/v1/claims

```
GET /api/v1/claims
ดูรายการใบเบิกที่ผู้เรียกมีสิทธิ์เห็น พร้อมรายการค่าใช้จ่ายในแต่ละใบ เรียงจากใบใหม่ไปเก่า (id มากไปน้อย)
Role: employee เห็นเฉพาะใบของตัวเอง
      manager เห็นใบของลูกทีมโดยตรง
      finance เห็นทุกใบ

Headers:  X-User-ID (required)
Query:
  status      string   optional, หนึ่งใน draft | pending_manager | pending_finance | approved | rejected | returned
                       ไม่ส่งหรือเป็นค่าว่าง = ทุกสถานะ
  page        integer  optional, ค่าเริ่มต้น 1, 1–1000000
  page_size   integer  optional, ค่าเริ่มต้น 20, 1–100

ตัวอย่าง
GET /api/v1/claims?status=approved&page=1&page_size=20

200 OK   (ไม่มีใบที่ตรงเงื่อนไข หรือขอหน้าที่เกินหน้าสุดท้าย จะได้ "data": [])
{ "data": [
    { "id": 4, "owner_id": 1, "status": "approved", "total_amount": 650,
      "submitted_at": "2026-12-04T16:50:30+07:00",
      "created_at": "2026-12-04T16:50:30+07:00", "updated_at": "2026-12-04T16:50:30+07:00",
      "items": [
        { "id": 6, "claim_id": 4, "category_id": 2, "amount": 650, "expense_date": "2026-12-04",
          "description": "ค่าอาหารประชุมทีม",
          "created_at": "2026-12-04T16:50:30+07:00", "updated_at": "2026-12-04T16:50:30+07:00" }
      ] }
  ],
  "page": 1, "page_size": 20, "total": 1 }

Errors:
400 VALIDATION_ERROR   status ไม่ใช่ค่าที่กำหนด, page หรือ page_size ไม่ใช่ตัวเลขหรือเกินช่วง
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
```

### GET /api/v1/claims/:id

```
GET /api/v1/claims/:id
ดูใบเบิก 1 ใบพร้อมรายการค่าใช้จ่ายทั้งหมด (เรียงตาม id)
Role: เจ้าของใบ, manager ที่เป็นหัวหน้าของเจ้าของใบ, finance ทุกคน

Headers:  X-User-ID (required)
Path:
  id   integer  required, > 0

200 OK
{ "id": 3, "owner_id": 1, "status": "draft", "total_amount": 1500.5, "submitted_at": null,
  "created_at": "2026-12-03T10:34:29+07:00", "updated_at": "2026-12-03T10:40:02+07:00",
  "items": [
    { "id": 7, "claim_id": 3, "category_id": 1, "amount": 1500.5, "expense_date": "2026-12-01",
      "description": "ค่าแท็กซี่ไปพบลูกค้า",
      "created_at": "2026-12-03T10:40:02+07:00", "updated_at": "2026-12-03T10:40:02+07:00" }
  ] }

Errors:
400 VALIDATION_ERROR   id ไม่ใช่ตัวเลขที่มากกว่า 0
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 FORBIDDEN          ไม่ใช่เจ้าของใบ, ไม่ใช่หัวหน้าของเจ้าของใบ และไม่ใช่ finance
404 NOT_FOUND          ไม่พบใบเบิก
```

### POST /api/v1/claims/:id/items

```
POST /api/v1/claims/:id/items
เพิ่มรายการค่าใช้จ่ายในใบเบิก แล้วคำนวณ total_amount ของใบใหม่
Role: เจ้าของใบเท่านั้น, ใบต้องอยู่ในสถานะ draft หรือ returned

Headers:  X-User-ID (required)
Path:
  id            integer  required, > 0
Body:
  category_id   integer  required, > 0, ต้องเป็นหมวดที่มีอยู่จริง
  amount        number   required, 0.01–9999999999.99, ทศนิยมไม่เกิน 2 ตำแหน่ง
  expense_date  string   required, รูปแบบ YYYY-MM-DD
  description   string   required, 1–500 ตัวอักษร (ตัดช่องว่างหน้า-หลังก่อนนับ)

201 Created
{ "id": 7, "claim_id": 3, "category_id": 1, "amount": 1500.5, "expense_date": "2026-12-01",
  "description": "ค่าแท็กซี่ไปพบลูกค้า",
  "created_at": "2026-12-03T10:40:02+07:00", "updated_at": "2026-12-03T10:40:02+07:00" }

Errors:
400 VALIDATION_ERROR    id ผิด, body ไม่ใช่ JSON หรือ field ไม่ครบ/ผิดกฎด้านบน (field: ชื่อช่องที่ผิด เช่น amount)
401 UNAUTHENTICATED     ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 FORBIDDEN           ผู้เรียกไม่ใช่เจ้าของใบ
404 NOT_FOUND           ไม่พบใบเบิก
404 CATEGORY_NOT_FOUND  ไม่พบ category_id ที่ระบุ (field: category_id)
409 INVALID_STATUS      ใบไม่ได้อยู่ในสถานะ draft หรือ returned
409 TOTAL_TOO_LARGE     เพิ่มรายการแล้วยอดรวมของใบเกิน 9999999999.99
```

### PUT /api/v1/claims/:id/items

```
PUT /api/v1/claims/:id/items
แทนที่รายการทั้งหมดในใบด้วยชุดที่ส่งมา แล้วคำนวณ total_amount ใหม่ ทำใน transaction เดียว
สำเร็จทั้งหมดหรือไม่เปลี่ยนอะไรเลย id ของรายการจะเปลี่ยนใหม่ทุกครั้งที่เรียก
Role: เจ้าของใบเท่านั้น, ใบต้องอยู่ในสถานะ draft หรือ returned

Headers:  X-User-ID (required)
Path:
  id      integer  required, > 0
Body:
  items   array    required, 0–100 รายการ ([] = ลบทุกรายการ), แต่ละรายการใช้กฎเดียวกับ
                   POST /api/v1/claims/:id/items (category_id, amount, expense_date, description)

ตัวอย่าง body
{ "items": [
    { "category_id": 1, "amount": 0.1, "expense_date": "2026-12-01", "description": "ค่าทางด่วน" },
    { "category_id": 2, "amount": 0.2, "expense_date": "2026-12-02", "description": "ค่าน้ำดื่ม" } ] }

200 OK   (ใบเบิกทั้งใบ รูปแบบเดียวกับ GET /api/v1/claims/:id)
{ "id": 1, "owner_id": 1, "status": "draft", "total_amount": 0.3, "submitted_at": null,
  "created_at": "2026-12-03T10:34:29+07:00", "updated_at": "2026-12-03T11:05:47+07:00",
  "items": [
    { "id": 10, "claim_id": 1, "category_id": 1, "amount": 0.1, "expense_date": "2026-12-01",
      "description": "ค่าทางด่วน",
      "created_at": "2026-12-03T11:05:47+07:00", "updated_at": "2026-12-03T11:05:47+07:00" },
    { "id": 11, "claim_id": 1, "category_id": 2, "amount": 0.2, "expense_date": "2026-12-02",
      "description": "ค่าน้ำดื่ม",
      "created_at": "2026-12-03T11:05:47+07:00", "updated_at": "2026-12-03T11:05:47+07:00" } ] }

Errors:
400 VALIDATION_ERROR    id ผิด, body ไม่ใช่ JSON, ไม่มี items (field: items), เกิน 100 รายการ (field: items)
                        หรือรายการใดผิดกฎ (field: items.<แถว>.<ช่อง> เช่น items.1.amount)
401 UNAUTHENTICATED     ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 FORBIDDEN           ผู้เรียกไม่ใช่เจ้าของใบ
404 NOT_FOUND           ไม่พบใบเบิก
404 CATEGORY_NOT_FOUND  ไม่พบหมวดของรายการใด (field: items.<แถว>.category_id)
409 INVALID_STATUS      ใบไม่ได้อยู่ในสถานะ draft หรือ returned
409 TOTAL_TOO_LARGE     ยอดรวมของรายการทั้งหมดเกิน 9999999999.99
```

### PUT /api/v1/claims/:id/items/:itemId

```
PUT /api/v1/claims/:id/items/:itemId
แก้ไขรายการค่าใช้จ่าย (ส่งครบทุก field แทนที่ค่าเดิม) แล้วคำนวณ total_amount ของใบใหม่
Role: เจ้าของใบเท่านั้น, ใบต้องอยู่ในสถานะ draft หรือ returned

Headers:  X-User-ID (required)
Path:
  id            integer  required, > 0
  itemId        integer  required, > 0, ต้องเป็นรายการที่อยู่ในใบ id นี้
Body:           เหมือน POST /api/v1/claims/:id/items ทุก field

200 OK
{ "id": 7, "claim_id": 3, "category_id": 2, "amount": 320, "expense_date": "2026-12-02",
  "description": "ค่าอาหารกลางวันกับลูกค้า",
  "created_at": "2026-12-03T10:40:02+07:00", "updated_at": "2026-12-03T11:05:47+07:00" }

Errors:
400 VALIDATION_ERROR    id/itemId ผิด, body ไม่ใช่ JSON หรือ field ไม่ครบ/ผิดกฎ (field: ชื่อช่องที่ผิด เช่น amount)
401 UNAUTHENTICATED     ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 FORBIDDEN           ผู้เรียกไม่ใช่เจ้าของใบ
404 NOT_FOUND           ไม่พบใบเบิก หรือไม่พบรายการนี้ในใบนี้
404 CATEGORY_NOT_FOUND  ไม่พบ category_id ที่ระบุ (field: category_id)
409 INVALID_STATUS      ใบไม่ได้อยู่ในสถานะ draft หรือ returned
409 TOTAL_TOO_LARGE     แก้รายการแล้วยอดรวมของใบเกิน 9999999999.99
```

### DELETE /api/v1/claims/:id/items/:itemId

```
DELETE /api/v1/claims/:id/items/:itemId
ลบรายการค่าใช้จ่าย แล้วคำนวณ total_amount ของใบใหม่ (ลบหมดแล้วเป็น 0)
Role: เจ้าของใบเท่านั้น, ใบต้องอยู่ในสถานะ draft หรือ returned

Headers:  X-User-ID (required)
Path:
  id       integer  required, > 0
  itemId   integer  required, > 0, ต้องเป็นรายการที่อยู่ในใบ id นี้

204 No Content   (ไม่มี body)

Errors:
400 VALIDATION_ERROR   id หรือ itemId ไม่ใช่ตัวเลขที่มากกว่า 0
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 FORBIDDEN          ผู้เรียกไม่ใช่เจ้าของใบ
404 NOT_FOUND          ไม่พบใบเบิก หรือไม่พบรายการนี้ในใบนี้
409 INVALID_STATUS     ใบไม่ได้อยู่ในสถานะ draft หรือ returned
```

### DELETE /api/v1/claims/:id

```
DELETE /api/v1/claims/:id
ลบใบเบิกทั้งใบ รายการทั้งหมดในใบถูกลบตามไปด้วย
Role: เจ้าของใบเท่านั้น, ใบต้องอยู่ในสถานะ draft หรือ returned

Headers:  X-User-ID (required)
Path:
  id   integer  required, > 0

204 No Content   (ไม่มี body)

Errors:
400 VALIDATION_ERROR   id ไม่ใช่ตัวเลขที่มากกว่า 0
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 FORBIDDEN          ผู้เรียกไม่ใช่เจ้าของใบ
404 NOT_FOUND          ไม่พบใบเบิก
409 INVALID_STATUS     ใบไม่ได้อยู่ในสถานะ draft หรือ returned
```

### POST /api/v1/claims/:id/submit

```
POST /api/v1/claims/:id/submit
ส่งใบเบิกให้หัวหน้าอนุมัติ ใช้ได้ทั้งส่งครั้งแรกและส่งใหม่หลังถูกส่งกลับ
Role: เจ้าของใบเท่านั้น, ใบต้องอยู่ในสถานะ draft หรือ returned และมีอย่างน้อย 1 รายการ

Headers:  X-User-ID (required)
Path:
  id       integer  required, > 0
Body:      ไม่ต้องส่งก็ได้
  reason   string   optional, ไม่เกิน 1000 ตัวอักษร (ตัดช่องว่างหน้า-หลังก่อนนับ) เก็บเป็นหมายเหตุในประวัติ

200 OK   (status เป็น pending_manager, submitted_at เป็นเวลาที่ส่งล่าสุด)
{ "id": 3, "owner_id": 1, "status": "pending_manager", "total_amount": 1500.5,
  "submitted_at": "2026-12-03T11:00:15+07:00",
  "created_at": "2026-12-03T10:34:29+07:00", "updated_at": "2026-12-03T11:00:15+07:00",
  "items": [
    { "id": 7, "claim_id": 3, "category_id": 1, "amount": 1500.5, "expense_date": "2026-12-01",
      "description": "ค่าแท็กซี่ไปพบลูกค้า",
      "created_at": "2026-12-03T10:40:02+07:00", "updated_at": "2026-12-03T10:40:02+07:00" }
  ] }

Errors:
400 VALIDATION_ERROR   id ผิด, body ไม่ใช่ JSON หรือ reason เกิน 1000 ตัวอักษร
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 FORBIDDEN          ผู้เรียกไม่ใช่เจ้าของใบ
404 NOT_FOUND          ไม่พบใบเบิก
409 INVALID_STATUS     ใบไม่ได้อยู่ในสถานะ draft หรือ returned
409 EMPTY_CLAIM        ใบยังไม่มีรายการค่าใช้จ่าย
```

### POST /api/v1/claims/:id/approve

```
POST /api/v1/claims/:id/approve
อนุมัติใบเบิกในขั้นของตัวเอง
Role: manager ที่เป็นหัวหน้าของเจ้าของใบ (ใบสถานะ pending_manager)
      finance ทุกคน (ใบสถานะ pending_finance)

สถานะหลังอนุมัติ:
  pending_manager, ยอดไม่เกิน 5,000 (รวม 5,000 พอดี)  → approved
  pending_manager, ยอดเกิน 5,000                     → pending_finance
  pending_finance                                    → approved

Headers:  X-User-ID (required)
Path:
  id       integer  required, > 0
Body:      ไม่ต้องส่งก็ได้
  reason   string   optional, ไม่เกิน 1000 ตัวอักษร (ตัดช่องว่างหน้า-หลังก่อนนับ) เก็บเป็นหมายเหตุในประวัติ

200 OK
{ "id": 3, "owner_id": 1, "status": "approved", "total_amount": 1500.5,
  "submitted_at": "2026-12-03T11:00:15+07:00",
  "created_at": "2026-12-03T10:34:29+07:00", "updated_at": "2026-12-03T13:20:41+07:00",
  "items": [
    { "id": 7, "claim_id": 3, "category_id": 1, "amount": 1500.5, "expense_date": "2026-12-01",
      "description": "ค่าแท็กซี่ไปพบลูกค้า",
      "created_at": "2026-12-03T10:40:02+07:00", "updated_at": "2026-12-03T10:40:02+07:00" }
  ] }

Errors:
400 VALIDATION_ERROR   id ผิด, body ไม่ใช่ JSON หรือ reason เกิน 1000 ตัวอักษร
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 SELF_APPROVAL      ผู้เรียกเป็นเจ้าของใบ
403 FORBIDDEN          ไม่ใช่หัวหน้าของเจ้าของใบ และไม่ใช่ finance
404 NOT_FOUND          ไม่พบใบเบิก
409 INVALID_STATUS     ใบไม่ได้อยู่ในขั้นของผู้เรียก (เช่น finance อนุมัติใบที่ยังรอหัวหน้า, อนุมัติซ้ำ, ใบจบแล้ว)
```

### POST /api/v1/claims/:id/reject

```
POST /api/v1/claims/:id/reject
ปฏิเสธใบเบิก ใบจบที่สถานะ rejected แก้ไข ลบ หรือส่งใหม่ไม่ได้
Role: manager ที่เป็นหัวหน้าของเจ้าของใบ (ใบสถานะ pending_manager)
      finance ทุกคน (ใบสถานะ pending_finance)

Headers:  X-User-ID (required)
Path:
  id       integer  required, > 0
Body:
  reason   string   required, 1–1000 ตัวอักษร (ตัดช่องว่างหน้า-หลังก่อนนับ)

ตัวอย่าง body
{ "reason": "ไม่ใช่ค่าใช้จ่ายของงาน" }

200 OK   (เหตุผลดูได้จาก GET /api/v1/claims/:id/actions)
{ "id": 3, "owner_id": 1, "status": "rejected", "total_amount": 1500.5,
  "submitted_at": "2026-12-03T11:00:15+07:00",
  "created_at": "2026-12-03T10:34:29+07:00", "updated_at": "2026-12-03T13:20:41+07:00",
  "items": [
    { "id": 7, "claim_id": 3, "category_id": 1, "amount": 1500.5, "expense_date": "2026-12-01",
      "description": "ค่าแท็กซี่ไปพบลูกค้า",
      "created_at": "2026-12-03T10:40:02+07:00", "updated_at": "2026-12-03T10:40:02+07:00" }
  ] }

Errors:
400 VALIDATION_ERROR   id ผิด, body ไม่ใช่ JSON, ไม่มี reason, reason เป็นช่องว่างล้วน หรือเกิน 1000 ตัวอักษร
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 SELF_APPROVAL      ผู้เรียกเป็นเจ้าของใบ
403 FORBIDDEN          ไม่ใช่หัวหน้าของเจ้าของใบ และไม่ใช่ finance
404 NOT_FOUND          ไม่พบใบเบิก
409 INVALID_STATUS     ใบไม่ได้อยู่ในขั้นของผู้เรียก หรือใบจบแล้ว
```

### POST /api/v1/claims/:id/return

```
POST /api/v1/claims/:id/return
ส่งใบเบิกกลับให้เจ้าของแก้ไข สถานะเป็น returned เจ้าของแก้ ลบ หรือส่งใหม่ได้
เมื่อส่งใหม่ ใบจะเริ่มที่ขั้นหัวหน้าเสมอ แม้ finance เป็นคนส่งกลับ
Role: manager ที่เป็นหัวหน้าของเจ้าของใบ (ใบสถานะ pending_manager)
      finance ทุกคน (ใบสถานะ pending_finance)

Headers:  X-User-ID (required)
Path:
  id       integer  required, > 0
Body:
  reason   string   required, 1–1000 ตัวอักษร (ตัดช่องว่างหน้า-หลังก่อนนับ)

ตัวอย่าง body
{ "reason": "ขาดใบเสร็จ" }

200 OK   (เหตุผลดูได้จาก GET /api/v1/claims/:id/actions)
{ "id": 3, "owner_id": 1, "status": "returned", "total_amount": 1500.5,
  "submitted_at": "2026-12-03T11:00:15+07:00",
  "created_at": "2026-12-03T10:34:29+07:00", "updated_at": "2026-12-03T13:20:41+07:00",
  "items": [
    { "id": 7, "claim_id": 3, "category_id": 1, "amount": 1500.5, "expense_date": "2026-12-01",
      "description": "ค่าแท็กซี่ไปพบลูกค้า",
      "created_at": "2026-12-03T10:40:02+07:00", "updated_at": "2026-12-03T10:40:02+07:00" }
  ] }

Errors:
400 VALIDATION_ERROR   id ผิด, body ไม่ใช่ JSON, ไม่มี reason, reason เป็นช่องว่างล้วน หรือเกิน 1000 ตัวอักษร
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 SELF_APPROVAL      ผู้เรียกเป็นเจ้าของใบ
403 FORBIDDEN          ไม่ใช่หัวหน้าของเจ้าของใบ และไม่ใช่ finance
404 NOT_FOUND          ไม่พบใบเบิก
409 INVALID_STATUS     ใบไม่ได้อยู่ในขั้นของผู้เรียก หรือใบจบแล้ว
```

### GET /api/v1/claims/:id/actions

```
GET /api/v1/claims/:id/actions
ดูประวัติการดำเนินการของใบเบิกทั้งหมด เรียงจากเก่าไปใหม่ (ไม่แบ่งหน้า)
Role: เจ้าของใบ, manager ที่เป็นหัวหน้าของเจ้าของใบ, finance ทุกคน

Headers:  X-User-ID (required)
Path:
  id   integer  required, > 0

200 OK   (ใบที่ยังไม่เคยส่งจะได้ [])
[ { "id": 10, "claim_id": 3, "actor_id": 1, "action": "submit",
    "from_status": "draft", "to_status": "pending_manager",
    "reason": null, "created_at": "2026-12-03T11:00:15+07:00" },
  { "id": 11, "claim_id": 3, "actor_id": 3, "action": "return",
    "from_status": "pending_manager", "to_status": "returned",
    "reason": "ขาดใบเสร็จ", "created_at": "2026-12-03T13:20:41+07:00" } ]

Errors:
400 VALIDATION_ERROR   id ไม่ใช่ตัวเลขที่มากกว่า 0
401 UNAUTHENTICATED    ไม่มี X-User-ID หรือไม่พบผู้ใช้
403 FORBIDDEN          ไม่ใช่เจ้าของใบ, ไม่ใช่หัวหน้าของเจ้าของใบ และไม่ใช่ finance
404 NOT_FOUND          ไม่พบใบเบิก
```
