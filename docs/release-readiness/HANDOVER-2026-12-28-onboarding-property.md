# Handover — 2026-12-28: onboarding unblocked (location fields, first property, add/edit property)

## Why

Owner reported hotels and suppliers ready to onboard now. Two defects blocked a
real onboarding on the live site:

1. `app/(app)/onboarding/page.tsx` rendered only organisation name and tax ID in
   the organisation step. City and governorate were never shown or editable, so
   "Continue" posted empty `city`/`governorate` and the API returned 400 —
   nobody could complete onboarding from the UI.
2. Hotel onboarding created a `Hotel` row but no `Property` row. The requirement
   plan, Act 2 sense screen, group plan and pilot close pack are property-scoped,
   so a newly onboarded hotel landed on `/properties` with
   "No property is linked to this account" and nothing to open.

## What changed

### Onboarding screen (`app/(app)/onboarding/page.tsx`)

- Organisation step now renders City, Governorate (select) and optional Address
  and Phone alongside Name and Tax ID; Continue is enabled only when name, tax
  ID (where required), city and governorate are filled.
- For HOTEL, optional "Property name" (defaults to organisation name) and
  "Rooms" fields are collected and posted with the organisation.

### Onboarding API (`app/api/v2/onboarding/route.ts`)

- Schema accepts optional `propertyName` and `roomCount` (1–20,000).
- The HOTEL branch creates the first `Property` (name = propertyName or
  organisation name; address defaults to city; roomCount nullable) in the same
  transaction as the `Hotel`; audit changes include the property id; response
  includes `property`.

### Property management

- `POST /api/v2/properties` — a HOTEL actor with `order:create` adds a property
  (name, city, governorate, address, rooms) to its hotel in its tenant; audit
  `HOTEL/UPDATED` `PROPERTY_CREATED`; 409 when no hotel profile exists.
- `PATCH /api/v2/properties/[propertyId]` — updates name/city/governorate/
  address/roomCount on a property reachable through `findPropertyForActor`;
  audit `PROPERTY_UPDATED`.
- `components/v2/property-manager.tsx` on `/properties`: "Add a property or set
  its rooms" (add form + room-count setter; room count drives the occupied-rooms
  requirement calculation).

### Tests

- `tests/p0/onboarding-hotel-link.spec.ts`: asserts the first property creation
  and a propertyName/roomCount case.
- `tests/p0/hotel-owner-role.spec.ts`: transaction mock includes property.
- `tests/p0/property-create.spec.ts` (new): auth, role, permission, validation,
  tenant/hotel scoping, audit for POST and PATCH.

## Verification

- `npx vitest run`: **1578/1578** (281 files).
- `npx tsc --noEmit`: clean.
- `npm run build` + all postbuild gates: PASS.
- No Prisma change in this commit (migrations 20261227220000 and
  20261228120000 were already applied by the confirmed deploy of `70bb4edfa`).

## Deployment

Production was confirmed at `70bb4edfa` (both pending migrations applied, 95
recorded; `/api/health` sourceCommit `70bb4edfa`, database ready; fresh restore
branch `predeploy-20261228-pilot-pack` on Neon). This onboarding change is a
schema-free commit and auto-deploys after CI + Browser E2E go green.

## How to onboard now

1. **Hotel**: send `/hotels/signup` → sign up → `/onboarding`: organisation
   name, tax ID, city, governorate, optional address/phone, first property name
   and rooms → submit. Then an ADMIN approves the pending user in
   `/admin` → Trust & access → pending users (`APPROVE` + `VERIFY` tax ID).
   The hotel owner signs in → `/properties` has their property → Record inputs
   (`/properties/[id]/sense`) → requirement plan → pilot close pack.
2. **Supplier**: `/suppliers/signup` → sign up → `/onboarding` (organisation +
   location) → ADMIN approves the pending user; supplier verification and
   catalogue review then happen in `/admin` (Trust & access; Catalogue review).
3. A hotel group can add further properties from `/properties` → "Add a
   property or set its rooms".

## 2026-12-30 follow-up — property-creation target guard and owner decision

Existing product evidence: onboarding refuses a second `Hotel` profile for a tenant
(`app/api/v2/onboarding/route.ts:40`, 409 "Your hotel profile is already connected"),
creates one `Hotel` plus the first `Property` under it, and `PropertyManager` has no
hotel selector. The tenant-level creation target is therefore the tenant's `Hotel`
profile; a portfolio owner creates additional `Property` rows, not additional `Hotel` rows.

`POST /api/v2/properties` now resolves the target fail-closed:
- **Bound HOTEL actor** (`actor.hotelId` set): keeps the exact tenant-scoped target
  (`{ tenantId, id: actor.hotelId, deletedAt: null }`). If it is missing, returns
  `409 HOTEL_PROFILE_REQUIRED` with an actionable detail; it never widens to another
  hotel in the tenant.
- **Authorised unbound group actor** (`OWNER` / `REGIONAL_GM` with no `hotelId`):
  reads active tenant hotels (`{ tenantId, status: "ACTIVE", deletedAt: null }`,
  ordered by id, `take: 2`).
  - exactly one active hotel → create the property under that hotel;
  - zero active hotels → `409 HOTEL_PROFILE_REQUIRED` with an actionable detail;
  - more than one active hotel → `409 HOTEL_PROFILE_AMBIGUOUS` with an actionable
    detail; it never picks an arbitrary row.
- **Unbound non-group HOTEL actor**: existing `403 PROPERTY_SCOPE_REQUIRED` remains.
- `PropertyManager` maps both `HOTEL_PROFILE_REQUIRED` and `HOTEL_PROFILE_AMBIGUOUS`
  to actionable copy; `/properties` shows a binding message instead of the add-property
  form to unbound non-group HOTEL actors.

Tests: `tests/p0/property-create.spec.ts` covers zero, one, multiple, bound, cross-tenant
and denied actors; `tests/p0/property-ui-scope.spec.ts` covers the UI visibility and error copy.

**Remaining owner decision:** whether a single tenant may legitimately have multiple
active `Hotel` profiles (for example multiple legal entities). This guard chooses no
broader multi-Hotel product policy; if multiple active hotels are legitimate, the product
must add an explicit target `hotelId` to the POST contract and `PropertyManager` UI
(filtered to the actor's tenant), or require account binding. Until then, multiple
active hotels fail closed with an explicit conflict. No schema change was made.
