const baht = new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' })

// แสดงจำนวนเงินเป็นรูปแบบเงินบาท เช่น 1500.5 → ฿1,500.50
export function formatBaht(amount: number): string {
  return baht.format(amount)
}

// จำนวนเงินจาก backend (บาท ทศนิยมไม่เกิน 2 ตำแหน่ง) → สตางค์ (จำนวนเต็ม)
// ปัดเศษเพราะ 1.15 * 100 ใน JavaScript ได้ 114.99999999999999
export function toSatang(amount: number): number {
  return Math.round(amount * 100)
}
