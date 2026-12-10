import { useState, type ReactNode } from "react";
import { useUsers } from "../api/queries";
import { CurrentUserContext } from "./currentUser";

const STORAGE_KEY = "currentUserId";

export function CurrentUserProvider({ children }: { children: ReactNode }) {
  // อ่าน localStorage ครั้งเดียวตอนเริ่ม ค่าที่ไม่ใช่ตัวเลขบวกถือว่ายังไม่เลือก
  const [userId, setUserIdState] = useState<number | null>(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    return saved > 0 ? saved : null;
  });
  const users = useUsers().data ?? [];
  // id ที่จำไว้แต่ไม่มีในรายชื่อแล้ว (เช่น reset DB) ถือว่ายังไม่เลือก
  const user = users.find((u) => u.id === userId) ?? null;

  function setUserId(id: number | null) {
    if (id === null) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, String(id));
    setUserIdState(id);
  }
  return (
    <CurrentUserContext value={{ user, setUserId }}>
      {children}
    </CurrentUserContext>
  );
}
