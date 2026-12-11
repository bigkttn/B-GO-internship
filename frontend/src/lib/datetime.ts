// backend ส่งเวลาเป็น UTC (ลงท้าย Z) แปลงเป็นเวลาไทยตอนแสดงผลเสมอ ไม่ขึ้นกับ timezone ของเครื่องที่เปิด
const dateTime = new Intl.DateTimeFormat('th-TH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Bangkok',
})

// expense_date เป็นวันที่ล้วน (YYYY-MM-DD) ไม่มีเวลา อ่านเป็นเที่ยงคืน UTC แล้วแสดงด้วย UTC จึงไม่เลื่อนวัน
const dateOnly = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeZone: 'UTC' })

// แปลงเวลาแบบ ISO (เช่น created_at) เป็นวันและเวลาไทย เช่น "9 ธ.ค. 2569 16:20"
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso))
}

// แปลงวันที่รูปแบบ YYYY-MM-DD (เช่น expense_date) เป็นวันที่ไทย เช่น "6 ธ.ค. 2569"
export function formatDate(ymd: string): string {
  return dateOnly.format(new Date(ymd))
}
