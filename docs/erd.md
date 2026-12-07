# ERD — ระบบเบิกค่าใช้จ่ายพร้อมการอนุมัติ

> ไฟล์นี้เป็นแบบออกแบบ (design) ก่อนเขียนโค้ด
> หลังรัน `AutoMigrate()` แล้ว ต้องเทียบกับตารางจริงใน database และแก้ให้ตรง
> (`bigserial` ใน database จริงจะแสดงเป็น `bigint` + sequence · `expense_date` ต้องใส่ tag `type:date` ไม่อย่างนั้น GORM สร้างเป็น `timestamptz`)
> โจทย์ต้องการ **`docs/erd.png`** ด้วย — export รูปจาก Mermaid หรือ DBML ด้านล่าง

## 1. แผนภาพ

```mermaid
erDiagram
    users ||--o{ expense_claims : "owns"
    expense_claims ||--o{ expense_items : "contains"
    expense_claims ||--o{ expense_actions : "logs"
    categories ||--o{ expense_items : "categorizes"
    users ||--o{ expense_actions : "performs"
    users |o--o{ users : "manages"

    users {
        bigserial id PK
        varchar(100) name "NOT NULL"
        varchar(255) email UK "NOT NULL"
        varchar(20) role "NOT NULL, CHECK employee | manager | finance"
        bigint manager_id FK "NULL only for top-level, ON DELETE RESTRICT, CHECK manager_id <> id, CHECK employee must have manager"
        timestamptz created_at
        timestamptz updated_at
    }

    categories {
        bigserial id PK
        varchar(100) name UK "NOT NULL"
    }

    expense_claims {
        bigserial id PK
        bigint owner_id FK "NOT NULL, ON DELETE RESTRICT"
        varchar(20) status "NOT NULL, DEFAULT draft, CHECK 6 values"
        numeric total_amount "numeric(12,2) NOT NULL DEFAULT 0, CHECK >= 0"
        timestamptz submitted_at "NULL"
        timestamptz created_at
        timestamptz updated_at
    }

    expense_items {
        bigserial id PK
        bigint claim_id FK "NOT NULL, ON DELETE CASCADE"
        bigint category_id FK "NOT NULL, ON DELETE RESTRICT"
        numeric amount "numeric(12,2) NOT NULL, CHECK > 0"
        date expense_date "NOT NULL"
        varchar(500) description "NOT NULL"
        timestamptz created_at
        timestamptz updated_at
    }

    expense_actions {
        bigserial id PK
        bigint claim_id FK "NOT NULL, ON DELETE CASCADE"
        bigint actor_id FK "NOT NULL, ON DELETE RESTRICT"
        varchar(20) action "NOT NULL, CHECK submit | approve | reject | return"
        varchar(20) from_status "NOT NULL, CHECK same 6 values as status"
        varchar(20) to_status "NOT NULL, CHECK same 6 values as status"
        text reason "NULL, required when reject or return"
        timestamptz created_at "NOT NULL"
    }
```

| เส้น | อ่านว่า | FK |
|---|---|---|
| users → expense_claims | user 1 คน เป็นเจ้าของใบเบิกได้หลายใบ | `expense_claims.owner_id` |
| expense_claims → expense_items | ใบเบิก 1 ใบ มีหลายรายการ | `expense_items.claim_id` |
| expense_claims → expense_actions | ใบเบิก 1 ใบ มีประวัติหลายครั้ง | `expense_actions.claim_id` |
| categories → expense_items | หมวด 1 หมวด ใช้กับหลายรายการ | `expense_items.category_id` |
| users → expense_actions | user 1 คน ดำเนินการได้หลายครั้ง | `expense_actions.actor_id` |
| users → users | หัวหน้า 1 คน มีลูกทีมหลายคน (เส้นวนกลับเข้าตัวเอง) | `users.manager_id` |

สัญลักษณ์ปลายเส้น: `||` = 1 (บังคับ) · `|o` = 0 หรือ 1 · `o{` = 0 ถึงหลาย

## 2. รายละเอียดแต่ละตาราง

### 2.1 `users` — ผู้ใช้ (seed ตอนเริ่มระบบ)

| คอลัมน์ | type | key | null | กฎ |
|---|---|---|---|---|
| id | bigserial | **PK** | no | |
| name | varchar(100) | | no | |
| email | varchar(255) | **UQ** | no | ห้ามซ้ำ |
| role | varchar(20) | | no | CHECK `role IN ('employee','manager','finance')` |
| manager_id | bigint | **FK** → users.id | yes | ON DELETE RESTRICT (ห้ามลบคนที่ยังมีลูกทีม) · CHECK `manager_id <> id` (เป็นหัวหน้าตัวเองไม่ได้) · CHECK `role <> 'employee' OR manager_id IS NOT NULL` (employee ต้องมีหัวหน้า) |
| created_at | timestamptz | | no | |
| updated_at | timestamptz | | no | |

Index: `idx_users_email` (unique), `manager_id` (ใช้หาลูกทีมของ manager)

### 2.2 `categories` — หมวดค่าใช้จ่าย (seed ตอนเริ่มระบบ)

| คอลัมน์ | type | key | null | กฎ |
|---|---|---|---|---|
| id | bigserial | **PK** | no | |
| name | varchar(100) | **UQ** | no | ห้ามซ้ำ เช่น ค่าเดินทาง, ค่าอาหาร, ค่าที่พัก |

### 2.3 `expense_claims` — ใบเบิก (draft อยู่ตารางนี้ แยกด้วย `status`)

| คอลัมน์ | type | key | null | กฎ |
|---|---|---|---|---|
| id | bigserial | **PK** | no | |
| owner_id | bigint | **FK** → users.id | no | ON DELETE RESTRICT |
| status | varchar(20) | | no | DEFAULT `'draft'` · CHECK ค่าใน 2.6 |
| total_amount | numeric(12,2) | | no | DEFAULT 0 · CHECK `>= 0` · **ระบบคำนวณจาก SUM(items.amount)** ไม่รับจาก client |
| submitted_at | timestamptz | | yes | เวลาส่งล่าสุด |
| created_at | timestamptz | | no | |
| updated_at | timestamptz | | no | |

Index: `(owner_id, status)` (employee กรองใบตัวเองตามสถานะ), `status` (finance กรองทั้งหมดตามสถานะ)

### 2.4 `expense_items` — รายการในใบเบิก

| คอลัมน์ | type | key | null | กฎ |
|---|---|---|---|---|
| id | bigserial | **PK** | no | |
| claim_id | bigint | **FK** → expense_claims.id | no | ON DELETE CASCADE (ลบใบ → รายการหายตาม) |
| category_id | bigint | **FK** → categories.id | no | ON DELETE RESTRICT |
| amount | numeric(12,2) | | no | CHECK `amount > 0` |
| expense_date | date | | no | |
| description | varchar(500) | | no | |
| created_at | timestamptz | | no | |
| updated_at | timestamptz | | no | |

Index: `claim_id`, `category_id`

### 2.5 `expense_actions` — ประวัติการดำเนินการ (ใครทำอะไร เมื่อไร)

| คอลัมน์ | type | key | null | กฎ |
|---|---|---|---|---|
| id | bigserial | **PK** | no | |
| claim_id | bigint | **FK** → expense_claims.id | no | ON DELETE CASCADE |
| actor_id | bigint | **FK** → users.id | no | ON DELETE RESTRICT |
| action | varchar(20) | | no | CHECK `action IN ('submit','approve','reject','return')` |
| from_status | varchar(20) | | no | สถานะก่อนทำ · CHECK ค่าเดียวกับ 2.6 |
| to_status | varchar(20) | | no | สถานะหลังทำ · CHECK ค่าเดียวกับ 2.6 |
| reason | text | | yes | CHECK `action NOT IN ('reject','return') OR (reason IS NOT NULL AND btrim(reason) <> '')` |
| created_at | timestamptz | | no | เวลาที่ทำ |

Index: `(claim_id, created_at)` (ดูประวัติของใบเรียงตามเวลา), `actor_id`

ตารางนี้ **เพิ่มได้อย่างเดียว ไม่มีการแก้หรือลบ** (append-only)

### 2.6 ค่าของ `status` และการเปลี่ยนสถานะ

| status | ความหมาย |
|---|---|
| `draft` | ร่าง ยังไม่ส่ง |
| `pending_manager` | รอหัวหน้า |
| `pending_finance` | รอ finance (เฉพาะยอด > 5,000) |
| `approved` | อนุมัติแล้ว (จบ) |
| `rejected` | ถูกปฏิเสธ (จบ) |
| `returned` | ส่งกลับให้แก้ |

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> pending_manager : submit (owner)
    returned --> pending_manager : submit (owner)
    pending_manager --> approved : approve (manager, total <= 5000)
    pending_manager --> pending_finance : approve (manager, total > 5000)
    pending_finance --> approved : approve (finance)
    pending_manager --> rejected : reject + reason
    pending_finance --> rejected : reject + reason
    pending_manager --> returned : return + reason
    pending_finance --> returned : return + reason
    approved --> [*]
    rejected --> [*]
```

แก้ไข/ลบใบ และรายการในใบ ได้เฉพาะ `draft` และ `returned`

## 3. ความสัมพันธ์และ cardinality

> อ่านตาราง: แถวฝั่ง **N** เก็บ FK **ชี้ไปหา** แถวฝั่ง **1**
> เช่น ลูกทีมเก็บ `manager_id` ชี้ไปหาหัวหน้า · รายการเก็บ `claim_id` ชี้ไปหาใบเบิก

| # | ฝั่ง 1 (ถูกชี้) | ฝั่ง N (มี FK ชี้ไป) | FK | cardinality | หมายเหตุ |
|---|---|---|---|---|---|
| 1 | users (หัวหน้า) | users (ลูกทีม) | users.manager_id | **1 : N** (0..1 ต่อ 0..N) | ชี้หาตัวเอง · employee ต้องมีหัวหน้า (CHECK) · manager/finance ระดับบนสุดไม่มีได้ |
| 2 | users | expense_claims | expense_claims.owner_id | **1 : N** (1 ต่อ 0..N) | เจ้าของใบเบิก |
| 3 | expense_claims | expense_items | expense_items.claim_id | **1 : N** (1 ต่อ 0..N) | ตอนส่งต้องมีอย่างน้อย 1 รายการ (ตรวจใน service) |
| 4 | categories | expense_items | expense_items.category_id | **1 : N** (1 ต่อ 0..N) | |
| 5 | expense_claims | expense_actions | expense_actions.claim_id | **1 : N** (1 ต่อ 0..N) | |
| 6 | users | expense_actions | expense_actions.actor_id | **1 : N** (1 ต่อ 0..N) | |

**N : M** — ข้อ 5 + ข้อ 6 รวมกัน = `users` ↔ `expense_claims` แบบ N:M
โดยมี `expense_actions` เป็นตารางกลางที่เก็บข้อมูลเพิ่ม (action, reason, เวลา)

ไม่มีความสัมพันธ์ 1:1 ในระบบนี้

## 4. กฎที่อยู่ใน service (database บังคับไม่ได้)

| กฎ | ตรวจที่ |
|---|---|
| ห้ามอนุมัติใบของตัวเอง | `actor.id <> claim.owner_id` |
| หัวหน้าอนุมัติได้เฉพาะใบของลูกทีมตัวเอง | `owner.manager_id = actor.id` |
| ขั้น finance ต้องเป็น role finance | `actor.role = 'finance'` |
| ยอด > 5,000 ต้องผ่าน finance | เลือก to_status ตอน manager approve |
| เปลี่ยนสถานะได้เฉพาะตามแผนภาพ 2.6 | ล็อกใบด้วย `SELECT ... FOR UPDATE` แล้วตรวจสถานะ (database.md ข้อ 4.3) |
| ส่งได้เมื่อมีรายการ ≥ 1 | นับ items ก่อน submit |
| เฉพาะ employee สร้างใบได้ (เจ้าของใบจึงมีหัวหน้าเสมอ เพราะ CHECK บังคับว่า employee ต้องมี `manager_id`) | `actor.role = 'employee'` ตอนสร้างใบ |
| `manager_id` ต้องชี้ไปคนที่ role = manager | ไม่มีโค้ดตรวจ (CHECK ข้ามแถวไม่ได้) อาศัยข้อมูล seed ที่ถูกต้อง เพราะระบบไม่มี API สร้าง user |
| total_amount = SUM(items.amount) | คำนวณใหม่ใน transaction เดียวกับการแก้ items |
| เปลี่ยนสถานะ + เพิ่มประวัติ | ทำใน transaction เดียวกัน |
| employee เห็นของตัวเอง · manager เห็นของลูกทีม · finance เห็นทั้งหมด | เงื่อนไข WHERE ใน query รายการ |

## 5. DBML (สำหรับ dbdiagram.io → Export PNG เป็น `docs/erd.png`)

```dbml
Table users {
  id bigserial [pk]
  name varchar(100) [not null]
  email varchar(255) [not null, unique]
  role varchar(20) [not null, note: 'CHECK employee | manager | finance']
  manager_id bigint [null, note: 'CHECK manager_id <> id; CHECK employee must have manager']
  created_at timestamptz [not null]
  updated_at timestamptz [not null]

  indexes {
    manager_id
  }
}

Table categories {
  id bigserial [pk]
  name varchar(100) [not null, unique]
}

Table expense_claims {
  id bigserial [pk]
  owner_id bigint [not null]
  status varchar(20) [not null, default: 'draft', note: 'CHECK draft | pending_manager | pending_finance | approved | rejected | returned']
  total_amount "numeric(12,2)" [not null, default: 0, note: 'CHECK >= 0, computed from items']
  submitted_at timestamptz [null]
  created_at timestamptz [not null]
  updated_at timestamptz [not null]

  indexes {
    (owner_id, status)
    status
  }
}

Table expense_items {
  id bigserial [pk]
  claim_id bigint [not null]
  category_id bigint [not null]
  amount "numeric(12,2)" [not null, note: 'CHECK > 0']
  expense_date date [not null]
  description varchar(500) [not null]
  created_at timestamptz [not null]
  updated_at timestamptz [not null]

  indexes {
    claim_id
    category_id
  }
}

Table expense_actions {
  id bigserial [pk]
  claim_id bigint [not null]
  actor_id bigint [not null]
  action varchar(20) [not null, note: 'CHECK submit | approve | reject | return']
  from_status varchar(20) [not null, note: 'CHECK same values as expense_claims.status']
  to_status varchar(20) [not null, note: 'CHECK same values as expense_claims.status']
  reason text [null, note: 'required when action is reject or return']
  created_at timestamptz [not null]

  indexes {
    (claim_id, created_at)
    actor_id
  }
}

Ref: users.manager_id > users.id [delete: restrict]
Ref: expense_claims.owner_id > users.id [delete: restrict]
Ref: expense_items.claim_id > expense_claims.id [delete: cascade]
Ref: expense_items.category_id > categories.id [delete: restrict]
Ref: expense_actions.claim_id > expense_claims.id [delete: cascade]
Ref: expense_actions.actor_id > users.id [delete: restrict]
```

## 6. เรื่องที่ตัดสินใจไว้ (เปลี่ยนได้)

- **หมวดเป็นตาราง** `categories` แทนการเขียนค่าตายตัว → เพิ่มหมวดได้โดยไม่แก้โค้ด
- **เก็บ `total_amount` ไว้ในใบ** แทนการ SUM ทุกครั้ง → กรอง/เรียงตามยอดได้ แต่ต้องอัปเดตทุกครั้งที่แก้รายการ
- **หัวหน้าที่อนุมัติ** ดูจาก `owner.manager_id` ณ ตอนอนุมัติ (ถ้าหัวหน้าเปลี่ยนระหว่างรอ คนใหม่เป็นคนอนุมัติ)
- **ลบใบ = ลบจริง** (CASCADE ลบ items และประวัติ) ทำได้เฉพาะ draft/returned
  ถ้าอยากเก็บประวัติของใบ returned ที่ถูกลบ ให้เปลี่ยนเป็น soft delete (`deleted_at`)
- **ประวัติเก็บแค่ 4 action** (submit/approve/reject/return) ถ้าอยากเก็บการสร้าง/แก้ไขด้วย ให้เพิ่ม `create`, `update` ใน CHECK
- **เฉพาะ employee สร้างใบเบิกได้** เพราะโจทย์กำหนดว่าพนักงานเป็นคนสร้างใบ และ manager/finance ใน seed ไม่มีหัวหน้าที่จะอนุมัติขั้นแรกให้
