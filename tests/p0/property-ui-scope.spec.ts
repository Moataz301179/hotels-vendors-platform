import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  groupPlan: vi.fn(),
  loadPilotScorecard: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ requireActorRole: mocks.actor }));
vi.mock("@/lib/requirements/group", () => ({ groupPlan: mocks.groupPlan }));
vi.mock("@/lib/pilot/weekly", () => ({ loadPilotScorecard: mocks.loadPilotScorecard }));
vi.mock("@/components/v2/property-manager", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/v2/property-manager")>();
  const react = await import("react");
  return {
    ...actual,
    PropertyManager: () => react.createElement("div", { "data-testid": "property-manager" }),
  };
});

import PropertiesPage from "@/app/(app)/properties/page";
import { propertyManagerErrorText } from "@/components/v2/property-manager";

const group = {
  from: "2026-12-30",
  through: "2027-01-05",
  properties: [],
  totals: { properties: 0, rows: 0, fund: 0, defer: 0, flag: 0, spendByCurrency: {} },
};

async function renderFor(actor: Record<string, unknown>) {
  mocks.actor.mockResolvedValue(actor);
  const element = await PropertiesPage();
  return renderToStaticMarkup(element as React.ReactElement);
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.groupPlan.mockResolvedValue(group);
  mocks.loadPilotScorecard.mockResolvedValue({ properties: [], verdict: null });
});

describe("properties page property-manager visibility", () => {
  it("does not offer the add-property form to an unbound non-group HOTEL actor and shows the binding message", async () => {
    const html = await renderFor({ platformRole: "HOTEL", hotelId: null, role: "CLERK" });
    expect(html).not.toContain('data-testid="property-manager"');
    expect(html).toContain('data-testid="property-scope-required"');
    expect(html).toContain("Your account is not bound to a property");
  });

  it.each([
    { label: "bound clerk", actor: { platformRole: "HOTEL", hotelId: "hotel-1", role: "CLERK" } },
    { label: "unbound owner", actor: { platformRole: "HOTEL", hotelId: null, role: "OWNER" } },
    { label: "unbound regional GM", actor: { platformRole: "HOTEL", hotelId: null, role: "REGIONAL_GM" } },
  ])("offers the property manager to $label", async ({ actor }) => {
    const html = await renderFor(actor);
    expect(html).toContain('data-testid="property-manager"');
    expect(html).not.toContain('data-testid="property-scope-required"');
  });

  it("keeps the existing ADMIN behavior: no property manager and no binding message", async () => {
    const html = await renderFor({ platformRole: "ADMIN", hotelId: null, role: "OWNER" });
    expect(html).not.toContain('data-testid="property-manager"');
    expect(html).not.toContain('data-testid="property-scope-required"');
  });
});

describe("property manager error text", () => {
  it("maps PROPERTY_SCOPE_REQUIRED to a clear binding message", () => {
    const text = propertyManagerErrorText("PROPERTY_SCOPE_REQUIRED", undefined);
    expect(text).toBe("Your account is not bound to a property. Ask an administrator to link your account to a property.");
    expect(text).not.toContain("PROPERTY_SCOPE_REQUIRED");
  });

  it("maps zero and multiple hotel-profile conflicts to actionable copy", () => {
    expect(propertyManagerErrorText("HOTEL_PROFILE_REQUIRED", undefined)).toBe("No active hotel profile is available for this account. Complete or relink the organisation profile first.");
    expect(propertyManagerErrorText("HOTEL_PROFILE_AMBIGUOUS", undefined)).toBe("Multiple active hotel profiles exist for this organisation. Bind your account to a specific hotel or ask an administrator to resolve the duplicate profiles.");
  });

  it("preserves the existing error mappings", () => {
    expect(propertyManagerErrorText("INVALID_PROPERTY_INPUT", undefined, [{ message: "Name is required." }])).toBe("Name is required.");
    expect(propertyManagerErrorText("ORDER_CREATE_PERMISSION_REQUIRED", undefined)).toBe("Your role cannot add properties. Ask an owner or manager.");
    expect(propertyManagerErrorText("UNKNOWN_CODE", "Server message")).toBe("Server message");
  });
});
