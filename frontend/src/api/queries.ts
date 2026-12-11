import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import {
  actOnClaim,
  createClaim,
  deleteClaim,
  getCategories,
  getClaim,
  getClaimActions,
  getUsers,
  listClaims,
  replaceItems,
} from './endpoints'
import type { ActionType, ItemInput, ListClaimsParams } from './types'

// hook ที่ component ใช้ดึงข้อมูล 1 hook ต่อ 1 ชนิดข้อมูล
// query key ของข้อมูลที่ต้องใช้ X-User-ID ขึ้นต้นด้วยชื่อข้อมูลแล้วตามด้วย userId เสมอ
// สลับผู้ใช้แล้ว key เปลี่ยน TanStack Query จึงดึงข้อมูลของคนใหม่ ไม่เอา cache ของคนเก่ามาแสดง

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: getUsers,
    staleTime: Infinity, // รายชื่อผู้ใช้ไม่เปลี่ยนระหว่างใช้งาน ดึงครั้งเดียวพอ
  })
}

export function useCategories(userId: number) {
  return useQuery({
    queryKey: ['categories', userId],
    queryFn: () => getCategories(userId),
    staleTime: Infinity, // หมวดค่าใช้จ่ายไม่มีหน้าไหนแก้ ดึงครั้งเดียวพอ
  })
}

// ดึงรายการใบเบิกตามตัวกรองและเลขหน้า แยก cache ตาม userId และ params
export function useClaims(userId: number, params: ListClaimsParams) {
  return useQuery({
    queryKey: ['claims', userId, params],
    queryFn: () => listClaims(userId, params),
  })
}

// ดึงรายละเอียดใบเบิก 1 ใบ (รวมรายการค่าใช้จ่าย)
export function useClaim(userId: number, id: number) {
  return useQuery({
    queryKey: ['claims', userId, id],
    queryFn: () => getClaim(userId, id),
  })
}

// ดึงประวัติการดำเนินการของใบเบิก 1 ใบ สำหรับแสดงเป็น timeline
export function useClaimActions(userId: number, id: number) {
  return useQuery({
    queryKey: ['claims', userId, id, 'actions'],
    queryFn: () => getClaimActions(userId, id),
  })
}

// ---------- แก้ข้อมูล ----------
// หลังแก้ข้อมูล ทั้งสำเร็จและ error สั่ง invalidate ['claims'] ทุกครั้ง
// รายการ รายละเอียด และประวัติทุกตัวขึ้นต้นด้วย 'claims' จึงดึงใหม่ทั้งหมด หน้าจอแสดงค่าล่าสุดโดยไม่ต้อง refresh
// ที่ invalidate ตอน error ด้วย เพราะ INVALID_STATUS แปลว่าข้อมูลบนจอเก่าแล้ว ต้องดึงของจริงมาแสดง

// สั่ง submit / approve / reject / return ใบเบิก
export function useClaimAction(userId: number, claimId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ action, reason }: { action: ActionType; reason?: string }) =>
      actOnClaim(userId, claimId, action, { reason }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['claims'] }),
  })
}

// ลบใบเบิก (ใช้ได้กับร่างหรือใบที่ถูกส่งกลับ)
export function useDeleteClaim(userId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (claimId: number) => deleteClaim(userId, claimId),
    // ใบที่ลบไม่มีแล้ว ถ้าสั่งดึงหน้ารายละเอียดใหม่ตอนนี้จะได้ 404 แล้ว error นั้นทำให้ปุ่มหายก่อนได้เปลี่ยนหน้า
    // จึงแค่ mark ว่าเก่า (refetchType: 'none') หน้ารายการจะดึงใหม่เองตอนเปิด
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['claims'], refetchType: 'none' }),
    onError: () => queryClient.invalidateQueries({ queryKey: ['claims'] }),
  })
}

// บันทึกฟอร์ม: ใบใหม่ต้องสร้างก่อน แล้วแทนที่รายการทั้งหมด แล้วส่ง (ถ้าเลือกส่ง) คืน id ของใบ
export function useSaveClaim(userId: number, claimId?: number) {
  const queryClient = useQueryClient()
  // ใบใหม่สร้างครั้งเดียว ถ้าขั้นถัดไปพังแล้วกดบันทึกซ้ำ จะใช้ใบเดิมแทนการสร้างใบร่างซ้ำ
  const savedId = useRef(claimId)
  return useMutation({
    mutationFn: async ({ items, submit }: { items: ItemInput[]; submit: boolean }) => {
      savedId.current ??= (await createClaim(userId)).id
      const id = savedId.current
      await replaceItems(userId, id, { items })
      if (submit) await actOnClaim(userId, id, 'submit')
      return id
    },
    // ไม่ return promise: ไม่รอให้ดึงใหม่เสร็จก่อนจบ mutation จะได้เปลี่ยนหน้าทันที
    // ถ้ารอ หน้าแก้ไขอาจได้ใบที่ส่งแล้วมาก่อน แล้วแสดง "แก้ไขไม่ได้" แทนที่จะไปหน้ารายละเอียด
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['claims'] })
    },
  })
}
