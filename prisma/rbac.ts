/**
 * RBAC bootstrap shared by the seeds.
 *
 * Permissions and role definitions are platform configuration, not business
 * data: every deployment needs the same codes and the same default roles.
 */

import type { PrismaClient } from "@prisma/client";

export const PERMISSION_DEFS: { code: string; name: string; description: string }[] = [
  { code: "order:create", name: "Create Purchase Orders", description: "Create new purchase orders" },
  { code: "order:read", name: "View Orders", description: "View purchase orders" },
  { code: "order:approve", name: "Approve Orders", description: "Approve pending orders" },
  { code: "order:reject", name: "Reject Orders", description: "Reject orders" },
  { code: "order:cancel", name: "Cancel Orders", description: "Cancel existing orders" },
  { code: "product:create", name: "Create Products", description: "Add products to catalog" },
  { code: "product:read", name: "View Products", description: "View product catalog" },
  { code: "product:update", name: "Edit Products", description: "Edit product details" },
  { code: "product:delete", name: "Delete Products", description: "Remove products from catalog" },
  { code: "invoice:create", name: "Create Invoices", description: "Create invoices" },
  { code: "invoice:read", name: "View Invoices", description: "View invoices" },
  { code: "invoice:submit_eta", name: "Submit ETA", description: "Submit to Egyptian Tax Authority" },
  { code: "invoice:factor", name: "Factor Invoices", description: "Submit invoices for factoring" },
  { code: "user:create", name: "Create Users", description: "Add new users" },
  { code: "user:read", name: "View Users", description: "View user list" },
  { code: "user:update", name: "Edit Users", description: "Edit user details" },
  { code: "user:delete", name: "Delete Users", description: "Deactivate users" },
  { code: "lead:read", name: "View Leads", description: "View supplier leads" },
  { code: "lead:create", name: "Create Leads", description: "Add and acquire leads" },
  { code: "lead:update", name: "Edit Leads", description: "Edit supplier leads" },
  { code: "lead:delete", name: "Delete Leads", description: "Remove leads" },
  { code: "lead:enrich", name: "Enrich Leads", description: "Enrich leads with additional data" },
  { code: "lead:outreach", name: "Outreach Leads", description: "Send outreach messages" },
  { code: "lead:convert", name: "Convert Leads", description: "Convert leads to suppliers" },
  { code: "supplier:create", name: "Create Suppliers", description: "Add new suppliers" },
  { code: "supplier:read", name: "View Suppliers", description: "View supplier directory" },
  { code: "supplier:update", name: "Edit Suppliers", description: "Edit supplier details" },
  { code: "supplier:delete", name: "Delete Suppliers", description: "Remove suppliers" },
  { code: "admin:read", name: "View Admin Dashboard", description: "Access admin dashboard" },
  { code: "admin:manage_tenants", name: "Manage Tenants", description: "Create and manage tenants" },
  { code: "admin:override_authority", name: "Override Authority Matrix", description: "Override approval rules" },
  { code: "report:read", name: "View Reports", description: "Access reports and analytics" },
  { code: "shipping:create_trip", name: "Create Trips", description: "Create logistics trips" },
  { code: "shipping:read", name: "View Shipping", description: "View shipping data" },
  { code: "factoring:inquire", name: "Inquire Factoring", description: "Request factoring quotes" },
  { code: "factoring:fund", name: "Fund Invoices", description: "Fund factored invoices" },
  { code: "factoring:manage", name: "Manage Factoring", description: "Manage factoring facilities and partners" },
  { code: "admin:manage_platform", name: "Manage Platform", description: "Full platform administration access" },
  { code: "disputes:create", name: "Create Disputes", description: "Raise order disputes" },
  { code: "disputes:read", name: "View Disputes", description: "View dispute details" },
  { code: "disputes:resolve", name: "Resolve Disputes", description: "Resolve and close disputes" },
  { code: "compliance:kyc:read", name: "View KYC", description: "View KYC compliance status" },
  { code: "compliance:kyc:submit", name: "Submit KYC", description: "Submit KYC documents for verification" },
  { code: "order:update", name: "Update Orders", description: "Update order status" },
  { code: "order:confirm", name: "Confirm Orders", description: "Confirm order payment guarantee" },
  { code: "crm:read", name: "View CRM", description: "View CRM leads and contacts" },
  { code: "crm:write", name: "Manage CRM", description: "Create and update CRM leads" },
  { code: "fintech:read", name: "View Fintech", description: "View fintech facilities" },
  { code: "fintech:write", name: "Manage Fintech", description: "Manage fintech facilities and schedules" },
  { code: "disputes:update", name: "Update Disputes", description: "Update dispute status" },
  { code: "disputes:list", name: "List Disputes", description: "List all disputes" },
  { code: "factoring:approve_credit", name: "Approve Credit", description: "Approve factoring credit lines" },
  { code: "invoice:submit", name: "Submit Invoices", description: "Submit invoices for processing" },
  { code: "einvoice:ingest", name: "Ingest E-Invoices", description: "Ingest hotel e-invoice data for supplier list extraction" },
  { code: "price:compare", name: "Compare Prices", description: "Compare connected supplier prices against hotel historical prices" },
  { code: "consent:manage", name: "Manage Consent", description: "Manage data processing consent records for ingestion" },
  { code: "price:feed:write", name: "Supplier Price Feed Consent", description: "Supplier opt-in/out of connected price feeds" },
  { code: "price:feed:read", name: "View Supplier Price Feed Status", description: "View supplier price feed consent status" },
  { code: "integration:manage", name: "Manage Integrations", description: "Create and manage hotel PMS/ERP connectors" },
  { code: "audit:read", name: "Read Delegated Audit", description: "View the delegated-team audit surface for the caller's own organization" },
];

export const ROLE_DEFS: { name: string; isGlobal: boolean; permissions: string[] }[] = [
  { name: "Platform Admin", isGlobal: true, permissions: ["admin:read", "admin:manage_tenants", "admin:manage_platform", "admin:override_authority", "user:create", "user:read", "user:update", "user:delete", "report:read", "lead:read", "lead:create", "lead:update", "lead:delete", "lead:enrich", "lead:outreach", "lead:convert", "crm:read", "crm:write", "supplier:create", "supplier:read", "supplier:update", "supplier:delete", "order:create", "order:read", "order:approve", "order:reject", "order:cancel", "order:update", "order:confirm", "product:create", "product:read", "product:update", "product:delete", "invoice:create", "invoice:read", "invoice:submit_eta", "invoice:submit", "invoice:factor", "shipping:create_trip", "shipping:read", "factoring:inquire", "factoring:fund", "factoring:manage", "factoring:approve_credit", "fintech:read", "fintech:write", "disputes:create", "disputes:read", "disputes:update", "disputes:list", "disputes:resolve", "compliance:kyc:read", "compliance:kyc:submit"] },
  { name: "Owner", isGlobal: false, permissions: ["order:create", "order:read", "order:approve", "order:reject", "order:cancel", "order:update", "order:confirm", "product:create", "product:read", "product:update", "product:delete", "invoice:create", "invoice:read", "invoice:submit_eta", "invoice:submit", "invoice:factor", "user:create", "user:read", "user:update", "user:delete", "report:read", "shipping:create_trip", "shipping:read", "factoring:inquire", "factoring:fund", "factoring:approve_credit", "fintech:read", "fintech:write", "crm:read", "crm:write", "disputes:create", "disputes:read", "disputes:update", "disputes:list", "disputes:resolve", "compliance:kyc:read", "compliance:kyc:submit", "audit:read", "integration:manage"] },
  { name: "Hotel Manager", isGlobal: false, permissions: ["order:create", "order:read", "order:approve", "order:reject", "product:read", "invoice:read", "invoice:submit_eta", "user:read", "user:update", "report:read", "shipping:read", "factoring:inquire", "integration:manage"] },
  { name: "Department Head", isGlobal: false, permissions: ["order:create", "order:read", "order:approve", "product:read", "invoice:read", "user:read"] },
  { name: "Clerk", isGlobal: false, permissions: ["order:create", "order:read", "product:read", "invoice:read"] },
  { name: "Supplier Manager", isGlobal: false, permissions: ["order:read", "product:create", "product:read", "product:update", "invoice:create", "invoice:read", "user:read", "user:update", "report:read", "shipping:create_trip", "shipping:read"] },
  { name: "Factoring Agent", isGlobal: false, permissions: ["invoice:read", "invoice:factor", "factoring:inquire", "factoring:fund", "report:read"] },
  { name: "Logistics Coordinator", isGlobal: false, permissions: ["shipping:create_trip", "shipping:read", "order:read", "report:read"] },
];

/**
 * Creates the platform tenant, permission codes and default roles.
 * Idempotent. Returns the platform tenant and the roles keyed by name.
 */
export async function seedRbac(prisma: PrismaClient) {
  const platformTenant = await prisma.tenant.upsert({
    where: { slug: "platform" },
    update: {},
    create: {
      name: "Hotels Vendors Platform",
      slug: "platform",
      type: "PLATFORM",
      status: "ACTIVE",
      taxId: "000-000-000",
    },
  });

  for (const p of PERMISSION_DEFS) {
    await prisma.permission.upsert({ where: { code: p.code }, update: {}, create: p });
  }

  const roles: Record<string, { id: string; name: string }> = {};
  for (const r of ROLE_DEFS) {
    const role = await prisma.role.upsert({
      where: { tenantId_name: { tenantId: platformTenant.id, name: r.name } },
      update: {},
      create: { name: r.name, tenantId: platformTenant.id, isGlobal: r.isGlobal },
    });
    roles[r.name] = role;

    for (const code of r.permissions) {
      const perm = await prisma.permission.findUnique({ where: { code } });
      if (perm) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
          update: {},
          create: { roleId: role.id, permissionId: perm.id },
        });
      }
    }
  }

  return { platformTenant, roles };
}
