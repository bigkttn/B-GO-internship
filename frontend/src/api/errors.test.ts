import {expect, test} from 'vitest'
import { ApiError } from './client'
import { errorMessage } from './errors'

test('แปล error code เป็นข้อความไทย และ code ที่ไม่รู้จักได้ข้อความกลาง', () => {
    expect(errorMessage(new ApiError(403,'SELF_APPROVAL','cannot approve own claim'))).toBe('ไม่สามารถอนุมัติ ปฏิเสธ หรือส่งกลับใบเบิกของตัวเองได้',)
    expect(errorMessage(new ApiError(500, 'INTERNAL_ERROR','boom'))).toBe('เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง')
    expect(errorMessage(new TypeError('x is undefined'))).toBe('เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง')
})