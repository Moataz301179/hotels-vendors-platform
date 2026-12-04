# Frames Key — Placeholder Zones

All visible numeric/value elements are placeholders bound to runtime artifact fields. No hardcoded values.

## `frame-1-inputs.png` — Inputs / المدخلات

| Zone | Placeholder | Artifact/runtime field | Notes |
|---|---|---|---|
| Demand context card | `{{meta.hotels}} · {{meta.skus}} · {{meta.periods}}` | `meta.hotels`, `meta.skus`, `meta.periods` | Opening context counts |
| Demand column | Demand rows | `artifact.allocation[]` (abstracted) | Buyer-safe category/SKU/qty/period abstraction only; no supplier identity |
| Constraint rail | Budget/credit/lead/consolidation/refusal | Derived from allocation + diagnostics/blocker contract | Plain reasons, no engine internals |
| Offers column | Verified supplier cards | `artifact.allocation[].offer_id` abstracted as “Verified supplier” | No supplier names, prices, or economics |

## `frame-2-certificate.png` — Proof / الدليل

| Zone | Placeholder | Artifact/runtime field | Notes |
|---|---|---|---|
| Plan cost | `{{artifact.objective_egp}}` | `artifact.objective_egp` | Primary cost figure |
| Certificate verdict | `{{artifact.certificate.verdict}}` | `artifact.certificate.verdict` | PASS/FAIL mapped to buyer-safe label |
| Violations | `{{artifact.certificate.violation_count}}` | `artifact.certificate.violation_count` | Integer |
| Gap marker | `{{certificate.gap_display}}` | `artifact.certificate.gap` | Runtime-formatted display; never hardcoded percent text |
| Proof strip detail | `{{artifact.certificate.bound_p}}` | `artifact.certificate.bound_p` | Secondary detail |
| Integrity | `objective_match/claimed/recomputed` | `artifact.certificate.objective_match`, `objective_claimed_p`, `objective_recomputed_p` | Detail/check only |

## `frame-3-approval.png` — Approval & Audit / الاعتماد والسجل

| Zone | Placeholder | Artifact/runtime field | Notes |
|---|---|---|---|
| Exact summary status | `{{artifact.status}}` | `artifact.status` | Buyer-safe status label |
| Exact summary cost | `{{artifact.objective_egp}}` | `artifact.objective_egp` | Same value as proof |
| Exact summary verdict | `{{artifact.certificate.verdict}}` | `artifact.certificate.verdict` | Same value as proof |
| Exact summary gap | `{{certificate.gap}}` | `artifact.certificate.gap` | Runtime formatted |
| Exact summary violations | `{{artifact.certificate.violation_count}}` | `artifact.certificate.violation_count` | Integer |
| Approver | `{{approval.approver_name}}` | Runtime approval input | Named human; never auto-approved |
| Audit entries | `{{event}}`, `{{artifact.certificate.verdict}}`, `{{approval.decision}}`, `{{artifactHash_short}}` | Artifact + runtime audit contract | Append-only; hash shortened for display |
