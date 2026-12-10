import { useQuery } from '@tanstack/react-query'
import { getClaim, getUsers, listClaims } from './endpoints'
import type { ListClaimsParams } from './types'

// hook ที่ component ใช้ดึงข้อมูล 1 hook ต่อ 1 ชนิดข้อมูล
// query key ของข้อมูลที่ต้องใช้ X-User-ID ขึ้นต้นด้วยชื่อข้อมูลแล้วตามด้วย userId เสมอ
// สลับผู้ใช้แล้ว key เปลี่ยน TanStack Query จึงดึงข้อมูลของคนใหม่ ไม่เอา cache ของคนเก่ามาแสดง
export function useUsers(){
    return useQuery({
        queryKey:['users'],
        queryFn: getUsers,
        staleTime: Infinity,// รายชื่อผู้ใช้ไม่เปลี่ยนระหว่างใช้งาน ดึงครั้งเดียวพอ
    })
}

export function useClaims(userId: number, params: ListClaimsParams){
    return useQuery({
        queryKey: ['claims', userId, params],
        queryFn: () => listClaims(userId, params)
    })
}

export function useClaim(userId: number, id: number){
    return useQuery({
        queryKey: ['claims', userId, id],
        queryFn: () => getClaim(userId, id)
    })
}