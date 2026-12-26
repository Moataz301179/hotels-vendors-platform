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

## Unresolved risks

1. **Production is still on `1085f2497`.** The release is prepared and pushed;
   the deploy workflow is `workflow_dispatch` and has not been run at the time
   of writing.
2. **`/deploy-proof.json` returns the 404 page in production.** The release
   writer (`scripts/write-deploy-proof.mjs`) targets `public/deploy-proof.json`,
   which is in `.gitignore` (line 115). Release verification is therefore blind
   until the deploy job writes it. Not fixed in this change.
3. **The admin desk was not visually verified in a signed-in browser.** It
   typechecks, builds, renders through the same panels, and passes the palette
   guard, but no authenticated screenshot exists yet.
4. **`Arabic` desk boundaries.** The phone shows the server's `withheld`
   sentences, which are English strings from `planMobileWorkspace`. An Arabic
   session sees Arabic headings over English boundary lines. Localising the
   server plan is a separate change.
5. **`docs/repo-isolation-20261226.md`** records the quarantine of dead copies;
   nothing in this work reads from those paths.

## Exact next action

1. Confirm the CI run on `4f137e858` is green.
2. Dispatch production deploy:
   `gh workflow run deploy-production.yml --ref main -f production_migration_confirmation=APPLY_AFTER_NEON_BACKUP`
   (no schema change ships, so the confirmation token is precautionary).
3. Verify `https://www.hotelsvendors.com/api/health` returns 200 and
   `/deploy-proof.json` reports the deployed sha.
4. Sign in at `/login` as the administrator, confirm `/admin` opens the new
   desk and that the HOVIN "Open the web desk" button no longer returns to
   sign-in.
