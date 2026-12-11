// backend ส่งเวลาเป็น UTC (ลงท้าย Z) แปลงเป็นเวลาไทยตอนแสดงผลเสมอ ไม่ขึ้นกับ timezone ของเครื่องที่เปิด
const dateTime = new Intl.DateTimeFormat('th-TH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Bangkok',
})

// expense_date เป็นวันที่ล้วน (YYYY-MM-DD) ไม่มีเวลา อ่านเป็นเที่ยงคืน UTC แล้วแสดงด้วย UTC จึงไม่เลื่อนวัน
const dateOnly = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeZone: 'UTC' })

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso))
}

export function formatDate(ymd: string): string {
  return dateOnly.format(new Date(ymd))
}
