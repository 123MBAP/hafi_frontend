import { render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ updateToken: vi.fn() }) }));
import { DarkModeProvider } from "@/context/DarkMode";
import RoleManagement from "@/components/RoleManagement";
const roles = ["seller", "customer"];
const show = (profile: object) => {
  const f = vi.fn(async () => new Response(JSON.stringify(profile)));
  vi.stubGlobal("fetch", f);
  render(<DarkModeProvider><RoleManagement currentRoles={roles} /></DarkModeProvider>);
  return f;
};
test.each([{}, { shopping_type_id: 9, shopping_type_name: "Other", shopping_type_key: "other" }])("no option without premium category %#", async (p) => {
  const f = show(p);
  await waitFor(() => expect(f).toHaveBeenCalled());
  await new Promise(r => setTimeout(r, 50));
  expect(screen.getByRole("button", { name: "Remove Role" })).toBeInTheDocument();
  expect(screen.queryByText("Premium Shop Category")).toBeNull();
  expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
});
test("existing category stays removable", async () => {
  show({ shopping_type_id: 2, shopping_type_name: "Fashion", shopping_type_key: "fashion" });
  expect(await screen.findByText("Fashion")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
});
