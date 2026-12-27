# Owner intent — recorded once

Everything below was stated by the owner across 2026-12-25 → 2026-12-27. It is
recorded here so it does not have to be repeated. Anything marked **default**
is a decision I proposed and am acting on; veto it explicitly and it changes.

## 1. Who the product serves

| Role | Mobile (HOVIN) | Web |
|---|---|---|
| Hotel | Receiving, orders, quotes, requests | Full procurement, invoices, payables, funding, connections |
| Supplier | Requests, quantities, tracking | Catalogue, stock, invoices, ETA records, funding |
| Administrator | Network desk: monitor, alerts, exceptions | Full desk: operations, autonomy, suppliers, governance, audit |
| Carrier | — | Carrier desk |
| Funder | — | Funder desk |

Rule: an administrator is **not** handed off to a browser for every tab. Only
carrier and funder accounts use the desk handoff.

## 2. Verification and authority

- Supplier verification is performed by **tools against evidence** — tax
  identity, registration, legal name, the supplier's own website, contact
  domain, documents. Not by an administrator clicking approve.
- An uncertain check **escalates**; it never passes as verified.
- The administrator keeps authority: **suspend, reinstate, remove**, each with a
  written reason and an audit entry. Reinstating can never mark an account
  verified.

## 3. Records and assurance

- Every account — company, hotel, supplier — can review, recall and **export**
  its own history.
- Exports carry `previousHash` and `hash` so an auditor can recompute the chain
  rather than trust the file.
- Administrator audit is broader but still tenant-scoped; there is no
  "export everything" path.

## 4. Autonomy (owner direction: no operating team)

- The machine decides inside written limits and escalates only what falls
  outside them.
- Catalogue: publish when supplier verified + active, image present, source
  page on the supplier's own domain, no duplicate SKU.
- Returns: credit automatically up to **5 units / 2,500 EGP** on a delivered
  order.
- Every decision is audited with the rule that fired; escalated records are
  never touched.
- **Not yet enabled:** running unattended on a schedule.

## 5. Autopilot (default — implemented 2026-12-27)

Watches records and raises what passes a threshold. Reports only; a person acts.

| Condition | Severity |
|---|---|
| Order waiting at approval > 24h | critical |
| E-invoicing submission FAILED (dead letter) | critical |
| Delivery past its committed time | critical |
| Return unresolved > 72h | warning |
| Supplier listing waiting > 48h | warning |
| Supplier not verified > 72h | warning |
| Account awaiting approval > 24h | warning |

**Not yet enabled:** scheduled execution and out-of-app notification.

## 6. Accounting and compliance

- ETA e-invoicing is mandatory; failures are a compliance defect, not a warning.
- Platform fee is deducted **before** the factoring partner fee; the hub is paid
  first.
- Factoring through the platform is **non-recourse**; the supplier carries no
  default risk.
- No order advances to confirmed/in-transit/delivered without a payment
  guarantee recorded.

## 7. Numbers

- No invented figures. A number shown to a customer either comes from a record
  or comes from a published, checkable artifact (e.g.
  `/proof/solver-demo-run.json`).
- The solver is **exact**: bounded input pool, proved optimal, gap 0, certificate
  published. It is not a demonstration.

## 8. Design

- Operational surfaces share one vocabulary (`components/ops/primitives.tsx`):
  one header, numbered and ordered rows, stated counts, two empty states,
  status never carried by colour alone.
- New invented structure fails the build (`scripts/guard-surfaces.mjs`).
- The homepage spine is **approved** and must not be reordered:
  hero → systems strip → HOVIN → solver → cost → governance → help line → finale.
- Colour requires explicit owner approval; tokens only otherwise.

## 9. Open decisions (mine to propose, yours to settle)

| Item | Default I am acting on | Veto |
|---|---|---|
| In-app assistant vs Ana | Restore the floating assistant; Ana stays the WhatsApp channel | say "Ana only" |
| Autopilot scheduling | Off until the alert thresholds are agreed | say "schedule it" |
| Supplier self-service view of own verification evidence | Read-only, shown in the supplier workspace | say "admin only" |
