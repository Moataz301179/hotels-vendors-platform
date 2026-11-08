# P0 — Production Clerk identity → database user mapping

**Status:** READ-ONLY ANALYSIS. No production record was created, modified or rebound.
**Date:** 2026-11-08
**Method:** live read of the production Clerk API (`sk_live_…`, via PM2 env) and the production
Neon database (`-p 5432`; port 5433 is firewalled from the VPS). Emails are redacted
`first3..last2@domain` so rows are distinguishable without exposing full addresses.

---

## 1. Sources

| Source | Result |
|---|---|
| Production Clerk instance | **7** identities |
| Production database `User` rows | **20** (18 `ACTIVE`, 2 `PENDING_VERIFICATION`) |
| DB rows with a `clerkUserId` binding | **7** |
| …of which bind to the **production** Clerk instance | **2** |
| …of which bind to a **different (E2E/test) Clerk instance** | **5** |

**Key finding:** five production user rows carry Clerk subject IDs that do not exist in the
production Clerk instance. They were bound during isolated E2E provisioning and can never
authenticate in production.

---

## 2. Production Clerk identities

| # | Clerk subject | Email | Clerk metadata role |
|---|---|---|---|
| C1 | `user_3LpTJiWvcUTkefM5dNwGfZwO4Nj` | `moz..uk@gmail.com` | `HOTEL` |
| C2 | `user_3KqBk22mMbeAKcRsYT86zbpfgOY` | `moh..36@gmail.com` | `SUPPLIER` |
| C3 | `user_3KRSasqxTyjTPb2B37Jv6Exfa2s` | `moz..aw@gmail.com` | — |
| C4 | `user_3KMNjc1wgVSM33q4sbA8mgAY5Iq` | `hot..le@gmail.com` | — |
| C5 | `user_3KMG9OFRnfWB9HjJIxNvxE4Rx2F` | `bus..an@gmail.com` | — |
| C6 | `user_3KKzJQ3IPM5evb2YQlwJHPkEysl` | `pss..ia@gmail.com` | — |
| C7 | `user_3KKbFVjalMQ5SL0XKWwfFzkeHjH` | `moa..eo@hotelsvendors.com` | — |

---

## 3. Case A — pending verification (2 identities)

These resolve to a real DB row but `User.status = PENDING_VERIFICATION`.
`lib/v2-auth.ts` returns `null`, `/auth/continue` sends them back to `/login`.

| Clerk identity | DB tenant | DB role | DB `clerkUserId` | Binding |
|---|---|---|---|---|
| **C1** `moz..uk@gmail.com` | Mozi's Workspace | `HOTEL_USER` | `user_3LpTJiWvcUTkefM5dNwGfZwO4Nj` | ✅ matches Clerk |
| **C2** `moh..36@gmail.com` | Mohamed's Workspace | `SUPPLIER_USER` | _(null)_ | not bound |

**Resolution path (requires an operator decision, not application code):**
- Decide whether each organization is genuinely approved.
  - If **yes** → set `User.status = 'ACTIVE'` through a governed admin action, and for C2 bind the
    Clerk subject in the same transaction.
  - If **no** → leave pending; the user sees the explicit "account not yet activated" state instead
    of a login loop.
- These are **not** identity-merge cases. C1 and C2 are different people in different tenants.

---

## 4. Case B — subject mismatch / unbound elevated account (2 identities)

| Clerk identity | DB row | DB `clerkUserId` | Problem |
|---|---|---|---|
| **C6** `pss..ia@gmail.com` | `Hotels Vendors Platform` / `Platform Admin` | _(null)_ | Elevated account is **unbound**. `getActorInternal` deliberately refuses to auto-bind a non-HOTEL/SUPPLIER role, so sign-in loops. |
| **C7** `moa..eo@hotelsvendors.com` | `HV E2E Funder Workspace` / `FACTORING_USER` | `user_3LZqdbJ6Q2fmUydH4oBAiE4T4CG` | DB row is bound to a **subject from the E2E Clerk instance**, not to C7. |

**Resolution path:**
- **C6** — explicit administrator provisioning: bind `user_3KKzJQ3IPM5evb2YQlwJHPkEysl` to the
  existing `Platform Admin` row, or create a dedicated platform-administrator identity. Never
  auto-bind by email.
- **C7** — decide which identity truly owns the `HV E2E Funder Workspace` tenant:
  - If the workspace is **test data**, it should not exist in production at all.
  - If it is a **real funder**, the row must be re-bound to the production subject through a
    governed admin action, and the stale E2E subject cleared.
  - Do **not** silently overwrite the existing `clerkUserId`; that would hand the tenant to
    whoever controls the email.

---

## 5. Working identities (3)

| Clerk identity | DB tenant | DB role | Notes |
|---|---|---|---|
| **C3** `moz..aw@gmail.com` | Moataz's Workspace | `HOTEL_USER` | Subject matches; active |
| **C4** `hot..le@gmail.com` | hotelsvendors.mobile's Workspace | `HOTEL_USER` | Unbound but `HOTEL` + verified → binds on first sign-in |
| **C5** `bus..an@gmail.com` | HotelsVendors Workspace | `HOTEL_USER` | Unbound but `HOTEL` + verified → binds on first sign-in |

---

## 6. Orphaned production bindings (no matching production Clerk identity)

These rows reference subjects from another Clerk instance. They cannot sign in, and they block
the corresponding email from binding to a real identity.

| DB email | Platform role | Tenant | Bound subject |
|---|---|---|---|
| `hot..rs@gmail.com` | HOTEL | Moataz's Workspace | `user_3LZqKr4EahbZGLlMRl1TxXgHXL2` |
| `moz..tt@gmail.com` | SHIPPING | HV E2E Carrier Workspace | `user_3LZqYgVFtNwSoorTCi08oJc0Xr2` |
| `moa..eo@hotelsvendors.com` | FACTORING | HV E2E Funder Workspace | `user_3LZqdbJ6Q2fmUydH4oBAiE4T4CG` |
| `ree..em@hotelsvendors.com` | ADMIN | HV E2E Admin Workspace | `user_3LZqiNjJaXy5PakA993KJa3EOLe` |
| `sup..rt@hotelsvendors.com` | SUPPLIER | HV E2E Supplier Workspace | `user_3LcgFkhvinENKqMtffsWiebCN5f` |

**Consequence:** the carrier, funder and administrator workspaces have **no signable production
account**. This is the same root cause as the empty dashboards reported for those roles.

**Note:** the earlier note (`p0-production-auth-root-cause-2026-11-08.md`) described C4 as a
subject mismatch. The live read shows C4's DB row is unbound and will auto-bind as a `HOTEL`
identity; the mismatch case is **C7**, not C4. This document supersedes that line.

---

## 7. Requested decision

Production Clerk repair is **not approved**. The following choices are required before any write:

1. **C1 / C2** — approve or reject each pending organization.
2. **C6** — confirm which identity should hold platform administration, and authorise an explicit
   binding.
3. **C7** — confirm whether `HV E2E Funder Workspace` is test data or a real tenant.
4. **§6** — confirm whether the five E2E-bound rows should be unbound, deleted, or left in place.

No merge, rebind or status change has been performed.
