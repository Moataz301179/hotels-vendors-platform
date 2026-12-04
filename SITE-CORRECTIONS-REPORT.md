# Site corrections report

Branch: `feat/site-corrections-20261205`

Base commit: `d6ba8efb` (catalogue image and retail-row cleanup)

No push, merge, deploy, migration or destructive command was run. Nothing inside `prisma/`, `app/api/**`, `lib/**` or `mobile/` was changed. `BRIEF.md` remains untracked and was not committed.

## Commit hashes

| Item | Hash | State |
| --- | --- | --- |
| B1 | `d318b943` | DONE (pre-existing before this run) |
| B2 | `9c8a790b` | DONE |
| B3 | `243ff794` | DONE |
| B4 | `8f006e75` | DONE |
| B5 | `b296cea7` | DONE — no content change |
| B6 | `2e48fe86` | DONE |

## B1 — DONE

- Hash: `d318b943` (`B1: consolidate preview labels on homepage preview blocks`).
- This commit already existed when this run started; it was not redone.
- Files: `components/marketing/home-demos.tsx`, `home-hero-portfolio.tsx`, `home-hovin-camera.tsx`, `home-hovin-screens.tsx`, `home-product-tour.tsx`, `home-slide-carousel.module.css`, `home-slide-carousel.tsx`.

## B2 — DONE

- Hash: `9c8a790b`.
- Rebuilt `/about` as a visual-first page using real built-product captures already in the repository.
- Files changed:
  - `components/marketing/about-content.tsx`
  - `components/marketing/about-content.module.css`
- Verification:
  - `npx tsc --noEmit --pretty false` — exit 0, no diagnostics.
  - Existing About/founder tests passed in the final run (see Verification).
- Kept intact for the existing tests:
  - `t("about.founder.eyebrow")`
  - `t("about.founder.title")`
  - `t("about.founder.experience")`
  - `t("about.founder.origin")`
  - `t("about.founder.today")`
  - `"remain strictly with the funder"`
- Left alone: `lib/i18n/translations/ui.ts` was not edited because `lib/**` is out of scope.

## B3 — DONE

- Hash: `243ff794`.
- Built the `/founder` page structure with explicit pending placeholders.
- Files changed:
  - `app/(marketing)/founder/page.tsx`
  - `components/marketing/founder-content.tsx` (added)
  - `components/marketing/founder-content.module.css` (added)
- Placeholder behaviour:
  - Name reads as pending owner input.
  - Portrait is a neutral empty frame, labelled as pending owner input.
  - No biography was written and no credentials were invented.
- Verification:
  - `npx tsc --noEmit --pretty false` — exit 0, no diagnostics.

## B4 — DONE

- Hash: `8f006e75`.
- Cherry-picked `72858eda` from `catalog-category-fix-20261202`. It applied cleanly; there was no conflict and no manual resolution.
- The cherry-pick was amended only to make the message start with `B4`; the source author metadata was preserved.
- Files changed:
  - `data/catalog-3k.json`
  - `data/catalog-category-rules.json` (added)
  - `scripts/catalog/apply-catalog-rules.py` (added)
- Changed scope reported by the commit: 28 catalogue categories regrouped and 38 category names cleaned.
- Verification: `git show --stat 8f006e75` confirmed only the three expected files.

## B5 — DONE, no change

- Hash: `b296cea7` (empty commit).
- Found the homepage categories heading at `components/marketing/home-scroll-story.tsx:387`.
- Current English heading is `Hotel Supplies Categories`; current Arabic heading is `فئات مستلزمات الفنادق`.
- The heading contains no count, so no page content was changed.
- An empty commit records that the item was checked.

## B6 — DONE

- Hash: `2e48fe86`.
- Added `SITE-WORDING-GAPS.md` at the repository root, grouped by public marketing page.
- The file lists exact current titles, headings, eyebrow/kicker labels, button labels and field labels for which no recorded source was found in repository documentation.
- Owner-approved hero lines were excluded and explicitly recorded as exceptions.
- No page copy was changed. No other file was touched.
- Coverage note: the list was curated from public marketing routes and the marketing components they render. Candidate extraction found 27 files and 88 items; the final file includes additional static and dynamic labels found by manual inspection. Exhaustiveness cannot be independently proven from production, but the inspected public marketing surfaces are covered.

## Verification

Commands run after all items:

- `npx tsc --noEmit --pretty false` — **PASS**, exit 0, no diagnostics.
- `npm test` (`vitest run`) — **FAIL**, exit 1.
  - Result: `1 failed | 197 passed` test files; `1 failed | 970 passed` tests.
  - Sole failure: `tests/p0/deploy-production-shell-syntax.spec.ts > parses the exact YAML-rendered remote script before it can reach the VPS`.
  - Cause reported by the test: `spawnSync ruby ENOENT`; Ruby is not installed in this environment, so the test cannot read the workflow YAML.
  - This is unrelated to the B2–B6 files and was not debugged, per the instruction to record a failing check and move on.
- `npx vitest run tests/p0/about-founder.spec.ts tests/p0/solutions-carriers-funders.spec.ts` — **PASS**, exit 0; 2 test files and 6 tests passed.

## Left alone and unverified

- Left alone: `prisma/`, `app/api/**`, `lib/**`, `mobile/`, transaction/order/quote/funding/fee code, and category data outside the B4 cherry-pick.
- Left alone: `BRIEF.md` remains untracked.
- Not verified: production deployment behaviour, remote CI, database migration state and live supplier/commercial data. No production check was requested or run.
- Not verified independently: the upstream provenance of the B4 category data beyond the clean cherry-pick and the commit's stated scope.
- No fee, commission, rate, tier or percentage wording was added to public pages. B2 used existing product captures rather than stock imagery and did not add new claims.
