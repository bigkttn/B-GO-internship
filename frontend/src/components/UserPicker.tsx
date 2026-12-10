import { errorMessage } from "../api/errors";
import { useUsers } from "../api/queries";
import { useCurrentUser } from "../context/currentUser";

export function UserPicker() {
  const users = useUsers();
  const { user, setUserId } = useCurrentUser();
  if (users.isError) return <p role="alert">{errorMessage(users.error)}</p>;

  return (
    <label>
      ผู้ใช้:{" "}
      <select
        value={user?.id ?? ""}
        disabled={users.isPending}
        onChange={(e) =>
          setUserId(e.target.value ? Number(e.target.value) : null)
        }
      >
        <option value="">
          {users.isPending ? "กำลังโหลด..." : "- เลือกผู้มใช้ -"}
        </option>
        {users.data?.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name} ({u.role})
          </option>
        ))}
      </select>
    </label>
  );
}
