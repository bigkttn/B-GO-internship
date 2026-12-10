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

// backend ปลอม: ตอบรายชื่อผู้ใช้ และตอบจำนวนใบเบิกตาม X-User-ID (คนละคนได้คนละจำนวน)
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      if (String(input) === "/api/v1/users") return Response.json(USERS);
      const userId = new Headers(init?.headers).get("X-User-ID");
      return Response.json({
        data: [],
        page: 1,
        page_size: 1,
        total: userId === "1" ? 3 : 7,
      });
    }),
  );
});

test("ยังไม่เลือกผู้ใช้ แสดงข้อความให้เลือก และไม่เรียก API ที่ต้องใช้ X-User-ID", async () => {
  renderWithProviders(<App />);

  expect(screen.getByText("กรุณาเลือกผู้ใช้ที่มุมขวาบน")).toBeInTheDocument();
  await screen.findByRole("option", { name: "Somchai (employee)" });
  expect(vi.mocked(fetch).mock.calls.map(([url]) => String(url))).toEqual([
    "/api/v1/users",
  ]);
});

test("สลับผู้ใช้แล้วข้อมูลเปลี่ยนเป็นของคนใหม่ทันที และจำไว้ใน localStorage", async () => {
  const user = userEvent.setup();
  renderWithProviders(<App />);
  const picker = screen.getByRole("combobox", { name: "ผู้ใช้:" });
  await screen.findByRole("option", { name: "Somchai (employee)" });

  await user.selectOptions(picker, "Somchai (employee)");
  expect(
    await screen.findByText("ใบเบิกที่คุณเห็นได้ทั้งหมด 3 ใบ"),
  ).toBeInTheDocument();

  await user.selectOptions(picker, "Fah (manager)");
  expect(
    await screen.findByText("ใบเบิกที่คุณเห็นได้ทั้งหมด 7 ใบ"),
  ).toBeInTheDocument();
  expect(localStorage.getItem("currentUserId")).toBe("4");
});
