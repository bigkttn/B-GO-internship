import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import App from "./App";

test("แสดงชื่อระบบ", () => {
  render(<App />);
  expect(
    screen.getByRole("heading", { name: "ระบบเบิกค่าใช้จ่าย" }),
  ).toBeInTheDocument();
});
