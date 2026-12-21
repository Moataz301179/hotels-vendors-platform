---
name: hv-adaptive-audit-loop
description: Reusable audit + market-opportunity loop for HotelsVendors/HOVIN. Runs after any material change; spawns read-only auditor sub-agents with adversarial discipline; gates progress on findings severity; also scouts B2B procurement, hospitality, financing and AI gaps in the Egyptian market and maps each to the existing code surface (cart, checkout, credit line, autopilot, solver, inventory, cashflow) with concrete effort estimates. Never merges without a green audit.
---

# HV adaptive audit + opportunity loop

## Purpose

This skill is the **gate**, not an optional review. Every material code or plan change runs through it before it can claim done. It exists because the PR #152 adversarial audit caught real defects that the sandbox "12/12 pass" missed: sandbox scenarios exercised self-seeded state instead of production paths, and the credit reservation was never written. The loop exists so this class of failure is machine-caught, not memory-caught.

It also carries the **market scout** mandate: identify gaps in B2B procurement, hospitality operations, financing and AI-driven intelligence; measure them against the Egyptian market; map each gap to the existing code surface with an effort estimate so the owner can prioritise value, not just correctness.

## When to run (triggers)

1. After any commit on a feature branch that touches `lib/`, `app/api/`, `mobile/src/api/`, or `prisma/schema.prisma`.
2. After any merge to `main`, before the release step is invoked.
3. On owner request ("audit cart", "audit credit", "audit autopilot", "audit checkout").

## Disciplines it must follow

1. Read `AGENTS.md`, `.agents/skills/hv-project-memory/SKILL.md`, and `.agents/skills/hv-system-auditor/SKILL.md` before any analysis.
2. Identify current source state (`git status --short --branch`, `git log -1`) and the exact diff under review.
3. Every auditor sub-agent spawned in the loop must be **read-only** (never fixes what it audits).
4. Findings use the auditor skill's format: MODULE / WALKTHROUGH / WORKS (file:line) / WRONG (file:line + severity) / QUALITY DEFICIENCY.
5. CRITICAL = blocking. HIGH = must fix before merge. MEDIUM = recorded in the plan file for the next package. LOW = noted, not blocking.

## Hard rules the loop enforces (learned from PR #152)

1. **Production path rule** — any "verified X" claim must exercise the real code path (route handler or domain service invoked through a wired caller), not self-seeded state or raw `prisma.*.create()` in a test script. Sandbox scenarios that bypass routes are treated as **untested**.
2. **Reservation rule** — any claim "credit is restored/reduced/held" must trace through a real reservation write, not a mock of one.
3. **Enforcement test rule** — a grep/contract test that uses a hand-curated file list without an actual `walk()` sweep is not enforcement.
4. **Comment vs code rule** — inline comments claiming enforcement ("ACTIVE only", "blocked if X") are verified against the actual code; if the code doesn't implement, that is a HIGH finding.
5. **Advisory-lock consistency** — same logical resource must use a single key derivation; if two routes hold different hash derivations for the same order/credit row, that is a finding.
6. **No loop-stuck rule** — if a CI run for the current SHA is not discoverable on the branch's PR checks, report the SHA and status explicitly instead of polling. Never wait on a name that is not surfaced.

## Loop stages

### 1. Scope

Derive from `git diff <base>...HEAD` the affected surfaces, grouped into the five pillars: (A) procurement flow — RFQ → quote → checkout → cart → PO → delivery, (B) financing — credit line, guarantee, funding referral, schedule/waterfall, funder sync, (C) inventory/cashflow — par levels, wastage, autopilot detection, (D) mobile/HOVIN — receiving, cart, funding-task, offline outbox, (E) AI/intelligence — assistant, solver, forecast, autopilot signals.

### 2. Audit

Spawn one read-only auditor sub-agent per affected module with an adversarial brief, per `hv-system-auditor` discipline. Briefs must ask for file:line evidence and explicitly instruct the auditor to verify the hard rules above (production path, reservation, enforcement test, comment-vs-code, lock consistency).

### 3. Triage

Classify findings. CRITICAL/HIGH block progress. MEDIUM become entries in `docs/plans/2026-12-21-bounded-pillar-work-sequence.md` for the next package. LOW are noted and not blocking.

### 4. Fix

Fix CRITICAL/HIGH findings in a scoped commit on the current branch (never directly on main), re-run the full gate suite (tsc, targeted lint, full vitest, production-path sandbox where relevant).

### 5. Opportunity scout (parallel)

While fixing, spawn one read-only scout sub-agent per area the owner names (default: procurement, hospitality operations, financing, intelligence) to:
- enumerate current gaps (using the same matrix from stage 1),
- suggest market-fit solutions for Egyptian hotels/suppliers/funders with a revenue lever, an effort estimate and the exact code surface it builds on,
- flag conflicts with the anonymity/money boundary (`WIRING.md`) rather than pretending they don't exist.

### 6. Evidence

Produce the report: findings status table, fixed items with commit SHAs, remaining MEDIUM/LOW, test matrix, and whether each affected surface now uses a production path. Post this to the PR so the owner can read, not just infer.

## Market-scout brief (built-in, not optional)

The loop must always answer, for the Egyptian market:
- **Procurement**: what B2B commerce basics are missing? (cart persistence across logins, RFQ → PO → checkout link to credit, order tracking, previously-ordered-items surfacing, supplier stock upload → RFQ bridge).
- **Hospitality**: what operational workflows are still paper-based? (PAR, wastage, temp logs, receiving evidence).
- **Financing**: what cashflow products exist in the codebase but are unrouted? (schedule engine, waterfall allocation, sync contract).
- **AI**: what signals are possible from real ledger data? (autopilot alerts, demand aggregation, weekly price map).

Each finding must name the Egyptian market impact and the exact code surface it would build from. No fabricated market data. No invented revenue claims. Every suggestion carries an effort estimate and a file map.

## Non-negotiable rules

1. Never call done while a CRITICAL is open.
2. Never merge without a green audit on the current SHA.
3. Never exercise a sandbox scenario that bypasses a route handler.
4. Never claim value without naming the code surface it comes from.
5. Never spawn an auditor that touches the working tree.
6. Never poll a CI run that is not discoverable — report the SHA instead.
