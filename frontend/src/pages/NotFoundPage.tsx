import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <>
      <h2>ไม่พบหน้านี้</h2>
      <p>
        <Link to="/claims">กลับไปหน้ารายการใบเบิก</Link>
      </p>
    </>
  );
}
