import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { CurrentUserProvider } from "../context/CurrentUserProvider";
import { ThemeProvider } from "../context/ThemeProvider";
import { ToastProvider } from "../context/ToastProvider";

// render พร้อม provider ชุดเดียวกับ main.tsx แต่สร้าง QueryClient ใหม่ทุก test ไม่ให้ cache ข้าม test
// และปิด retry ให้ test ที่จำลอง error จบทันที
// ใช้ MemoryRouter แทน BrowserRouter เพื่อกำหนด path เริ่มต้นได้ โดยไม่ต้องมีแถบ URL จริง
export function renderWithProviders(ui: ReactNode, path = "/") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <ThemeProvider>
          <ToastProvider>
            <CurrentUserProvider>{ui}</CurrentUserProvider>
          </ToastProvider>
        </ThemeProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
