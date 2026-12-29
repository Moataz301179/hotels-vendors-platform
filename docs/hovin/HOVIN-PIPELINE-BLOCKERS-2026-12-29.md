# HOVIN — pipeline blockers and register source of truth (2026-12-29)

## Blockers cleared

| Blocker | Cause | Fix |
|---|---|---|
| Production deploy failing with "Required check build on <sha> is not green (completed cancelled)" | `ci.yml` uses `concurrency.cancel-in-progress: true`; pushing again while CI runs cancels the check the deploy waits for on the previous sha | Operational rule: batch edits and push once, then wait for CI (about 4 min) and deploy (about 8–14 min) to finish before the next push |
| Deploy `database` job failing with `fatal: bad revision 'HEAD^'` | `actions/checkout@v4` defaults to depth 1; the follow-up `git fetch --depth=2` failed transiently and `git rev-parse HEAD^` exits 128 | `deploy-production.yml` database job checks out with `fetch-depth: 2`; the script retries the fetch against `GITHUB_SHA` before refusing |
| Phone dashboard showing 0 for category cards (Furniture, Tableware, Food & beverage, produce share) | The phone called the new `monitor.registry` fields before the server deploy that provides them landed | Phone falls back to 0 and the dashboard hides category cards unless the server supplies a positive value; the server fields ship with the same deploy as `getPublicCatalogueCounts()` |
| Decorative phone mockups and text-only cards on marketing pages | Hand-built HTML phone UI, then text cards | Real clean captures from the HOVIN iOS app in Apple iPhone frames; `/hovin` tour uses image cards (framer-motion reveal on scroll, direction-aware slide of the phone screen); pain-led pages restyled to the HOVIN dark palette with compact cards and corrected page imagery |

## Register source of truth (owner update 2026-12-29)

- Catalogue totals are computed at read time from `data/catalog-3k.json`:
  2,943 items — Furniture 544, Tableware 49, Food + Beverages 292, 11 areas.
- Supplier register total and the fresh-produce share are recorded by the owner
  in `data/registry-snapshot.json`: **397 suppliers**, **59%** of food & beverage
  is fruit & vegetables.
- `lib/catalog/public-counts.ts` exposes both; the homepage evidence counters
  (`/api/v1/public-counts`) and the admin monitor (`/api/v2/admin/operations?view=monitor`,
  `registry`) read the same source. The operational `Product`/`Supplier` tables
  are never used for register figures (they reported 39/17).

## Known open scope

- Phone admin desk remains read-only by policy (no approve/reject mutations from
  the phone; `admin-tabs.spec.ts` asserts no POST and no approve button). The
  Approvals / Directory / Ledger tabs shown in the owner's reference mockups
  are not built yet; the web desk is opened through a short-lived Clerk ticket
  minted by `POST /api/v2/mobile/web-desk-link`.
- Image generation tool credits are exhausted; marketing pages use the real
  photographs already bundled in `public/`.
- `mobile-agent-testers` still needs the owner's separate testers repository and
  upstream setup; `app-store-screenshots` and `mobile-agent-testers` are flagged
  high risk by skills.sh.
