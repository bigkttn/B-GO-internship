import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { isClientError } from "../api/client";
import { errorMessage } from "../api/errors";

interface Props<T> {
  query: UseQueryResult<T>;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}

// แสดงผลข้อมูลจาก useQuery ให้ครบ 4 สถานะในที่เดียว: กำลังโหลด, error, ว่าง, มีข้อมูล
export function QueryState<T>({
  query,
  isEmpty,
  empty = "ไม่มีข้อมูล",
  children,
}: Props<T>) {
  if (query.isPending) return <p role="status">กำลังโหลด...</p>;

  if (query.isError) {
    return (
      <div role="alert">
        <p>{errorMessage(query.error)}</p>
        {isClientError(query.error) ? (
          <Link to="/claims">กลับไปหน้ารายการใบเบิก</Link>
        ) : (
          <button type="button" onClick={() => query.refetch()}>
            ลองใหม่
          </button>
        )}
      </div>
    );
  }
  if (isEmpty?.(query.data)) return <p>{empty}</p>;
  return children(query.data);
}
