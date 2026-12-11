import { createContext ,useContext  } from 'react'
import type { User } from '../api/types'

export interface CurrentUserValue {
    user:User | null // null = ยังไม่เลือก หรือรายชื่อยังโหลดไม่เสร็จ
    setUserId: (id: number | null) => void // เปลี่ยนผู้ใช้ปัจจุบันและจำไว้ใน localStorage
}

// Context กลางสำหรับแชร์ข้อมูลผู้ใช้ที่เลือกอยู่ไปทั่วทั้งแอป
export const CurrentUserContext = createContext<CurrentUserValue | null>(null)

// ใช้ในส่วนที่อาจยังไม่ได้เลือกผู้ใช้ เช่น UserPicker และ Layout
export function useCurrentUser(){
    const value = useContext(CurrentUserContext)
    if (!value) throw new Error('useCurrentUser ต้องอยู่ใน CurrentUserProvider')
    return value
}

// ใช้ในหน้าที่อยู่ใต้ Layout ซึ่ง Layout แสดงหน้าก็ต่อเมื่อเลือกผู้ใช้แล้ว จึงได้ User แน่นอน ไม่ต้องเช็ก null ซ้ำทุกหน้า
export function useSelectedUser(){
    const { user } = useCurrentUser()
    if (!user) throw new Error('useSelectedUser ต้องใช้ในหน้าที่อยู่ใต้ layout')
    return user
}