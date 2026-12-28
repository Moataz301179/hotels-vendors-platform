# Handover — 2026-12-28: Ana launcher defect fixed; onboarding fix proven locally

## Corrections to the previous report

- "The onboarding fix is done" was reported without an end-to-end check of the
  auth-gated page. It is now proven (evidence below), not asserted.
- "Everything is live, nothing is stuck" was withdrawn: one of the claims could
  not be verified from outside, and the admin-approval gate is a real workflow
  dependency that is still in place.

## Defect fixed — Chat with Ana on signup pages

Live site showed the launcher on `/hotels/signup` and `/suppliers/signup`:
`<a href="/whatsapp" data-ana-launcher>` rendered through Next `<Link>`, and
`/whatsapp` redirected 307 to `https://wa.me/97466299559` (Qatari number). The
client-side fetch of that cross-origin redirect was blocked by the CSP
`connect-src` (no `wa.me`), so the button could not open.

- `components/marketing/ana-whatsapp-launcher.tsx`: plain `<a href="/whatsapp">`,
  top-level navigation (not a client fetch), no `next/link`.
- `lib/marketing/ana-number.ts`: `isEgyptianAnaNumber` accepts only `20…`
  (country code 20) numbers.
- `app/whatsapp/route.ts`: refuses to redirect unless the configured number is
  Egyptian; otherwise returns the 503 information page (no `location` header,
  no `wa.me`).
- `app/(marketing)/layout.tsx`: the launcher renders only when
  `ANA_WHATSAPP_NUMBER` is an Egyptian number. With the currently configured
  Qatari value it disappears from the signup pages; set an Egyptian number in
  the production runtime env to restore it.
- Proof: `tests/p0/ana-launcher.spec.ts` (5 tests) + browser check in
  `tests/browser/routes.spec.ts` (`/whatsapp` stays on-page when unconfigured).

## Onboarding — end-to-end proof (local scratch DB + real Clerk dev session)

Run on 2026-12-28 against `next start` of the onboarding-fix build, local
scratch PostgreSQL (`hv_onboard_scratch`, created from the current schema and
dropped after), signed in through the repo's dev Clerk instance with the
existing `@clerk/testing` helper. No production data or production session used.

Output (abridged):

```
FIELD Organization name: PRESENT
FIELD Tax ID: PRESENT
FIELD City: PRESENT
FIELD Governorate: PRESENT
FIELD Operating address: PRESENT
FIELD Contact phone: PRESENT
FIELD Property name (optional): PRESENT
FIELD Rooms (optional): PRESENT
AFTER SUBMIT: APPLICATION SUBMITTED
DB HOTEL: {"id":"cmy77caiy00018znbchmpvgev","name":"Hurghada Proof Group"}
DB PROPERTY: {"id":"cmy77caj300038znbad1u83l4","name":"Hurghada Proof Resort","city":"Hurghada","governorate":"Red Sea","roomCount":420}
PROPERTIES PAGE HAS PROPERTY: true
PROPERTIES PAGE HAS ROOMS: true
PROPERTIES PAGE URL: http://127.0.0.1:3112/properties
```

Screenshots:
- `docs/release-readiness/evidence/onboarding-20261228/onboarding-form.png`
- `docs/release-readiness/evidence/onboarding-20261228/properties-after-onboarding.png`

What this proves: the fields render on the auth-gated onboarding page, a
submission reaches the API, the hotel and first property are created, and after
the admin approval step the property appears on `/properties`.
What it does not prove from outside: production itself is behind sign-in, so
the production page can only be seen with a signed-in hotel account.

## Still open (owner decisions / not changed)

- **Admin approval gate**: every new hotel/supplier user stays
  `PENDING_VERIFICATION` and must be approved in `/admin` → Trust & access
  (pending users) before the workspace opens. That gate was not removed or
  weakened. Options are the owner's to choose (keep and streamline the queue,
  or auto-activate email-verified signups for non-financial surfaces while
  keeping tax verification on financial actions).
- **Pilot plan**: the 8-week pilot document is unchanged; the previous message's
  reframing ("only a measurement plan, not a gate") is withdrawn as a plan
  change that was not the owner's.
