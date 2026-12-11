# Frontend ระบบเบิกค่าใช้จ่ายพร้อมการอนุมัติ

## 1. ภาพรวม

หน้าเว็บของระบบเบิกค่าใช้จ่ายพร้อมการอนุมัติ (ระบบ B) ต่อกับ backend Go ในโฟลเดอร์แม่ พนักงานสร้างใบเบิกหลายรายการแล้วบันทึกเป็นร่างหรือส่งอนุมัติได้ ส่วนหัวหน้าและฝ่ายการเงินสามารถอนุมัติ ส่งกลับให้แก้ไข หรือปฏิเสธตามลำดับขั้น ยอดรวมไม่เกิน 5,000 บาทจบที่หัวหน้า และเกิน 5,000 บาทต้องผ่านฝ่ายการเงินต่อ โดยระบบไม่มี login แต่ใช้ตัวเลือกผู้ใช้ที่มุมขวาบนแทน

## 2. สิ่งที่ต้องติดตั้งก่อน

| โปรแกรม | เวอร์ชันที่ใช้ทดสอบ |
|---|---|
| Node.js | 24.19 |
| npm | 11.17 |
| Docker + Docker Compose | ตาม README ของ backend (ใช้รัน backend และ PostgreSQL) |

## 3. วิธีรัน

1. รัน backend (ในโฟลเดอร์ `B-Go`)

   ```bash
   docker compose up -d --build
   ```

2. ติดตั้ง dependency และรัน frontend

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

3. เปิด `http://localhost:5173` แล้วเลือกผู้ใช้ที่มุมขวาบน

ถ้า backend ไม่ได้อยู่ที่ `http://localhost:8080` ให้คัดลอก `.env.example` เป็น `.env` แล้วแก้ค่า `API_PROXY_TARGET`

## 4. วิธีรัน test

```bash
cd frontend
npm test
```

test ใช้ `fetch` จำลอง (stub) จึงรันได้ทันทีโดยไม่ต้องเปิด backend

คำสั่งตรวจเพิ่มเติม:

- ตรวจ TypeScript และ build: `npm run build`
- ตรวจ lint: `npm run lint`

## 5. Environment variables

กำหนดตัวอย่างไว้ในไฟล์ `.env.example`

| ชื่อ | ความหมาย | ค่า default |
|---|---|---|
| `API_PROXY_TARGET` | ที่อยู่ backend ที่ Vite proxy ส่ง `/api` ไปให้ ใช้ใน `vite.config.ts` เท่านั้น ไม่ถูกส่งไปที่ browser (จึงไม่มี prefix `VITE_`) | `http://localhost:8080` |

## 6. โครงสร้างโปรเจกต์

| โฟลเดอร์ใน `src/` | หน้าที่ |
|---|---|
| `api/` | ชั้นเรียก API จุดเดียวในแอป: type ตาม `api-spec.md`, `apiFetch` (แนบ `X-User-ID` และจัดการ HTTP/network error), ฟังก์ชันต่อ endpoint, hook ของ TanStack Query (`queries.ts`) และตารางแปล error code เป็นข้อความภาษาไทย (`errors.ts`) |
| `context/` | จัดการ state ระดับแอปด้วย React Context: `CurrentUserProvider` (ผู้ใช้ที่เลือกอยู่ + `localStorage`), `ThemeProvider` (โหมดสว่าง/มืด + `localStorage`), และ `ToastProvider` (แจ้งผลการทำงานชั่วคราวแบบ accessible toast) |
| `components/` | คอมโพเนนต์ที่ใช้ร่วมกันหลายหน้า: `Layout` (ส่วนหัว, skip-to-content, สลับธีม, pending badge), `UserPicker` (พร้อม role badge), `BackButton`, `QueryState` (Skeleton Shimmer, error, Actionable Empty State), `ClaimList` (Mini Summary Cards), `ClaimTable` (Desktop table / Mobile card-table 375px), `Pagination`, `ApprovalSteps` (Connected Progress Stepper), `ClaimForm` (5,000 THB Threshold Meter + sticky mobile bar), `ClaimActions`, `ConfirmDialog` |
| `pages/` | 1 ไฟล์ต่อ 1 route ตาม `docs/screens.md`: `ClaimsPage`, `ApprovalsPage`, `NewClaimPage`, `ClaimDetailPage`, `EditClaimPage`, `NotFoundPage` |
| `lib/` | logic ล้วนที่ไม่ผูกกับ React: คำนวณเงินเป็นสตางค์ (`money.ts`), zod schema และแปลงแถวฟอร์ม (`claimForm.ts`), กฎขั้นอนุมัติและสิทธิ์ปุ่ม (`approval.ts`), ชื่อสถานะ/action ไทย (`labels.ts`), แปลงค่า URL query (`listParams.ts`) และจัดรูปแบบวันเวลาไทย/UTC (`datetime.ts`) |
| `test/` | ตั้งค่า Vitest + jsdom (`setup.ts` รวมตัวจำลอง `<dialog>`) และ helper `renderWithProviders` (`render.tsx`) |

## 7. การจัดการ CORS

เลือกใช้ **Vite dev/preview proxy** (`vite.config.ts`) โดยให้ browser เรียก `/api/...` ที่ origin เดียวกับหน้าเว็บ แล้ว Vite ส่งต่อไปยัง `API_PROXY_TARGET` ที่ฝั่ง backend ทำให้ browser ไม่เห็นเป็นการเรียกข้าม origin จึงไม่ติด CORS

**เหตุผลที่เลือกวิธีนี้:**

- ไม่ต้องเปิด CORS ที่ backend สำหรับ dev origin และไม่ต้องแก้โค้ด backend เพิ่ม
- ที่อยู่ backend รวมอยู่ใน config เดียว (`API_PROXY_TARGET`) เปลี่ยนพอร์ตหรือเครื่องได้ง่ายโดยไม่แก้โค้ด frontend

**ข้อจำกัด:** proxy ทำงานเฉพาะตอนรัน `npm run dev` และ `npm run preview` หาก deploy production จริงต้องตั้งค่า reverse proxy (เช่น Nginx) ให้ส่ง `/api` ไปยัง backend หรือเปิด CORS ที่ backend สำหรับ origin ที่อนุญาต

## 8. การเปลี่ยนแปลง API

ระหว่างพัฒนา frontend ได้ปรับปรุง backend พร้อมอัปเดต `docs/api-spec.md`, `docs/requests.http` และ README ของ backend ให้ตรงกันแล้วดังนี้

| การเปลี่ยนแปลง | เหตุผล |
|---|---|
| เพิ่ม `GET /api/v1/users` (ไม่ต้องส่ง `X-User-ID`) | ตัวเลือกผู้ใช้ต้องโหลดรายชื่อผู้ใช้ตั้งแต่ยังไม่เลือกใคร และใช้แสดงชื่อเจ้าของใบกับชื่อผู้ดำเนินการในประวัติ |
| เพิ่ม `field` (optional) ใน error response body เช่น `items.1.amount`, `items.0.category_id` | โจทย์ให้แสดง error จาก backend ตรงช่องที่ผิด ของเดิมส่งแค่ข้อความรวมไม่ระบุช่อง โดยยังรักษาโครงสร้าง response เดิมไว้ |
| เพิ่ม `PUT /api/v1/claims/:id/items` แทนที่รายการทั้งหมดใน transaction เดียว | ฟอร์มเพิ่ม/แก้/ลบได้หลายแถวพร้อมกัน หากยิง POST/PUT/DELETE ทีละรายการแล้วพังกลางทางข้อมูลจะค้างครึ่ง ๆ และ frontend ต้องคำนวณ diff เอง |

## 9. วิธีจัดการ CSS และ library ที่เพิ่มเอง

### การจัดการ CSS

เลือกใช้ **Tailwind CSS v4** (`tailwindcss` + `@tailwindcss/vite`) ผูกใน `vite.config.ts` และตั้งค่า token ใน `src/index.css` (`@import "tailwindcss";`, `@custom-variant dark (&:where(.dark, .dark *));`, `@theme`) โดยไม่ลง UI component library สำเร็จรูป (เช่น MUI, Ant Design หรือ Chakra UI)

- **เหตุผลที่เลือก Tailwind CSS v4:**
  - คุมความสม่ำเสมอของสี ระยะห่าง ตัวอักษร Light/Dark Mode และ responsive 375px+ ได้จาก utility class ที่อ่านเห็นตรงคอมโพเนนต์ ไม่ต้องสลับไฟล์และไม่เสี่ยงชื่อ class ชนกันเมื่อแอปขยาย
  - ใช้ Vite plugin (`@tailwindcss/vite`) โดยตรง ไม่ต้องมีไฟล์ config แยกซับซ้อน และ build ตัดเฉพาะ class ที่ใช้งานจริงให้ขนาดไฟล์เล็ก
  - คงการควบคุม HTML semantic และ ARIA (`<dialog>`, `<ol>`, `<table>`, `aria-describedby`, `aria-pressed`) ด้วยตัวเองทั้งหมด ไม่โดน UI library ปิดบัง
- **แนวทางออกแบบ (Design System):** ออกแบบในโทนสมุดบัญชีองค์กรภาษาไทย รองรับทั้ง **Light Mode** (`#FFFFFF` / `#F8FAFC` / `#0F172A`, สีหลัก Cobalt-Navy `#0F4C81`) และ **Dark Mode** (`#0B1120` / `#111827` / `#F8FAFC`, สีเด่น `#60A5FA`) โดยคุม contrast ≥ 4.5:1, แยกสี badge ชัดเจนครบ 6 สถานะ, ใช้ฟอนต์ `IBM Plex Sans Thai` จาก Google Fonts (fallback เป็น `system-ui, 'Segoe UI', Tahoma, sans-serif`) และ `tabular-nums` ให้เลขเงินบาทและเวลาจัดแนวตรงกัน
- **Responsive และ Accessibility (375px+):** มี skip-to-content link, ตารางใช้ `<table>` ตัวเดียวแปลงเป็นการ์ดบนจอมือถือ (`block sm:table` + `data-label`) ทำให้ไม่มี horizontal scroll ที่ 375px และไม่ซ้ำ DOM, ปุ่ม/ช่องกรอกสูงอย่างน้อย `2.5rem`, แถบปุ่มฟอร์มแบบ sticky บนมือถือ, `:focus-visible` ring ชัดเจน และรองรับ `prefers-reduced-motion: reduce`

### Library ที่เพิ่มนอกเหนือจากโจทย์

| library | ประเภท | ใช้ทำอะไร | ทำไมไม่เขียนเอง |
|---|---|---|---|
| `tailwindcss` + `@tailwindcss/vite` | CSS (โจทย์เปิดให้เลือกเอง) | Utility-first CSS v4, Light/Dark Mode (`dark:`), Responsive layout และ design tokens | ช่วยคุม design system, responsive และ dark mode ได้สม่ำเสมอและบำรุงรักษาง่ายกว่าเขียน CSS มือทั้งหมด |
| `lucide-react` | Runtime (`dependencies`) | ไอคอน SVG มาตรฐาน (เช่น สถานะ, ปุ่ม action, ธีมสว่าง/มืด, timeline, toast) พร้อม tree-shaking | เขียน path `<svg>` เองทุกไอคอนเสียเวลาและดูแลยาก `lucide-react` เบา คมชัด และกำหนด `aria-hidden="true"` ประกอบข้อความได้สม่ำเสมอ |
| `jsdom` | Test (`devDependencies`) | จำลอง DOM environment ให้ Vitest สำหรับ render React component | เป็น DOM มาตรฐานทั้งระบบ ซับซ้อนเกินกว่าจะเขียนเอง |
| `@testing-library/user-event` | Test (`devDependencies`) | จำลองการพิมพ์และคลิกเหมือนผู้ใช้จริง (focus, keydown, input, blur ตามลำดับ) | `fireEvent` ยิงแค่ event เดียว ไม่สะท้อนพฤติกรรมผู้ใช้จริง |
| `@testing-library/jest-dom` | Test (`devDependencies`) | เพิ่ม matcher เช่น `toBeInTheDocument`, `toHaveAccessibleDescription` | เขียนตรวจ attribute เองได้แต่ยาวและซ้ำในทุกไฟล์ test |

### สิ่งที่เลือกไม่ลง library เพิ่ม

| แทนที่จะใช้ | ใช้อันนี้แทน |
|---|---|
| UI Component library (เช่น MUI / Ant Design) | Semantic HTML + ARIA + Tailwind CSS v4 |
| Form library (เช่น React Hook Form) | `useState` + `zod` |
| Money / Decimal library | คำนวณเป็นสตางค์ (จำนวนเต็ม) + `Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' })` |
| Modal library | `<dialog>` มาตรฐานของ HTML + `showModal()` |
| Date library (เช่น dayjs / date-fns) | `Intl.DateTimeFormat('th-TH', ...)` แยก `Asia/Bangkok` และ `UTC` |

## 10. สิ่งที่ยังไม่เสร็จหรือข้อจำกัดที่รู้อยู่

- หน้าต่างยืนยันใช้ `<dialog>` ซึ่ง `jsdom` ยังไม่รองรับ `showModal()` / `close()` ในตัว test จึงจำลองเฉพาะการเปลี่ยนค่า `open` ส่วนการทับหน้าจอ (backdrop), การคลิกนอกกรอบเพื่อปิด และการกัก focus ตรวจสอบด้วยการทดสอบจริงในเบราว์เซอร์
- Vite proxy ทำงานเฉพาะ `npm run dev` และ `npm run preview` (รายละเอียดในหัวข้อ 7)
- รายชื่อผู้ใช้ (`/users`) และหมวดค่าใช้จ่าย (`/categories`) ตั้ง `staleTime: Infinity` เพราะไม่เปลี่ยนแปลงระหว่างใช้งาน หากมีการแก้ seed ในฐานข้อมูลต้อง refresh หน้าเว็บ
- การสร้างใบเบิกใหม่ (`useSaveClaim` ใน `src/api/queries.ts`) เรียก API ต่อเนื่อง 2–3 ขั้น (สร้างใบ → แทนที่รายการ → ส่ง) หากสร้างใบสำเร็จแต่ขั้นตอนแทนที่รายการล้มเหลวแล้วผู้ใช้ออกจากหน้าโดยไม่กดบันทึกซ้ำ อาจมีใบร่างว่างค้างอยู่ 1 ใบ (หากกดบันทึกซ้ำจะใช้ `savedId` เดิมไม่สร้างใบซ้ำ)
- ฟอนต์ `IBM Plex Sans Thai` โหลดจาก Google Fonts หากเปิดใช้งานแบบไม่มีอินเทอร์เน็ตจะ fallback ไปใช้ฟอนต์ของระบบ (`system-ui`, `Segoe UI`, `Tahoma`) โดยอัตโนมัติ

## 11. การใช้ AI

**เครื่องมือที่ใช้:** Claude Code และ Antigravity (Gemini)

**ใช้ AI ช่วยส่วนไหน**

- Claude Code สอนทำทีละบท อธิบายว่าแต่ละไฟล์ทำอะไร และตรวจโค้ดที่ผมพิมพ์
- ส่วน setup โปรเจกต์ ชั้นเรียก API ตัวเลือกผู้ใช้ layout และหน้ารายการ ผมพิมพ์เองตามบทเรียน แล้วส่งให้ Claude ตรวจ
- หน้ารายละเอียด ฟอร์ม ปุ่มอนุมัติ และ test ผมพิมพ์ตามบทเรียนที่ Claude เขียนไว้
- Antigravity ช่วยแต่ง UI ด้วย Tailwind CSS ทำธีมมืด และทำตารางเป็นการ์ดบนมือถือ

**ส่วนที่ทำเอง**

- แก้ error ที่เจอระหว่างพิมพ์ เช่น `toatal` สะกดผิด, ใส่ `claims: {}` แทน `Claim[]`, ลิงก์ `/claims${id}` ขาด `/`, `return {` แทน `return (` และ label "สถาระ" ที่ทำให้ test ไม่ผ่าน
- ลบ import ที่ VS Code เติมมาเองแต่ไม่ได้ใช้ เช่น `tr` จาก `zod/locales`
- เปิดเว็บลองเองทั้งบนจอคอมและจอมือถือ แล้วบอกจุดที่ใช้ไม่สะดวก
- รัน `npm test`, `npm run lint`, `npm run build` และ commit กับ push เอง

**ตัวอย่างที่ AI พลาด หรือเสนอมาแล้วต้องแก้**

1. **ลืม `ItemInput`** บทเรียนของ Claude ไม่ได้ให้พิมพ์ `export interface ItemInput` ผมรัน `tsc` แล้วเจอ error ว่าหา `ItemInput` ไม่เจอ เลยทักกลับไปให้เพิ่ม และขอให้ใส่รายการ "ไฟล์นี้ต้องมี" ใต้โค้ดทุกไฟล์หลังจากนั้น จะได้เช็กเองได้ว่าพิมพ์ครบ

2. **ปุ่ม "ลองใหม่" ตอนได้ 403** ตอนแรก `QueryState` แสดงปุ่มลองใหม่กับทุก error ผมเปิด `/claims/3` ด้วย Somchai กดลองใหม่กี่ครั้งก็ได้ 403 เหมือนเดิม เพราะไม่มีสิทธิ์ดูใบนี้ เลยเปลี่ยนให้ error 4xx แสดงลิงก์กลับหน้ารายการแทน ส่วนปุ่มลองใหม่เหลือไว้ให้ error ที่ลองใหม่แล้วอาจหาย เช่นเน็ตหลุดหรือ server ล่ม

3. **ข้อความผิดตอนกรอกเลขติดลบ** ผมลองกรอก `-2` ในช่องจำนวนเงิน ระบบบอกว่า "กรอกเป็นตัวเลข ทศนิยมไม่เกิน 2 ตำแหน่ง" ทั้งที่กรอกตัวเลขอยู่แล้ว คนใช้จะงงว่าผิดตรงไหน เลยให้แก้ใน `claimForm.ts` ให้เลขติดลบขึ้นว่า "จำนวนเงินต้องมากกว่า 0" แทน

## 12. ภาพหน้าจอ (`docs/screenshots/`)

### Desktop (`1280×800`)

| หน้าจอ / สถานะ | ไฟล์ภาพ |
|---|---|
| หน้าแรกตอนยังไม่เลือกผู้ใช้ | ![no-user-desktop](docs/screenshots/no-user-desktop.png) |
| รายการใบเบิก (`/claims`) | ![claims-desktop](docs/screenshots/claims-desktop.png) |
| รอฉันอนุมัติ (`/approvals` — มีรายการรอหัวหน้า) | ![approvals-desktop](docs/screenshots/approvals-desktop.png) |
| สร้างใบเบิก (`/claims/new`) | ![new-claim-desktop](docs/screenshots/new-claim-desktop.png) |
| ฟอร์มขึ้น error ใต้ช่องเมื่อกรอกไม่ครบ | ![new-claim-errors-desktop](docs/screenshots/new-claim-errors-desktop.png) |
| แก้ไขใบเบิก (`/claims/1/edit`) | ![edit-claim-desktop](docs/screenshots/edit-claim-desktop.png) |
| รายละเอียดใบเบิกพร้อม Stepper และประวัติ (`/claims/14`) | ![detail-desktop](docs/screenshots/detail-desktop.png) |
| สถานะว่างเมื่อกรองแล้วไม่มีรายการ | ![empty-claims-filter-desktop](docs/screenshots/empty-claims-filter-desktop.png) |
| สถานะว่างหน้ารอฉันอนุมัติ | ![empty-approvals-manager-desktop](docs/screenshots/empty-approvals-manager-desktop.png) |
| Error 403 ไม่มีสิทธิ์เข้าถึง (`/claims/3`) | ![error-403-desktop](docs/screenshots/error-403-desktop.png) |
| หน้า 404 ไม่พบหน้านี้ (`/claims/abc`) | ![not-found-desktop](docs/screenshots/not-found-desktop.png) |

### มือถือ (`375×812`)

| หน้าจอ / สถานะ | ไฟล์ภาพ |
|---|---|
| ฟอร์มสร้างใบเบิกขึ้น error ใต้ช่อง (ด้านบน / เลื่อนดูครบทุกช่อง) | [new-claim-errors-mobile.png](docs/screenshots/new-claim-errors-mobile.png) · [new-claim-errors-scrolled-mobile.png](docs/screenshots/new-claim-errors-scrolled-mobile.png) |
| ฟอร์มแก้ไขใบที่ถูกส่งกลับ (Chrome DevTools 375px) | [edit-returned-mobile.png](docs/screenshots/edit-returned-mobile.png) · [edit-returned-total-mobile.png](docs/screenshots/edit-returned-total-mobile.png) |
| ฟอร์มแก้ไขบน iPhone จริง หลังแก้ช่องวันที่ล้นการ์ด | [edit-returned-iphone-mobile.png](docs/screenshots/edit-returned-iphone-mobile.png) |
| หน้าอื่น ๆ บนมือถือ (Light/Dark, Dialog, 403, 404) | ดูทั้งหมดในโฟลเดอร์ `docs/screenshots/` |
