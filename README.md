# ระบบเบิกค่าใช้จ่ายพร้อมการอนุมัติ

## 1. ภาพรวม

API สำหรับให้พนักงานสร้างและส่งใบเบิกค่าใช้จ่าย ยอดไม่เกิน 5,000 บาทหัวหน้าอนุมัติคนเดียวจบ ยอดเกิน 5,000 บาทต้องผ่านหัวหน้าแล้วต่อด้วย finance ทุกการส่ง อนุมัติ ปฏิเสธ และส่งกลับ ถูกเก็บเป็นประวัติว่าใครทำอะไรเมื่อไร

ใช้ Go, Fiber v3, GORM และ PostgreSQL

## 2. สิ่งที่ต้องติดตั้งก่อน

| โปรแกรม | เวอร์ชันที่ใช้ทดสอบ | ใช้ทำอะไร |
|---|---|---|
| Docker + Docker Compose | 29.10 / v5.8 | รันระบบ |
| Go | 1.27.4 | รัน test และพัฒนา (ถ้ารันด้วย Docker อย่างเดียวไม่ต้องติดตั้ง) |

## 3. วิธีรัน

```
git clone -b kittichetbig https://gitlab.com/software-development-internship/start-test-inter.git
cd start-test-inter/kittichetbig/B-Go
docker compose up -d --build
```

ทดลองเรียก API (macOS/Linux ใช้ `curl` แทน `curl.exe`)

```
curl.exe -H "X-User-ID: 1" http://localhost:8080/api/v1/me
```

ตัวอย่าง request ครบทุก endpoint อยู่ใน `docs/requests.http`

- หยุดระบบ: `docker compose down`
- ล้างข้อมูลแล้วเริ่มจาก seed ใหม่: `docker compose down -v` แล้ว `docker compose up -d`

### รันแบบพัฒนา (ไม่ใช้ compose)

```
docker run -d --name expense-dev -e POSTGRES_PASSWORD=changeme -e POSTGRES_DB=b-go-interm -p 5434:5432 postgres:17
cp .env.example .env
go run .
```

## 4. วิธีรัน test

```
go test ./...
```

Unit test อยู่ที่ `service/claim_service_test.go` ใช้ fake repository จึงไม่ต้องเปิดฐานข้อมูล

## 5. Environment variables

| ชื่อ | ความหมาย | ค่า default |
|---|---|---|
| `DATABASE_URL` | ที่อยู่ของ PostgreSQL | ไม่มี ต้องกำหนด (compose กำหนดให้แล้ว, ตัวอย่างอยู่ใน `.env.example`) |

server ใช้ port 8080 เสมอ

## 6. โครงสร้างโปรเจกต์

| ที่อยู่ | หน้าที่ |
|---|---|
| `main.go` | เชื่อมฐานข้อมูล, AutoMigrate, ประกอบแต่ละ layer และกำหนด route |
| `seed.go` | ข้อมูลใบเบิกตัวอย่าง |
| `domain/` | model, interface ของ repository และ error กลาง ไม่รู้จัก GORM หรือ Fiber |
| `handler/` | อ่าน request, validate, ตรวจ `X-User-ID` และแปลง error เป็น HTTP response |
| `service/` | กฎธุรกิจ: สิทธิ์ และการเปลี่ยนสถานะ |
| `repository/` | อ่านเขียนฐานข้อมูลด้วย GORM, transaction และ lock |
| `docs/` | ERD, เอกสารฐานข้อมูล, API spec, ตัวอย่าง request และ schema |

## 7. ผู้ใช้สำหรับทดสอบ

| X-User-ID | ชื่อ | role | หัวหน้า |
|---|---|---|---|
| 1 | Somchai | employee | 3 (Manee) |
| 2 | Somying | employee | 4 (Mana) |
| 3 | Manee | manager | - |
| 4 | Mana | manager | - |
| 5 | Fah | finance | - |
| 6 | Fon | finance | - |
| 7 | Fontify | finance | - |

## 8. Assumption

| เรื่อง | ที่ตัดสินใจ | เหตุผล |
|---|---|---|
| ใครสร้างใบเบิกได้ | เฉพาะ employee | โจทย์บอกว่าพนักงานเป็นคนสร้าง และ manager/finance ไม่มีหัวหน้าอนุมัติขั้นแรก |
| ใบที่ถูกส่งกลับแล้วส่งใหม่ | เริ่มที่หัวหน้าใหม่เสมอ แม้ finance เป็นคนส่งกลับ | ยอดหรือรายการอาจเปลี่ยน หัวหน้าควรเห็นก่อน |
| finance คนไหนอนุมัติได้ | คนใดก็ได้ | โจทย์ไม่ได้ผูก finance กับพนักงาน |
| หัวหน้าเปลี่ยนระหว่างรออนุมัติ | หัวหน้าปัจจุบันเป็นคนอนุมัติ | คนเก่าอาจไม่ได้ดูแลแล้ว |
| หัวหน้าและ finance เห็นใบ draft | เห็น | โจทย์บอกว่าเห็นของลูกทีมและเห็นทั้งหมด ไม่ได้ยกเว้น draft |
| ลบใบเบิก | ลบจริง รวมรายการและประวัติ | ลบได้เฉพาะ draft/returned ซึ่งยังไม่อนุมัติเงิน |

## 9. ข้อจำกัดที่รู้อยู่

- ไม่มี login ใครส่ง `X-User-ID` ของคนอื่นก็ใช้สิทธิ์คนนั้นได้ (ตามที่โจทย์กำหนด)
- ไม่มี API จัดการผู้ใช้และหมวดค่าใช้จ่าย ข้อมูลมาจาก seed
- ไม่ได้ห้าม `expense_date` เป็นวันในอนาคต
- ฐานข้อมูลไม่ได้บังคับว่า `manager_id` ต้องชี้ไปคนที่เป็น manager
- ลบใบที่เคยถูกส่งกลับแล้ว ประวัติของใบนั้นหายด้วย
- Unit test ครอบคลุมเฉพาะกฎการอนุมัติ สิทธิ์ดูใบ และการแทนที่รายการใน service ส่วน handler และ repository ทดสอบด้วยการยิง request จริง

## 10. การใช้ AI

**เครื่องมือ:** Claude (Claude Code), Antigravity (Gemini) — ใช้ถาม-ตอบอธิบายโค้ดและตรวจเช็กความครบถ้วนเทียบกับโจทย์

**ใช้กับส่วนไหน**

| ส่วน | AI ช่วยอย่างไร |
|---|---|
| ออกแบบฐานข้อมูล | ช่วยออกแบบ ERD และอธิบาย constraint กับ index |
| โค้ด | สอนทีละบทพร้อมโค้ดตัวอย่าง ผมพิมพ์ตาม ทดสอบ และให้ AI ตรวจ |
| Unit test | ให้ fake repository และกรณีทดสอบส่วนใหญ่ |
| เอกสาร | เขียน api-spec หลายส่วน และ database.md ข้อ 4–5, ร่าง README |
| Docker | ให้ Dockerfile และ docker-compose.yml |

**ส่วนที่เขียนเอง:** กรณีทดสอบ `TestGetPermission` 4 กรณี, กรณี finance ส่งกลับ และ request 8 อันท้ายใน `requests.http`

**ตัวอย่างที่ไม่ใช้หรือแก้สิ่งที่ AI เสนอ**

1. **ข้อความ commit** AI เสนอ `update B-Go` ผมเทียบกับกฎของโจทย์แล้วไม่ใช้ เพราะไม่บอกว่าทำอะไร จึงเปลี่ยนเป็นข้อความที่ระบุงาน
2. **GORM นอก repository** โค้ด seed ที่ AI ให้ตอนแรกเปิด transaction ของ GORM ใน `seed.go` ซึ่งผิดข้อกำหนด จึงย้ายไป `repository/seed.go` (commit `3519c65`) พบตอนให้ AI ตรวจโค้ดซ้ำ
3. **ยอดรวมเกินเพดาน** โค้ดแรกของ AI ตรวจแค่ยอดต่อรายการ พอรวมหลายรายการเกิน `numeric(12,2)` จะตอบ 500 จึงเพิ่มการตรวจให้ตอบ 409 `TOTAL_TOO_LARGE` (commit `90032d5`) พบตอนทดสอบกรณีขอบกับ AI