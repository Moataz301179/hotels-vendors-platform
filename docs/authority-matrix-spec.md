# Authority Matrix spec — current-state record

> Authored 2026-12-15 from verified repository state (HEAD `446b16a7`, local `main`).
> Describes the implemented order-governance engine. Invoice approval is **not**
> part of this engine; see §5.

## 1. Scope and entry point

`lib/auth/authority-matrix.ts#evaluateAuthority(orderId: string, ctx: AuthorityContext)`
is the only evaluation entry point. It is order-scoped.

```
AuthorityContext = { userId, userRole, tenantId, ipAddress?, userAgent? }
AuthorityEvaluationResult = {
  action: AuthorityAction, rule: AuthorityRule | null,
  routeToRole?, canProceed, requiresAction, smartFixes?, reason?,
  paymentGuaranteeRequired?, etaValidationRequired?
}
```

Evaluation steps: load the order with hotel/properties/creditFacilities,
supplier, invoices and approvals — all filtered by `tenantId` — then re-assess
hotel risk, then load active `AuthorityRule` rows (tenant-specific plus global
`tenantId: null`) matching order value, merge with built-ins by priority, and
evaluate.

## 2. Hard rules (G10)

`requiresPaymentGuarantee` and `requiresEtaValidation` are forced `true` for
every database rule during merge; a DB rule cannot disable them. No order may
reach `CONFIRMED`, `IN_TRANSIT` or `DELIVERED` without `paymentGuaranteed = true`.

## 3. Dimensions and rules

- `AuthorityRule` is database-driven: `tenantId`, `minValue`, `maxValue`,
  `priority`, `requiresDualSignOff`, `isActive`. Rule dimensions include hotel,
  role, order value threshold and supplier tier.
- Built-in rules are merged with DB rules; DB overrides built-in at equal
  priority. `evaluateAuthority` returns a routing role when escalation is due.
- `SmartFix` options generated on credit/risk block: deposit, high-risk
  factoring, split payment, auto limit extension.

## 4. Mutations, approvals and audit

- `OrderApproval` records `action` from `ApprovalAction`: `SUBMITTED`,
  `APPROVED`, `REJECTED`, `ESCALATED`, `AUTO_APPROVED`, `ADMIN_OVERRIDE`, with
  optional `reason`, `beforeState`, `afterState`.
- Admin override: two distinct users with `platformRole === ADMIN` or
  `canOverride`, a reason of at least 20 characters, a row-locked transaction,
  two `OrderApproval` rows, and one `AuditLog` row carrying `before` and `after`
  snapshots including `status`, `paymentGuaranteed` and `paymentGuaranteeMethod`.
- Rejections are logged with actor, timestamp, reason code and order snapshot.
- `AuditLog` fields: `entityName`, `entityId`, `actionType`, `actorId`,
  `actorRole`, `tenantId`, `changes` (JSON), tamper-evident `hash`/
  `previousHash`, indexed by `(tenantId, entityName, entityId)`.

## 5. What is NOT governed here

- **Invoices have no approval workflow.** `InvoiceStatus` is
  `DRAFT | ISSUED | SUBMITTED | VALIDATED | DISPUTED | CREDIT_NOTE`; there is no
  `APPROVED` state and no `invoice:approve` permission. Invoice-related
  permissions are `create/read/submit/submit_eta/update/factor`.
- Invoice "approval" in the market sense (FutureLog-style approval trees) does
  not exist in this codebase. Creating it would require new product decisions:
  approver role, value thresholds, interaction with ETA submission and with
  external-funder factoring eligibility. Those decisions are owner-level and
  are not invented in code.
- The read-only HOVIN invoice-status slice therefore reports **facts only**:
  invoice ETA/payment status plus the linked order's recorded approval chain and
  audit trail. It exposes no approval action and no money movement.
