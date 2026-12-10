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
export const getUsers = () => apiFetch<User[]>('/users')

export const getCategories = (userId: number) => apiFetch<Category[]>('/categories', {userId})

export function listClaims(userId: number, params: ListClaimsParams){
    const query = new URLSearchParams()
    if (params.status) query.set('status',params.status)
    query.set('page', String(params.page ?? 1))
    query.set('page_size', String(params.page_size ?? 20))
    return apiFetch<Page<Claim>>(`/claims?${query}`,{ userId })
}

export const getClaim = (userId: number, id: number) => apiFetch<Claim>(`/claims/${id}`,{ userId })

export const getClaimActions = (userId: number, id: number) => apiFetch<ClaimAction[]>(`/claims/${id}/actions`,{ userId })

export const createClaim = (userId: number) => apiFetch<Claim>('/claims', { userId, method: 'POST' })

export const replaceItems = (userId: number, id: number, body: ReplaceItemsRequest) => apiFetch<Claim>(`/claims/${id}/items`, {userId, method: 'PUT', body})

export const actOnClaim = (userId: number, id: number, action: ActionType, body: ActionRequest = {}) => apiFetch<Claim>(`/claims/${id}/${action}`, { userId, method: 'POST', body })

export const deleteClaim = (userId: number, id: number) => apiFetch<void>(`/claims/${id}`, { userId, method: 'DELETE' })