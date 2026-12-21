import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
  existingActor: vi.fn(),
  onboardingActor: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: m.auth,
  currentUser: m.currentUser,
}));
vi.mock("@/lib/v2-auth", () => ({
  getExistingOnboardingActor: m.existingActor,
  getOnboardingActor: m.onboardingActor,
}));

import { POST } from "@/app/api/v2/auth/workspace/route";

const request = (body: unknown) => new Request("http://localhost/api/v2/auth/workspace", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

const clerkUser = (platformRole?: string) => ({
  primaryEmailAddressId: "primary",
  emailAddresses: [{ id: "primary", emailAddress: "buyer@example.com", verification: { status: "verified" } }],
  unsafeMetadata: platformRole ? { platformRole } : {},
});

beforeEach(() => {
  m.auth.mockResolvedValue({ userId: "clerk-a" });
  m.currentUser.mockResolvedValue(clerkUser("HOTEL"));
  m.existingActor.mockResolvedValue({ status: "ACTIVE", platformRole: "HOTEL" });
  m.onboardingActor.mockResolvedValue(null);
});

afterEach(() => vi.resetAllMocks());

describe("authenticated workspace opening boundary", () => {
  it("opens only an existing workspace matching the signup-bound role", async () => {
    const response = await POST(request({ role: "HOTEL" }));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ href: "/dashboard" });
    expect(m.existingActor).toHaveBeenCalledWith("HOTEL");
    expect(m.onboardingActor).not.toHaveBeenCalled();
  });

  it("refuses a session with no role recorded at signup", async () => {
    m.currentUser.mockResolvedValue(clerkUser());
    const response = await POST(request({ role: "HOTEL" }));
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({ error: "ROLE_NOT_BOUND_AT_SIGNUP" });
  });

  it("refuses a post-auth role switch", async () => {
    const response = await POST(request({ role: "SUPPLIER" }));
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ error: "ROLE_MISMATCH" });
  });

  it("never provisions a missing workspace", async () => {
    m.existingActor.mockResolvedValue(null);
    const response = await POST(request({ role: "HOTEL" }));
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({ error: "WORKSPACE_NOT_PROVISIONED" });
    expect(m.onboardingActor).not.toHaveBeenCalled();
  });

  it("opens the existing dashboard for a bound non-public role instead of treating it as a hotel conflict", async () => {
    m.currentUser.mockResolvedValue(clerkUser("ADMIN"));
    m.existingActor.mockResolvedValue({ status: "ACTIVE", platformRole: "ADMIN" });
    const response = await POST(request({ role: "HOTEL" }));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ href: "/dashboard", platformRole: "ADMIN", existingWorkspace: true });
    expect(m.onboardingActor).not.toHaveBeenCalled();
  });

  it("does not treat a public signup role as bound when the only matching identity belongs to another Clerk subject", async () => {
    m.currentUser.mockResolvedValue(clerkUser("HOTEL"));
    m.existingActor.mockResolvedValue(null);
    const response = await POST(request({ role: "HOTEL" }));
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({ error: "WORKSPACE_NOT_PROVISIONED" });
  });

  it("requires Clerk authentication", async () => {
    m.auth.mockResolvedValue({ userId: null });
    const response = await POST(request({ role: "HOTEL" }));
    expect(response.status).toBe(401);
  });
});
