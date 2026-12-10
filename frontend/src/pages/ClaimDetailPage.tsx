import { useParams } from "react-router";
import { useClaim } from "../api/queries";
import { QueryState } from "../components/QueryState";
import { useSelectedUser } from "../context/currentUser";
import { STATUS_LABEL } from "../lib/labels";
import { NotFoundPage } from "./NotFoundPage";
import { use } from "react";

export function ClaimDetailPage() {
  const id = Number(useParams().id);
  // /claims/abc หรือ /claims/0 ไม่มีทางเป็นใบเบิกจริง แสดงหน้าไม่พบโดยไม่ต้องเรียก API
  if (!Number.isInteger(id) || id <= 0) return <NotFoundPage />;
  return <ClaimDetail id={id} />;
}

// shortcut: แสดงแค่สถานะ บทที่ 8 จะเพิ่มรายการ, ขั้นอนุมัติ, ประวัติ และปุ่มตาม role
function ClaimDetail({ id }: { id: number }) {
  const user = useSelectedUser();
  const claim = useClaim(user.id, id);

  return (
    <>
      <h2>ใบเบิก #{id}</h2>
      <QueryState query={claim}>
        {(c) => <p>สถานะ: {STATUS_LABEL[c.status]}</p>}
      </QueryState>
    </>
  );
}
