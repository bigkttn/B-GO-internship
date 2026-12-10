import { errorMessage } from "./api/errors";
import { useClaims } from "./api/queries";
import { UserPicker } from "./components/UserPicker";
import { userCurrentUser } from "./context/currentUser";

function App() {
  const { user } = userCurrentUser();
  return (
    <>
      <header>
        <h1>ระบบเบิกค่าใช้จ่าย</h1>
        <UserPicker />
      </header>
      <main>
        {user ? (
          <ClaimCount userId={user.id} />
        ) : (
          <p>กรุณาเลือกผู้ใช้ที่มุมขวาบน</p>
        )}
      </main>
    </>
  );
}

function ClaimCount({ userId }: { userId: number }) {
  const claims = useClaims(userId, { page: 1, page_size: 1 });

  if (claims.isPending) return <p>กำลังโหลด...</p>;
  if (claims.isError) return <p role="alert">{errorMessage(claims.error)}</p>;
  return <p>ใบเบิกที่คุณเห็นได้ทั้งหมด {claims.data.total} ใบ</p>;
}

export default App;
