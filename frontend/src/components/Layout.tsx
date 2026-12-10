import type { ReactNode } from "react";
import { NavLink, Outlet } from "react-router";
import { useUsers } from "../api/queries";
import { useCurrentUser } from "../context/currentUser";
import { UserPicker } from "./UserPicker";

// โครงทุกหน้า: ส่วนหัว (ชื่อระบบ, เมนูตาม role, ตัวเลือกผู้ใช้) แล้วตามด้วยเนื้อหาของหน้าที่ <Outlet />
export function Layout() {
  const { user } = useCurrentUser();
  const users = useUsers();

  let content: ReactNode;
  if (user) content = <Outlet />;
  // รายชื่อยังโหลดไม่เสร็จ ยังไม่รู้ว่าเลือกใครไว้ จึงแสดงกำลังโหลด ไม่ให้ "กรุณาเลือกผู้ใช้" กะพริบ
  else if (users.isPending) content = <p role="status">กำลังโหลด...</p>;
  else content = <p>กรุณาเลือกผู้ใช้ที่มุมขวาบน</p>;

  return (
    <>
      <header>
        <h1>ระบบเบิกค่าใช้จ่าย</h1>
        {user && (
          <nav aria-label="เมนูหลัก">
            <NavLink to={"/claims"} end>
              ใบเบิก
            </NavLink>{" "}
            {user.role !== "employee" && (
              <NavLink to="/approvals">รอฉันอนุมัติ</NavLink>
            )}{" "}
            {user.role === "employee" && (
              <NavLink to={"/claims/new"}>+ สร้างใบเบิก</NavLink>
            )}
          </nav>
        )}
        <UserPicker />
      </header>
      <main>{content}</main>
    </>
  );
}
