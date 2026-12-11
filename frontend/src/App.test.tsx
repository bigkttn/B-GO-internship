import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import App from "./App";
import { renderWithProviders } from "./test/render";

const USERS = [
  {
    id: 1,
    name: "Somchai",
    email: "s@example.com",
    role: "employee",
    manager_id: 4,
  },
  {
    id: 4,
    name: "Fah",
    email: "f@example.com",
    role: "manager",
    manager_id: null,
  },
];

// backend ปลอม: ตอบตาม path และ X-User-ID
// Somchai (1) มีใบเบิกทั้งหมด 45 ใบ (ส่งมา 1 ใบพอให้เห็นแถว), Fah (4) ไม่มีใบเบิก, ใบเบิกรายใบได้ 403 ทุกใบ
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const userId = new Headers(init?.headers).get("X-User-ID");
      if (url === "/api/v1/users") return Response.json(USERS);
      if (url.startsWith("/api/v1/claims?")) {
        const mine = userId === "1";
        const data = mine
          ? [{ id: 11, owner_id: 1, status: "draft", total_amount: 1500.5 }]
          : [];
        return Response.json({
          data,
          page: 1,
          page_size: 20,
          total: mine ? 45 : 0,
        });
      }
      return Response.json(
        { error: { code: "FORBIDDEN", message: "forbidden" } },
        { status: 403 },
      );
    }),
  );
});

// URL ของ request ล่าสุดที่ไปที่ /claims?... ใช้ตรวจว่าตัวกรองและเลขหน้าถูกส่งไป backend จริง
function lastClaimsRequest() {
  const urls = vi.mocked(fetch).mock.calls.map(([url]) => String(url));
  return urls.filter((url) => url.startsWith("/api/v1/claims?")).at(-1);
}

test("ยังไม่เลือกผู้ใช้ แสดงข้อความให้เลือก และไม่เรียก API ที่ต้องใช้ X-User-ID", async () => {
  renderWithProviders(<App />);

  expect(
    await screen.findByText("กรุณาเลือกผู้ใช้ที่มุมขวาบน"),
  ).toBeInTheDocument();
  expect(vi.mocked(fetch).mock.calls.map(([url]) => String(url))).toEqual([
    "/api/v1/users",
  ]);
});

test("สลับผู้ใช้แล้วรายการและเมนูเปลี่ยนตามคนใหม่ทันที", async () => {
  const user = userEvent.setup();
  renderWithProviders(<App />);
  const picker = screen.getByRole("combobox", { name: "ผู้ใช้:" });
  await screen.findByRole("option", { name: "Somchai (employee)" });

  await user.selectOptions(picker, "Somchai (employee)");
  expect(
    await screen.findByRole("link", { name: "ใบเบิก #11" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "+ สร้างใบเบิก" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "รอฉันอนุมัติ" }),
  ).not.toBeInTheDocument();

  await user.selectOptions(picker, "Fah (manager)");
  expect(await screen.findByText("ยังไม่มีใบเบิก")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "รอฉันอนุมัติ" }),
  ).toBeInTheDocument();
  expect(localStorage.getItem("currentUserId")).toBe("4");
});

test("เปิดใบเบิกที่ไม่มีสิทธิ์ (403) เห็นข้อความภาษาไทย และส่วนหัวยังอยู่ ไม่เป็นหน้าขาว", async () => {
  localStorage.setItem("currentUserId", "1");
  renderWithProviders(<App />, "/claims/5");

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "คุณไม่มีสิทธิ์ดูหรือทำรายการกับใบเบิกนี้",
  );
  expect(
    screen.getByRole("heading", { name: "ระบบเบิกค่าใช้จ่าย" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "กลับไปหน้ารายการใบเบิก" }),
  ).toBeInTheDocument();
});

test("path ที่ไม่มีอยู่แสดงหน้าไม่พบ พร้อมลิงก์กลับ", async () => {
  localStorage.setItem("currentUserId", "1");
  renderWithProviders(<App />, "/abc");

  expect(
    await screen.findByRole("heading", { name: "ไม่พบหน้านี้" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "กลับไปหน้ารายการใบเบิก" }),
  ).toHaveAttribute("href", "/claims");
});

test("ตัวกรองและเลขหน้าอ่านจาก URL เปลี่ยนตัวกรองแล้วกลับหน้า 1 และกดถัดไปได้หน้า 2", async () => {
  const user = userEvent.setup();
  localStorage.setItem("currentUserId", "1");
  renderWithProviders(<App />, "/claims?status=draft&page=2");

  const table = await screen.findByRole("table");
  expect(within(table).getByText("฿1,500.50")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "ร่าง", pressed: true }),
  ).toBeInTheDocument();
  expect(lastClaimsRequest()).toBe(
    "/api/v1/claims?status=draft&page=2&page_size=20",
  );

  await user.click(screen.getByRole("button", { name: "อนุมัติแล้ว" }));
  expect(
    screen.getByRole("button", { name: "อนุมัติแล้ว", pressed: true }),
  ).toBeInTheDocument();
  await screen.findByText("หน้า 1 จาก 3");
  expect(lastClaimsRequest()).toBe(
    "/api/v1/claims?status=approved&page=1&page_size=20",
  );

  await user.click(screen.getByRole("button", { name: "ถัดไป" }));
  await screen.findByText("หน้า 2 จาก 3");
  expect(lastClaimsRequest()).toBe(
    "/api/v1/claims?status=approved&page=2&page_size=20",
  );
});

test("หน้ารอฉันอนุมัติ: manager ดึงใบที่รอหัวหน้า ส่วน employee เห็นข้อความว่าไม่มีสิทธิ์", async () => {
  localStorage.setItem("currentUserId", "4");
  const { unmount } = renderWithProviders(<App />, "/approvals");

  expect(
    await screen.findByText("ไม่มีใบเบิกที่รอคุณอนุมัติ"),
  ).toBeInTheDocument();
  expect(lastClaimsRequest()).toBe(
    "/api/v1/claims?status=pending_manager&page=1&page_size=20",
  );
  unmount();

  localStorage.setItem("currentUserId", "1");
  renderWithProviders(<App />, "/approvals");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "หน้านี้สำหรับหัวหน้าและฝ่ายการเงินเท่านั้น",
  );
});

test("สลับโหมดสว่างและโหมดมืด อัปเดตคลาส dark บน html และบันทึกใน localStorage", async () => {
  const user = userEvent.setup();
  renderWithProviders(<App />);

  expect(document.documentElement.classList.contains("dark")).toBe(false);

  await user.click(screen.getByRole("button", { name: "เปลี่ยนเป็นโหมดมืด" }));
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(localStorage.getItem("theme")).toBe("dark");

  await user.click(
    screen.getByRole("button", { name: "เปลี่ยนเป็นโหมดสว่าง" }),
  );
  expect(document.documentElement.classList.contains("dark")).toBe(false);
  expect(localStorage.getItem("theme")).toBe("light");
});

test("เมื่อกรองสถานะแล้วไม่พบรายการ ปุ่มล้างตัวกรองจะล้างพารามิเตอร์ status และกลับมาแสดงทั้งหมด", async () => {
  const user = userEvent.setup();
  localStorage.setItem("currentUserId", "1");
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url === "/api/v1/users") return Response.json(USERS);
      if (url.startsWith("/api/v1/claims?")) {
        const filtered = url.includes("status=rejected");
        return Response.json({
          data: filtered
            ? []
            : [{ id: 11, owner_id: 1, status: "draft", total_amount: 1500.5 }],
          page: 1,
          page_size: 20,
          total: filtered ? 0 : 1,
        });
      }
      return Response.json(
        { error: { code: "NOT_FOUND", message: "not found" } },
        { status: 404 },
      );
    }),
  );

  renderWithProviders(<App />, "/claims?status=rejected");

  expect(
    await screen.findByText("ไม่มีใบเบิกในสถานะนี้"),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "ถูกปฏิเสธ", pressed: true }),
  ).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "ล้างตัวกรอง" }));

  expect(
    await screen.findByRole("link", { name: "ใบเบิก #11" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "ทั้งหมด", pressed: true }),
  ).toBeInTheDocument();
  expect(lastClaimsRequest()).toBe("/api/v1/claims?page=1&page_size=20");
});
