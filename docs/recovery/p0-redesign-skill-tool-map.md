# P0 Live-Product Failure — Task → Skill / Tool Map

**Scope:** the two P0 briefs pasted 2026-11-08 (`P0 — HOTELS VENDORS LIVE PRODUCT FAILURE`
and `ADDENDUM — COMPLETE WEB APPLICATION PAGE-BY-PAGE REDESIGN`).
**Purpose:** name, for every numbered task in both briefs, the skill and tool that actually
does the work — so execution is not guesswork.

Legend: **S** = skill (load with `skill_view`), **T** = tool.

---

## Brief 1 — P0 live product failure

| # | Task | Skill | Tool |
|---|------|-------|------|
| 1 | Establish what is actually deployed (SHA, VPS release, build timestamps, host routing, CDN, `/api/health`) | `project/hotelsvendors-deploy`, `hotelsvendors-deploy-and-incidents`, `hotelsvendors-build-fixes` (read-only drift + readiness assessment) | `terminal` (SSH `hv-vps`, `sudo -n pm2 ls`, `pm2 env 0 \| grep HV_SOURCE_SHA`), `web_extract`, `browser_exec` |
| 1b | Explain apex vs www divergence | `hotelsvendors-deploy-and-incidents` (Pattern 3 — nested tree / wrong app served) | `terminal` (`curl -sI` both hosts, diff body bytes) |
| 1c | One canonical domain + correct redirects | `project/hotelsvendors-deploy` | `terminal` (nginx `sites-enabled`, `curl -L`) |
| 2 | Separate public corporate site from the authenticated application | `hotelsvendors-design-system` (`references/role-dashboards-framework.md`), `hotelsvendors-theme-split`, `hotelsvendors-frontend-authoring` | `write_file`, `patch`, `search_files` |
| 2b | Build the application shell (persistent sidebar, org/property selector, role-aware nav, compact top bar, search, notifications, user menu, breadcrumbs, tabs) | `hotelsvendors-design-system` (role-dashboards-framework → benchmark workflow: Veld/OTF command palette, Inn-Flow), `hotelsvendors-frontend-authoring` | `write_file`, `patch`, `browser_exec` |
| 3 | Redesign every role dashboard around real responsibilities | `hotelsvendors-design-system` → `references/role-dashboards-framework.md` (Role-Metric-Density-Action; per-role metric table) | `write_file`, `patch` |
| 3b | Verify every metric uses authorized data and opens the record | `hotelsvendors-mvp-build` (verification gates), `hotelsvendors-build-fixes` (displayed-labels rule, HONEST-EMPTY) | `terminal` (`npx tsc --noEmit`), `browser_exec` |
| 4 | Clerk P0 authentication repair | `project/hotelsvendors-b2b-setup` (Clerk SSO callback, env verification), `hotelsvendors-build-fixes` → `references/clerk-gated-ui-verification.md` | `browser_exec`, `terminal` |
| 4b | Five-role acceptance tests (register/login/logout/persistence/redirect/tenant/role/cross-tenant/expiry/recovery) | `browser-qa` (Phase 2 interaction test), `e2e-testing`, `hotelsvendors-build-fixes` (Clerk-gated UI verification) | `browser_exec`, `terminal` (`npm run test:browser:auth`) |
| 5 | Real application behaviour — full journey, no dead buttons/fake metrics | `hotelsvendors-mvp-build` (procurement economic loop + verification gates), `browser-qa` | `browser_exec`, `terminal` |
| 6 | Virtual Ghost as operational notifications/exceptions (invisible standalone) | `hotelsvendors-design-system`, `hotelsvendors-build-fixes` (assistant authorization) | `search_files`, `patch`, `browser_exec` |
| 7 | Visual acceptance at desktop/tablet/mobile, every role dashboard | `browser-qa` (Phases 1–4), `webapp-testing`, `hotelsvendors-design-system` → `references/palette-application-probes.md` | `browser_exec`, `vision_analyze` |
| 8 | Deployment and proof (branch → TS → tests → build → Clerk E2E → tenant tests → role browser → workflow → deploy → screenshots → SHA) | `project/hotelsvendors-deploy`, `hotelsvendors-deploy-and-incidents`, `hotelsvendors-build-fixes`, `sdlc-review` | `terminal`, `kanban_request_review` |

## Brief 2 — Addendum, page-by-page redesign

| # | Task | Skill | Tool |
|---|------|-------|------|
| 1 | Complete application inventory (every route incl. nested + detail views) | `hotelsvendors-build-fixes` (deprecated-path scan), `hotelsvendors-system-reconstruction` (evidence-based inventory scan) | `search_files` (`app/**/page.tsx`), `terminal` (`find app -name page.tsx`) |
| 2 | Classify every page (functionality / visual / data source / roles / gaps / deps / tests) | `hotelsvendors-system-reconstruction` (5-status tracking), `code-review-and-quality` | `read_file`, `terminal` |
| 3 | Implement full page experiences (title, actions, tables, search/filter/sort, detail, create/edit, status, approvals, empty/loading/error, pagination, responsive) | `hotelsvendors-frontend-authoring`, `hotelsvendors-design-system`, `api-and-interface-design` | `write_file`, `patch` |
| 4 | Connect pages into one coherent product (requisition→RFQ→offers→approval→PO→delivery→receiving→invoice) | `hotelsvendors-mvp-build` (procurement economic loop), `hotelsvendors-system-reconstruction` (11-check transaction spine) | `search_files`, `patch`, `terminal` |
| 5 | Role-based completeness (correct experience per role; proper access-denied) | `hotelsvendors-build-fixes` (RBAC helper arity + return contract), `hotelsvendors-system-reconstruction` (13-check authorization) | `patch`, `terminal` |
| 6 | Design quality — consistent enterprise design system | `hotelsvendors-design-system`, `design/impeccable`, `frontend-ui-engineering` | `patch`, `write_file` |
| 7 | Page-by-page acceptance matrix + screenshots | `browser-qa`, `webapp-testing`, `e2e-testing` | `browser_exec`, `vision_analyze`, `write_file` |
| 8 | Release gate | `hotelsvendors-build-fixes`, `project/hotelsvendors-deploy`, `sdlc-review`, `web-deployment-verification` | `terminal`, `kanban_request_review` |

## Cross-cutting skills (apply to both briefs)

| Skill | Why |
|-------|-----|
| `hotelsvendors-design-system` | Owner-approved surface law: light workspace, white cards, cream page, cobalt accent, amber small titles, charcoal header/footer only, no glassmorphism, no bold, one title system. Plus the role-dashboard framework and benchmark workflow. |
| `hotelsvendors-build-fixes` | Build/deploy/verification rules, RBAC helper contracts, catalog provenance, Clerk-gated UI verification, HONEST-EMPTY, commit-only-your-files. |
| `hotelsvendors-theme-split` | Web = flat solid light; mobile = dark. Keeps the redesign from leaking mobile styling into web. |
| `hotelsvendors-mvp-build` | The procurement loop is the product; forbids treating infrastructure as the MVP; verification-gate contract. |
| `hotelsvendors-system-reconstruction` | Evidence-first status tracking (INSPECTION / IMPLEMENTATION / TESTS / PRODUCTION / UNAVAILABLE) and the 11-check + 13-check verification spines. |
| `browser-qa` | Blast-radius rules, smoke/interaction/visual/a11y phases, SHIP / SHIP WITH FIXES / DO NOT SHIP verdict. |
| `project/hotelsvendors-b2b-setup` | Clerk SSO callback requirement, env verification, `.env.local` real-DB rule. |
| `project/hotelsvendors-deploy` + `hotelsvendors-deploy-and-incidents` | Canonical release deploy recipe, PM2 delete-then-start, standalone chunk traps, CSP nonce/connect-src traps, post-deploy verify gate. |

## Tools that carry the verification load

| Tool | Use |
|------|-----|
| `terminal` | SSH to `hv-vps`, `sudo -n pm2`, nginx, `curl -w '%{http_code}'`, `git`, `npx tsc --noEmit`, `npm run build`, `npm test` |
| `browser_exec` | Real rendered inspection of live + local, console/network capture, click-through, screenshots |
| `vision_analyze` | Judge rendered screenshots (layout quality, marketing-vs-operational) |
| `webapp-testing` | Playwright scripts against a running local server |
| `search_files` / `read_file` / `patch` / `write_file` | Route inventory, targeted edits, read-back verification |
| `kanban_*` | Route the work, request review, record verified handoff |

## Execution order (dependency-enforced)

1. **Deployed-state evidence** → `project/hotelsvendors-deploy` + `hotelsvendors-build-fixes`.
2. **Route inventory + page classification** → `hotelsvendors-system-reconstruction`.
3. **Clerk production repair** → `project/hotelsvendors-b2b-setup` + `hotelsvendors-build-fixes`.
4. **Application shell + role dashboards** → `hotelsvendors-design-system` + `hotelsvendors-frontend-authoring`.
5. **Page-by-page completion** → same, plus `api-and-interface-design`.
6. **Acceptance evidence** → `browser-qa` + `webapp-testing` + `vision_analyze`.
7. **Release gate + deploy** → `project/hotelsvendors-deploy` + `sdlc-review`.

No step may be declared complete on a green build alone.
