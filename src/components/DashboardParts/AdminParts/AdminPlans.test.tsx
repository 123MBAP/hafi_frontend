import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DarkModeProvider } from "@/context/DarkMode";
import { notify } from "@/utils/notify";
import AdminPlansPage from "./AdminPlans";

const plan = {
  id: 7, name: "BASIC", display_name: "Basic Plan", price_monthly: "10.00", price_yearly: "100.00",
  base_storage_mb: 1024, max_file_size_mb: 50, max_products: 5, max_services: null,
  can_upload_videos: false, can_use_analytics: false, is_active: true, sort_order: 1,
  features: ["Fast, friendly support", "Video uploads"], fee: 10,
};

let putStatus = 200;
let deleteStatus = 200;
let pricingStatus = 200;
const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  if (url.endsWith("/storage-pricing")) {
    if (pricingStatus !== 200) return new Response(JSON.stringify({ error: "db down" }), { status: pricingStatus });
    return new Response(init?.body as string ?? JSON.stringify({ price_per_gb_monthly: "2.99", price_per_gb_yearly: "29.99" }));
  }
  if (init?.method === "PUT") {
    return new Response(JSON.stringify(putStatus === 200 ? plan : { error: "db down" }), { status: putStatus });
  }
  if (init?.method === "DELETE") {
    return new Response(JSON.stringify(deleteStatus === 200 ? {} : { error: "plan in use" }), { status: deleteStatus });
  }
  return new Response(JSON.stringify(url.endsWith("/plans") ? [plan] : {}));
});

beforeEach(() => {
  putStatus = 200;
  deleteStatus = 200;
  pricingStatus = 200;
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  localStorage.setItem("token", "test");
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function openEditor() {
  const user = userEvent.setup();
  render(<DarkModeProvider><AdminPlansPage /></DarkModeProvider>);
  await user.click(await screen.findByRole("button", { name: "Edit" }));
  return user;
}

test("edits features one by one and saves them", async () => {
  const success = vi.spyOn(notify, "success");
  const error = vi.spyOn(notify, "error");
  const user = await openEditor();
  expect(screen.getByLabelText("Feature 1")).toHaveValue("Fast, friendly support");

  await user.click(screen.getByRole("button", { name: "Remove feature 2" }));
  await user.click(screen.getByRole("button", { name: "Add Feature" }));
  await user.type(screen.getByLabelText("Feature 2"), "Priority listing{Enter}");
  expect(screen.getByLabelText("Feature 3")).toHaveValue("");

  const save = screen.getByRole("button", { name: "Save Changes" });
  expect(save).toHaveClass("bg-red-600"); // white text needs a dark background
  await user.click(save);

  await waitFor(() => expect(success).toHaveBeenCalledWith("Plan updated"));
  expect(error).not.toHaveBeenCalled();
  const put = fetchMock.mock.calls.find(([, init]) => init?.method === "PUT")!;
  expect(put[0]).toContain("/api/admin/update_plans/7");
  expect(JSON.parse(put[1]!.body as string).features).toEqual(["Fast, friendly support", "Priority listing"]);
});

test("a failed save shows the error and keeps the edits", async () => {
  putStatus = 500;
  const error = vi.spyOn(notify, "error");
  const user = await openEditor();
  await user.click(screen.getByRole("button", { name: "Save Changes" }));
  await waitFor(() => expect(error).toHaveBeenCalledWith("Could not save plan: db down"));
  expect(screen.getByLabelText("Feature 2")).toHaveValue("Video uploads");
});

test("deletes a plan with the admin token and closes its editor", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const success = vi.spyOn(notify, "success");
  const user = await openEditor();
  await user.click(screen.getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(success).toHaveBeenCalledWith("Plan deleted"));
  const del = fetchMock.mock.calls.find(([, init]) => init?.method === "DELETE")!;
  expect(del[0]).toContain("/api/admin/delete_plan/7");
  expect(del[1]!.headers).toMatchObject({ Authorization: "Bearer test" });
  expect(await screen.findByRole("button", { name: "Create Plan" })).toBeInTheDocument();
});

test("a failed delete shows the error", async () => {
  deleteStatus = 500;
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const error = vi.spyOn(notify, "error");
  const user = await openEditor();
  await user.click(screen.getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(error).toHaveBeenCalledWith("Could not delete plan: plan in use"));
});

async function openPricing() {
  const user = userEvent.setup();
  render(<DarkModeProvider><AdminPlansPage /></DarkModeProvider>);
  await user.click(screen.getByRole("button", { name: "Storage Pricing" }));
  return user;
}
const pricingPuts = () => fetchMock.mock.calls.filter(([, init]) => init?.method === "PUT");

test("storage pricing shows RWF, edits, saves in the stored unit and returns to view mode", async () => {
  const user = await openPricing();
  // Stored 2.99 is charged to customers as 2,990 RWF
  expect((await screen.findAllByText("RWF 2,990")).length).toBeGreaterThan(0);
  expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Edit Storage Pricing" }));
  expect(pricingPuts()).toHaveLength(0);
  const monthly = screen.getByLabelText("monthly price per GB (RWF)");
  expect(monthly).toHaveValue(2990);
  await user.clear(monthly);
  await user.type(monthly, "500");
  await user.click(screen.getByRole("button", { name: "Save Storage Pricing" }));

  expect(await screen.findByRole("button", { name: "Edit Storage Pricing" })).toBeInTheDocument();
  expect(JSON.parse(pricingPuts()[0][1]!.body as string)).toEqual({ price_per_gb_monthly: 0.5, price_per_gb_yearly: 29.99 });
  expect(screen.getAllByText("RWF 500").length).toBeGreaterThan(0);
});

test("storage pricing rejects amounts that cannot be stored, and cancel discards them", async () => {
  const warning = vi.spyOn(notify, "warning");
  const user = await openPricing();
  await screen.findAllByText("RWF 2,990");
  await user.click(screen.getByRole("button", { name: "Edit Storage Pricing" }));
  const monthly = screen.getByLabelText("monthly price per GB (RWF)");
  await user.clear(monthly);
  await user.type(monthly, "505");
  await user.click(screen.getByRole("button", { name: "Save Storage Pricing" }));
  expect(warning).toHaveBeenCalled();
  expect(pricingPuts()).toHaveLength(0);
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getAllByText("RWF 2,990").length).toBeGreaterThan(0);
});

test("storage pricing cannot be edited when it failed to load", async () => {
  pricingStatus = 500;
  await openPricing();
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load storage pricing");
  expect(screen.getByRole("button", { name: "Edit Storage Pricing" })).toBeDisabled();
});

test("plan prices are shown in RWF", async () => {
  await openEditor();
  expect(screen.getByLabelText("Feature 1")).toBeInTheDocument();
  expect(screen.getByText("Monthly Price (RWF)")).toBeInTheDocument();
  expect(screen.getByText(/RWF 100\/year|RWF 100/)).toBeInTheDocument();
  expect(document.body.textContent).not.toContain("$");
});
