import { afterEach, expect, test, vi } from 'vitest'
import { ApiError, apiFetch  } from './client'


// สร้าง fetch ปลอมที่ตอบตามที่กำหนด แล้วแทน fetch จริงไว้ใน test นี้
function mockFetch(status: number, body: string){
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(body || null, {status}))
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock 
}

afterEach(() =>{
    vi.unstubAllGlobals()
})

test('ส่ง X-User-ID และแปลง JSON ที่ตอบกลับ', async () =>{
    const fetchMock = mockFetch(200, '[{"id":1,"name":"ค่าเดินทาง"}]')

    const data = await apiFetch<{id: number; name: string}[]>('/categories',{userId: 3})

    expect(data).toEqual([{id: 1, name: 'ค่าเดินทาง'}])
    const[url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/categories')
    expect(init?.headers).toEqual({'X-User-ID':'3'})
})

test('error จาก backend กลายเป็น ApiError ที่มี code และ field', async () =>{
    mockFetch(400,'{"error":{"code":"VALIDATION_ERROR","message":"amount ต้องมากกว่า 0","field":"items.1.amount"}}')

    const err = await apiFetch('/claims/1/items',{userId: 1, method: 'PUT', body: {items:[]}}).catch((e: unknown) => e)

    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({status: 400, code: 'VALIDATION_ERROR', field: 'items.1.amount'})
})

test('คำตอบที่ไม่ใช่ JSON ของ backend (เช่น proxy ตอบ 502) ถือว่าเชื่อมต่อไม่ได้', async () =>{
    mockFetch(502, '')

    await expect(apiFetch('/users')).rejects.toMatchObject({code: 'NETWORK_ERROR'})
})

