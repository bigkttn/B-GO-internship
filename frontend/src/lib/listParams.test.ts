import { expect, test } from "vitest";
import { parsePage, parseStatus } from "./listParams";
import { formatBaht } from "./money";

test('อ่านเลขหน้าจาก URL ค่าที่ไม่ใช้จำนนเต็มบวกได้หน้า 1', () =>{
    expect(parsePage('3')).toBe(3)
    for (const bad of [null, '', '0', '-2', '1.5', 'abc'])
    expect(parsePage(bad)).toBe(1)
})

test('อ่านสถานะจาก URL ค่าที่ไม่มีจริงถือว่าไม่กรอง', () => {
    expect(parseStatus('approved')).toBe('approved')
    for (const bad of [null, '','aproved','toString'])
    expect(parseStatus(bad)).toBeUndefined()
})

test('แสดงจำนวนเงินเป็นเงินบาท ทศนิยม 2 ตำแหน่ง', () => {
    expect(formatBaht(1500.5)).toBe('฿1,500.50')
    expect(formatBaht(0)).toBe('฿0.00')
})

test('เลขหน้าจาก URL ที่เกินขอบเขตสูงสุดถือว่ากลับไปหน้า 1', () => {
    expect(parsePage('1000000')).toBe(1_000_000)
    expect(parsePage('1000001')).toBe(1)
    expect(parsePage('999999999999999')).toBe(1)
})
