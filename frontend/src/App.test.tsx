import { screen } from "@testing-library/react";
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
// Somchai (1) มีใบเบิก 1 ใบ, Fah (4) ไม่มีใบเบิก, ใบเบิก #5 ไม่ใช่ของใครในนี้ (403)
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const userId = new Headers(init?.headers).get("X-User-ID");
      if (url === "/api/v1/users") return Response.json(USERS);
      if (url.startsWith("/api/v1/claims?")) {
        const data = userId === "1" ? [{ id: 11, status: "draft" }] : [];
        return Response.json({
          data,
          page: 1,
          page_size: 20,
          total: data.length,
        });
      }
      return Response.json(
        { error: { code: "FORBIDDEN", message: "forbidden" } },
        { status: 403 },
      );
    }),
  );
});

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
