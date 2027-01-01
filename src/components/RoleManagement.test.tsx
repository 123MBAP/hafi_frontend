import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { DarkModeProvider } from "@/context/DarkMode";
import RoleManagement from "@/components/RoleManagement";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ updateToken: vi.fn() }) }));

test("sellers get no premium shop option", () => {
  render(<DarkModeProvider><RoleManagement currentRoles={["seller", "customer"]} /></DarkModeProvider>);
  expect(screen.getByRole("button", { name: "Remove Role" })).toBeInTheDocument();
  expect(screen.queryByText(/premium shop/i)).toBeNull();
  expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
});
