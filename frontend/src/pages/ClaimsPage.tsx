import { Link } from "react-router";
import { useClaim, useClaims } from "../api/queries";
import { QueryState } from "../components/QueryState";
import { useSelectedUser } from "../context/currentUser";
import { STATUS_LABEL } from "../lib/labels";

// shortcut: แสดงแค่หน้าแรก ไม่มีตัวกรองและเปลี่ยนหน้า บทที่ 7 จะทำครบ
export function ClaimsPage() {
  const user = useSelectedUser();
  const claims = useClaims(user.id, { page: 1 });

  return (
    <>
      <h2>ใบเบิก</h2>
      <QueryState
        query={claims}
        isEmpty={(page) => page.data.length === 0}
        empty="ยังไม่มีใบเบิก"
      >
        {(page) => (
          <ul>
            {page.data.map((c) => (
              <li key={c.id}>
                <Link to={`/claims/${c.id}`}>ใบเบิก #{c.id}</Link>
                {STATUS_LABEL[c.status]}
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </>
  );
}
