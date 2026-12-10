import { createContext ,useContext  } from 'react'
import type { User } from '../api/types'

export interface CurrentUserValue {
    user:User | null// null = ยังไม่เลือก หรือรายชื่อยังโหลดไม่เสร็จ
    setUserId: (id: number | null) => void
}

export const CurrentUserContext = createContext<CurrentUserValue | null>(null)

export function userCurrentUser(){
    const value = useContext(CurrentUserContext)
    if (!value) throw new Error('useCurrentUser ต้องอยู่ในรูป CurrentUserProvider')
    return value
}