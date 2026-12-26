import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { navigationForRole } from "@/lib/dashboard/role-navigation";

/* The owner asked, correctly, whether the administrator desk could show how
   many orders exist, retrieve an order with its dates, see returns, follow an
   order's progress, and read the status of any account. It could not: the desk
   exposed money and governance only, and the order surface was not in the
   administrator's navigation at all. These contracts keep the new operations
   view honest and inside the tenant boundary. */

const service = readFileSync("lib/admin/operations.ts", "utf8");
const route = readFileSync("app/api/v2/admin/operations/route.ts", "utf8");
const detail = readFileSync("app/api/v2/orders/[orderId]/route.ts", "utf8");
const console_ = readFileSync("components/v2/admin-operations-console.tsx", "utf8");
const center = readFileSync("components/v2/admin-command-center.tsx", "utf8");

function hrefs(role: string) {
  return navigationForRole(role).flatMap((group) => group.items.map((item) => item.href));
}

describe("administrator operations API", () => {
  it("is administrator-only, checked on the server", () => {
    expect(route).toContain('actor.platformRole !== "ADMIN"');
    expect(route).toContain('error: "ADMIN_REQUIRED"');
    expect(route).toContain("status: 401");
    expect(route).toContain("status: 403");
  });

  it("never returns private commercial detail to a cached response", () => {
    expect(route).toContain('"Cache-Control": "private, no-store"');
  });

  it("serves the four questions plus the tracking view", () => {
    for (const view of ["monitor", "summary", "orders", "returns", "users", "activity"]) {
      expect(route).toContain(`view === "${view}"`);
    }
  });
});

describe("cross-tenant reads stay inside the managed set", () => {
  it("resolves scope from managedHotelTenants, not from client input", () => {
    expect(service).toContain("managedHotelTenants");
    expect(service).toContain("export async function operationsScope");
    // Every order/return query is filtered by the resolved tenant ids.
    const scopedReads = service.match(/tenantId: \{ in: scope\.tenantIds \}/g) ?? [];
    expect(scopedReads.length).toBeGreaterThanOrEqual(3);
    // A request parameter must never become a tenant filter.
    expect(service).not.toMatch(/searchParams/);
  });

  it("refuses an actor whose tenant is not a platform tenant", () => {
    expect(service).toContain("if (!tenants) return null;");
    expect(route).toContain("PLATFORM_TENANT_REQUIRED");
  });

  it("lets the administrator open order detail only through the same managed set", () => {
    expect(detail).toContain("managedHotelTenants(user.tenantId)");
    expect(detail).toContain("tenantId: { in: managed.map((tenant) => tenant.id) }");
    // The supplier branch must stay separate: an admin read must not inherit it.
    expect(detail).toContain("scope = { supplierId: user.supplierId || '__unassigned__' }");
  });

  it("filters only on real enum members", () => {
    expect(service).toContain("Object.values(OrderStatus) as string[]");
    expect(service).toContain("Object.values(UserStatus) as string[]");
    expect(service).not.toContain("as never");
  });
});

describe("the desk answers the owner's five questions", () => {
  it("monitors the network state the owner asked for", () => {
    expect(console_).toContain("Orders on record");
    expect(console_).toContain("monitor.orders.total");
    expect(console_).toContain("Waiting for a person");
    for (const label of ["Approvals waiting", "Listings to review", "Suppliers to verify", "Returns open", "ETA failures", "Accounts to approve", "Suppliers", "Live listings", "Open requests"]) {
      expect(console_).toContain(label);
    }
  });

  it("retrieves an order with its dates and full detail", () => {
    expect(console_).toContain("<OrderDrawer");
    expect(console_).toContain("Open full order detail");
    expect(console_).toContain("order.createdAt");
    expect(console_).toContain("order.estimatedDelivery");
  });

  it("lists returns with reason, quantity, amount and resolution", () => {
    expect(console_).toContain("No return requests on record.");
    expect(console_).toContain("row.requestedQty");
    expect(console_).toContain("row.resolvedAt");
  });

  it("follows an order through its recorded events", () => {
    expect(console_).toContain("view=activity");
    expect(console_).toContain("No audit events recorded for this order yet.");
    expect(console_).toContain("activity.receipts");
  });

  it("shows the state of every account", () => {
    expect(console_).toContain("Last active");
    expect(console_).toContain("user.lastActive");
    expect(console_).toContain("email unverified");
  });

  it("states the empty case instead of showing invented figures", () => {
    expect(console_).toContain("No orders match this view.");
    expect(console_).toContain("No accounts match this view.");
    expect(console_).not.toMatch(/Math\.random|lorem ipsum/i);
  });
});

describe("discoverability", () => {
  it("puts operations in the administrator navigation", () => {
    expect(hrefs("ADMIN")).toContain("/admin?mode=operations");
  });

  it("opens on operations and keeps every other mode reachable", () => {
    expect(center).toContain("id: 'operations'");
    expect(center).toContain('requestedMode as WorkspaceMode : \'operations\'');
    for (const mode of ["health", "trust", "catalogue", "register", "governance"]) {
      expect(center).toContain(`mode === '${mode}'`);
    }
  });
});
