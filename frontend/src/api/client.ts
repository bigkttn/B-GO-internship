import type { ErrorResponse  } from './types'

const BASE = '/api/v1'

// ApiError คือ error จาก backend ในรูปที่ component ใช้ต่อได้ status, code และ field
export class ApiError extends Error{
    readonly status: number
    readonly code: string
    readonly field?: string

    constructor(status: number, code: string, message: string, field?: string){
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.code = code 
        this.field = field
    }
}
interface FetchOptions {
    userId?: number //ไม่ส่ง = ไม่ใส่ X-User-ID (ใช้กับ GET /users เท่านั้น)
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
    body?: unknown
}

// apiFetch คือที่เดียวในโปรเจกต์ที่เรียก fetch
export async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
    const headers: Record<string, string> = {}
    if (options.userId !== undefined) headers['X-User-ID'] = String(options.userId)
    if (options.body !== undefined) headers['Content-Type'] = 'application/json'

    let res: Response
    try {
        res = await fetch(BASE + path, {
            method: options.method ?? 'GET', 
            headers,
            body: options.body === undefined ? undefined : JSON.stringify(options.body),
        })
    }catch{
        // fetch โยน error เมื่อไม่ได้รับ response เลย เช่น dev server ปิดอยู่
        throw new ApiError(0, 'NETWORK_ERROR', 'fetch failed')
    }

    const data = await readJson(res)
    if(!res.ok){
        // backend ของเราตอบ error เป็น JSON รูปแบบกลางเสมอ ถ้าไม่ใช่ แปลว่าคำตอบไม่ได้มาจาก backend
        // เช่น Vite proxy ตอบ 502 ตอน backend ดับ
        if(!isErrorResponse(data)) {throw new ApiError(res.status, 'NETWORK_ERROR',res.statusText)}
        const {code, message, field} = data.error
        throw new ApiError(res.status, code, message, field)
    }
     // shortcut: เชื่อว่า backend ตอบตรงกับ type (ไม่ได้ตรวจ runtime) เพราะเป็น backend ของเราเองและมี api-spec กำกับ
     return data as T
}

// อ่าน response body เป็น JSON อย่างปลอดภัย (รองรับ 204 No Content ที่ไม่มี body หรือ HTML error จาก proxy)
async function readJson(res: Response): Promise<unknown> {
    const text = await res.text()
    if (!text) return undefined
    try{
        return JSON.parse(text)
    } catch{
        return undefined
    }
}

// type guard ตรวจว่า JSON ที่ได้ตรงกับโครงสร้าง ErrorResponse ({ error: { code, ... } }) ของ backend หรือไม่
function isErrorResponse(x: unknown): x is ErrorResponse{
    return(
        typeof x === 'object' &&
        x !== null &&
        'error' in x &&
        typeof x.error === 'object' &&
        x.error !== null &&
        'code' in x.error &&
        typeof x.error.code === 'string'
    )
}

// error 4xx คือคำขอผิดหรือไม่มีสิทธิ์ (เช่น 403, 404) ลองใหม่กี่ครั้งก็ได้ผลเดิม
export function isClientError(err: unknown): boolean  {
    return err instanceof ApiError && err.status >= 400 && err.status < 500
}

