import { apiFetch } from './client'
import type {
    ActionRequest,
    ActionType,
    Category,
    Claim,
    ClaimAction,
    ListClaimsParams,
    Page,
    ReplaceItemsRequest,
    User,
}from './types'

// 1 ฟังก์ชันต่อ 1 endpoint ที่ frontend ใช้ ชื่อ path ตรงกับ docs/api-spec.md

// ดึงรายชื่อผู้ใช้ทั้งหมด (ไม่ต้องส่ง X-User-ID เพราะใช้ตั้งแต่ยังไม่เลือกผู้ใช้)
export const getUsers = () => apiFetch<User[]>('/users')

// ดึงหมวดค่าใช้จ่ายทั้งหมดสำหรับแสดงในฟอร์มและหน้ารายละเอียด
export const getCategories = (userId: number) => apiFetch<Category[]>('/categories', {userId})

// ดึงรายการใบเบิกแบบแบ่งหน้า และกรองตามสถานะ (backend กรองสิทธิ์ตาม X-User-ID ให้อัตโนมัติ)
export function listClaims(userId: number, params: ListClaimsParams){
    const query = new URLSearchParams()
    if (params.status) query.set('status',params.status)
    query.set('page', String(params.page ?? 1))
    query.set('page_size', String(params.page_size ?? 20))
    return apiFetch<Page<Claim>>(`/claims?${query}`,{ userId })
}

// ดึงรายละเอียดใบเบิก 1 ใบพร้อมรายการค่าใช้จ่ายด้านใน
export const getClaim = (userId: number, id: number) => apiFetch<Claim>(`/claims/${id}`,{ userId })

// ดึงประวัติการดำเนินการทั้งหมดของใบเบิก (ส่ง, อนุมัติ, ส่งกลับ, ปฏิเสธ)
export const getClaimActions = (userId: number, id: number) => apiFetch<ClaimAction[]>(`/claims/${id}/actions`,{ userId })

// สร้างใบเบิกร่างเปล่าใบใหม่ (เฉพาะ employee)
export const createClaim = (userId: number) => apiFetch<Claim>('/claims', { userId, method: 'POST' })

// แทนที่รายการค่าใช้จ่ายทั้งหมดในใบเบิกใน transaction เดียว
export const replaceItems = (userId: number, id: number, body: ReplaceItemsRequest) => apiFetch<Claim>(`/claims/${id}/items`, {userId, method: 'PUT', body})

// สั่งเปลี่ยนสถานะใบเบิก: submit, approve, reject, return (reject/return ต้องส่ง reason)
export const actOnClaim = (userId: number, id: number, action: ActionType, body: ActionRequest = {}) => apiFetch<Claim>(`/claims/${id}/${action}`, { userId, method: 'POST', body })

// ลบใบเบิก (ลบได้เฉพาะเจ้าของเมื่อสถานะเป็น draft หรือ returned)
export const deleteClaim = (userId: number, id: number) => apiFetch<void>(`/claims/${id}`, { userId, method: 'DELETE' })