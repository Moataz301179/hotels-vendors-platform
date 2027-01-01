# DECISIONS — HotelsVendors + HOVIN

Locked decisions. Add-only log: record date, decision, and rule. Never silently reverse a decision — supersede it with a new dated entry.

## 2026-11-19: Arabic = Option A, Human Translation + Glossary, No AI-only. Font = Plus Jakarta Sans. WhatsApp = HV only, Onboarding + Support + Notifications, never ordering.

- **Arabic Translation = Option A: Professional Human Translation + Glossary.** No AI-only translation. No Option B / C for HV.
- T&Cs, Violations, ETA, Funding, Temp alerts, Onboarding consent = Human translation only, never AI-only.
- General UI = Human translation with locked glossary (`ar-glossary.json`), no AI draft without human review.
- Glossary terms are locked — no invented synonyms. If a term is not in the glossary, stop and ask a human.
- **Font = Plus Jakarta Sans** — headings + body, everywhere. No Archivo, no Source Sans 3.
- **WhatsApp = HV only** — Onboarding + Support + Notifications only. Never ordering, bidding, GRN, or payment via WhatsApp.

## 2026-12-31: ADR-0002 accepted — procurement decision plane implemented additively

- **Accepted:** the four-level solver-led procurement decision plane (L0 directive → L1 category allocations → L2 weekly schedules → L3 execution lines) with separated authorities: solver agent proposes only (`planning:propose`), auditor verifies only (`planning:verify`), hotel purchasing supervises (`planning:supervise`), finance approves directive and schedule (`planning:approve_directive`, `planning:approve_schedule`).
- **Rules kept:** child artefacts never exceed their parent budget/tolerance; hashes chain to the parent hash; `CONFIRMED`/`IN_TRANSIT`/`DELIVERED` lines are immutable (changes via change requests); approval requires a VERIFIED verdict and four-eyes (`actorId !== createdById`); execution is bound to an approved schedule version with an idempotency key.
- **Schema:** additive migration `20261231200000_procurement_decision_plane` only — no drops/renames of existing tables. Must be rehearsed on a disposable local/Neon branch before production deploy.
- **No bypass:** Authority Matrix, payment guarantee gate, tenant isolation and RBAC gates unchanged.
