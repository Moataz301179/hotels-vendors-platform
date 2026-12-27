# Handover — 2026-12-26: sign-in loop, admin desk, release gate

## Source revision

| Item | Value |
|---|---|
| Branch deployed from | `main` |
| Merge commit | `569b9a71f` (merge of `hovin/recovery-audit-20261222`) |
| Follow-up commit | `4f137e858` — sign-in loop fix, admin desk, release gate |
| Previous production release | `1085f2497` (`/var/www/hv-releases/github-1085f2497...`) |
| Rollback anchor | tag `rollback-before-premium-deploy-20261226` → `1085f2497` |
| `origin/main` before this work | `1085f2497` (24 commits behind the working branch) |

No Prisma schema or migration change is included in this range
(`git diff --stat 1085f2497..4f137e858 -- prisma/` is empty). Production
database is not mutated by this release.

## What changed

### 1. Sign-in loop (owner-reported)

Opening the administrator desk from HOVIN landed on the sign-in page again.
Cause: `requireActorRole` in `lib/v2-auth.ts` sent **every** unresolved actor
to `/login`, including a visitor holding a valid Clerk session. Signing in
produced the same session, the callback returned to the guard, and the browser
ping-ponged between the guard and Clerk.

Fix: a session-holder now goes to `/auth/complete`, which either resolves a
provisionable workspace or states the real reason in words. Only a visitor with
no Clerk session sees `/login`. Covered by `tests/p0/auth-no-signin-loop.spec.ts`.

### 2. Admin desk rebuilt (owner rejected the previous portal)

`components/v2/admin-command-center.tsx` + the `.admin-command-*` block in
`app/globals.css`. The desktop opened with a 58px marketing headline and bullet
points, then five 110px description cards. It is now a working desk:

- compact identity header with the three system limits recorded beside it;
- modes as a 44px rail instead of five large cards;
- the active mode's sentence printed once underneath, not repeated per button.

Same data, same panels, same ARIA roles and ids. CSS uses existing tokens only
(`--paper-0`, `--line`, `--ink`, `--muted`, `--blue-strong`, `--accent-wash`,
`--paper-100`); no new colour was introduced.

### 3. HOVIN desk handoff rebuilt (phone)

`DeskSurface` in `mobile/src/screens/surfaces.tsx` was a title, a URL and a
button. It now renders a header tile, a dark pan for where the work continues
(with the real web address), an ivory pan listing the boundaries the server
enforces, and the two actions. It renders the plan `title`, `summary` and
`withheld` the mobile API already returns — nothing invented. New bilingual
keys: `desk.kicker`, `desk.whereTitle`, `desk.boundaryTitle` (en + ar).

### 4. Release gate unblocked

The packaged-runtime smoke test in `.github/workflows/ci.yml` still asserted
`Accelerate your cash flow.`, a headline the premium homepage pass (`a152717f`)
replaced with the single-still cinematic hero. Every deploy would have failed
on copy the site no longer renders. It now asserts the sentence that does
render: `one sealed commercial record from request to settlement.`
`tests/p0/devops-csp-recovery.spec.ts` follows.

## Verification evidence

| Gate | Result |
|---|---|
| `npx tsc --noEmit` (root) | clean |
| `npx tsc --noEmit` (mobile) | clean |
| `npx vitest run` | 1366 / 1366 passed (258 files) |
| `npm run build` | PASS |
| `palette guard` (postbuild) | PASS, 1981 homepage rules |
| Rendered-image scan, 26 pages | 0 cross-page photo repeats (logos + HOVIN brand exempt) |
| Text-overflow gate (60 cases) | 60 / 60 passed |
| CI `build` job on `4f137e858` | see GitHub Actions |
| Smoke assertions replayed locally | `/audit`, `/security`, `/intelligence`, `/demand-aggregation` → 307; `/api/v2/audit`, `/api/v2/funders`, `/api/v2/demand` → 401; 17 public paths → 200 |

## Deployment outcome (verified)

Deployed `3cb82537c` via `deploy-production.yml` run `51960846375` — all jobs
green (`require-main-ref`, `database`, `deploy`, including
`Activate release and verify`). The first dispatch failed on a **transient SSH
timeout** from the GitHub runner; the same run passed on re-dispatch with no
code change. The runner never reached sshd (nothing in `/var/log/auth.log`),
so the drop was upstream of the host and did not recur.

Verified after activation:

| Check | Result |
|---|---|
| `https://www.hotelsvendors.com/api/health` | `200` |
| PM2 `exec cwd` | `/var/www/hv-releases/github-3cb82537c79435fd95e2defba72ca28d8359be74` |
| Homepage renders | `Control your margins.` + `one sealed commercial record from request to settlement.` |
| `/admin` (anonymous) | `307` (guard intact) |
| `/cashflow` (anonymous) | `307` (guard intact) |
| `/deploy-proof.json` | `404` — see risk 2 |

HOVIN: EAS build `0b091db7` (iOS, `1.0.0` build 29, commit `3cb82537c`)
downloaded and installed on the owner's iPhone; app launched. This build
carries the OLED surface ramp, the real lockup intro, the tab polish and the
rebuilt desk handoff.

## Administrator desk, second pass — autonomy (owner direction 2026-12-26) — DEPLOYED

Deployed as `4016f6f75` (deploy run `51965703766`, all jobs green). Verified
after activation:

| Check | Result |
|---|---|
| `api/health` | `200` |
| PM2 `exec cwd` | `/var/www/hv-releases/github-4016f6f75dd6cf8ad10cdad9e7aef7a9676ba530` |
| `GET /api/v2/admin/operations?view=monitor` (anonymous) | `401` |
| `GET /api/v2/admin/autonomy` (anonymous) | `401` |
| `/admin` (anonymous) | `307` |
| New UI present in the release bundle | `Waiting for a person`, `Handled automatically`, `autoReturnCreditLimitEgp` found under `.next` |

Production data the monitor reads (read-only probe against the live database):
administrator `pss.alexandria@gmail.com` is `ACTIVE` on a `PLATFORM` tenant;
9 active hotel organizations, 17 suppliers (2 pending), 3 supplier listings
awaiting review, 2 orders, 16 accounts pending verification.



Owner direction, verbatim intent: the platform is meant to run with no
operating team. The administrator desk is the exception surface, so it must
prove that level of intelligence — not present a queue of work for a human to
type notes into.

Built to that direction:

| Piece | Where | What it does |
|---|---|---|
| Activity monitor | `operationsMonitor` + Operations → Monitor | Orders on record (all time and 24h), approvals waiting, listings to review, suppliers to verify/suspended, returns open, ETA failures, accounts to approve, suppliers/live listings/open requests/accounts, audited events in 24h |
| Autonomy policy | `lib/admin/autonomy.ts` | `PUBLISH` a listing when the supplier is verified and active, an image exists, the source page is on the supplier's own domain and no duplicate SKU is active; `APPROVE_RETURN` for a delivered order within 5 units and 2,500 EGP; everything else `ESCALATE` with reasons |
| Exception record | Operations → Autonomy | Shows product image, supplier name, waiting age and the exact reasons it escalated — the reviewer reads reasons instead of writing prose |
| Audit trail | `applyAutonomy` | One audit entry per applied action (`AUTO_APPROVE`) carrying the policy name and the reasons that fired |
| Guard rails | engine + route | ADMIN-only on read and apply; scope resolved from `managedHotelTenants`; a record is re-read before writing so a concurrent decision wins; escalated records are never touched; a submission the policy cannot publish is escalated, never destroyed |

Deliberate limits at this revision:

1. Autonomy covers two domains — catalogue publication and small return
   credits. Supplier verification, order approvals and disputes still reach a
   person.
2. Applying decisions is an explicit action from the desk. Scheduling it to run
   unattended is the next step; it is not enabled here because it mutates
   production records without a human present.
3. The monitor reads orders and returns inside the managed hotel-tenant set and
   reads suppliers, listings and accounts platform-wide, matching how
   `managedHotelTenants` already scopes administrator access.

## Operational primitives and the hotel order rebuild (owner direction 2026-12-26)

Owner verdict on the desk: *"less than generic ... built other than intelligence"*,
and the open question — *"how would be the scattered design for the suppliers and
hotels"*. Measured answer: the same pattern everywhere.

| Evidence | Value |
|---|---|
| `components/v2/orders-client.tsx` longest source line | **2,733 characters** (the whole table, filters and actions) |
| Shared operational primitives before this change | none except `audit-trail-table` |
| Ad-hoc `workspace-*` classes in `app/globals.css` | 53 |
| Hotel / supplier / funder / admin surfaces | four independent client components, each with its own markup |

Change (`776bed23`, deployed — run `52013512667`; health 200, PM2 on
`github-776bed236…`, `/orders` and `/admin` both 307 for an anonymous caller,
the rebuilt bundle present under `.next`):

- `components/ops/primitives.tsx` — `OpsHeader`, `OpsToolbar`, `OpsTable`
  (numbered, ordered, sticky head), `OpsEmpty`, `OpsMetric`, `OpsSection`, and
  `Chip` whose tone never relies on colour alone (filled mark = positive,
  ring = warning, double border + filled = alert).
- The hotel order surface rebuilt on those primitives. Behaviour unchanged;
  the table is now readable source, rows are numbered, the toolbar states the
  record count, records needing a decision are emphasised, and there are two
  distinct empty states (nothing recorded, versus nothing matching the filters).
- Token-only styling; no colour introduced.

This is one screen as proof by inspection. Supplier, funder and administrator
surfaces still use their own markup and should be rebuilt on the same
primitives once the owner accepts the result.

## Unresolved risks

1. **`/deploy-proof.json` returns the 404 page in production.** The release
   writer (`scripts/write-deploy-proof.mjs`) targets `public/deploy-proof.json`,
   which is in `.gitignore` (line 115). Release verification is therefore blind
   until the deploy job writes it. Not fixed in this change.
2. **The admin desk was not visually verified in a signed-in browser.** It
   typechecks, builds, renders through the same panels, and passes the palette
   guard, but no authenticated screenshot exists yet. The owner's sign-in is
   the first real proof.
3. **Arabic desk boundaries.** The phone shows the server's `withheld`
   sentences, which are English strings from `planMobileWorkspace`. An Arabic
   session sees Arabic headings over English boundary lines. Localising the
   server plan is a separate change.
4. **Deploy transport is not proven reliable.** One dispatch timed out on SSH
   before reaching the host and the identical re-dispatch succeeded. The
   workflow has no SSH retry, so a transient drop fails the release. Adding a
   bounded retry (or pinning the transport to IPv4) is worth doing.
   Note: `srv1636307.hstgr.cloud` does publish an AAAA record while inbound
   IPv6 on port 22 is unreachable — a likely future trap if the runner ever
   prefers IPv6.
5. **`docs/repo-isolation-20261226.md`** records the quarantine of dead copies;
   nothing in this work reads from those paths.

## Exact next action

Done: `3cb82537c` shipped the desk and the auth fix, `4016f6f75` shipped the
activity monitor and the autonomy policy, and HOVIN build 29 (commit
`3cb82537c`) is installed on the owner's iPhone.

1. **Owner sign-in test.** Sign in at `/login` as the administrator, confirm
   `/admin` opens the new desk, and open the desk from HOVIN to confirm it no
   longer returns to sign-in.
2. **Schedule the autonomy policy.** `applyAutonomy` is deterministic and
   audited but currently runs only when an administrator presses the button.
   Running it unattended (cron/BullMQ, every 15 minutes) is what removes the
   human from the happy path. Gate it behind an env flag, start it in
   dry-run, then enable.
3. **Widen autonomy coverage** in this order: supplier verification when the
   submitted documents are complete and the website resolves; order approval
   below the authority threshold; dispute triage. Each domain needs its own
   written policy and threshold, in the same module, with the same audit
   contract.
4. **Write the release proof** so verification stops depending on the release
   directory name: add a step before `npm run build` in both `ci.yml` and
   `deploy-production.yml` —
   `node scripts/write-deploy-proof.mjs --commit "$GITHUB_SHA" --main origin/main`.
5. **Add an SSH retry** to `Upload release` / `Upload protected production
   runtime environment` / `Activate release and verify`, or set
   `AddressFamily inet` in the runner's SSH config, so a transient drop cannot
   fail a verified build.
6. **Localise the server plan** (`planMobileWorkspace` `summary` and
   `withheld`) so an Arabic session reads Arabic boundaries.
7. Continue the premium web pass: category-orbit (1,573px),
   advantage-panels (1,198px), registry-finale (2,141px).

## Row 7 — property requirements

Working tree based on `70d34d6ab`. Scope, source paths and next release action are in row 7 of `docs/release-readiness/GAP-REGISTER-2026-12-27.md`. Local build and migration verification, suite counts and the observed PM2 release are in `docs/release-readiness/evidence/row-7/build.txt` and `docs/release-readiness/evidence/row-7/verification.txt`. Production migration, property inputs and authenticated acceptance are pending.
