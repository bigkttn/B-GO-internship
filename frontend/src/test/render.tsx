import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { CurrentUserProvider } from "../context/CurrentUserProvider";
import type { ReactNode } from "react";

// render พร้อม provider ชุดเดียวกับ main.tsx แต่สร้าง QueryClient ใหม่ทุก test ไม่ให้ cache ข้าม test
// และปิด retry ให้ test ที่จำลอง error จบทันที
export function renderWithProviders(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <CurrentUserProvider>{ui}</CurrentUserProvider>
    </QueryClientProvider>,
  );
}
