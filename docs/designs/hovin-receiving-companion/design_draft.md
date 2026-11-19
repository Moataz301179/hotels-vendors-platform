# HOVIN Receiving Companion — Design Draft

**Status:** draft for Goldfish review
**Author:** engineering (agent-assisted)
**Source revision:** `cursor/eseal-local-signer-d37d` worktree, 2026-11-14
**Scope owner:** mobile receiving track (separate from web production)

This document describes the current design of the HOVIN mobile receiving
companion and the changes made on 2026-11-14. It records what the code does
today, not what is planned for the store release. Where a claim was not
verified at runtime it says so.

---

## 1. Problem

A hotel receiver stands at a delivery bay with a truck waiting. The web
workspace is on a desk somewhere else. The receiver needs to record what actually
arrived — line by line, including short deliveries and rejected units — without
inventing prices, suppliers, or stock movements, and without losing the record if
the connection drops mid-delivery.

HOVIN is that companion. It is not a catalogue, not a purchasing system, and not
a second source of commercial truth.

## 2. Goals and non-goals

**Goals**

1. Let an authorized hotel receiver open only the handoffs assigned to their
   tenant and record a receipt against line quantities.
2. Record a physical count as a human observation that a second manager must
   review. Never infer quantity from a camera image.
3. Survive a dropped connection: hold an authorized receipt on the device and
   retry it with the same idempotency key.
4. Show nothing that the receiving role is not entitled to see — no supplier
   identity, prices, invoices, or catalogue data.

**Non-goals**

1. Creating purchases, suppliers, prices, or stock adjustments from the device.
2. Photo evidence upload. The endpoint accepts HTTPS URLs; the app has no upload
   flow and says so in the UI.
3. Offline read of handoff lists. Only an already-authorized receipt is queued.
4. Store release. Signing, TestFlight, Play Console, and device acceptance are
   tracked separately.

## 3. Actors and authorization

| Actor | Can do | Cannot do |
|---|---|---|
| Hotel receiver (signed in) | View assigned handoffs, record lines, submit a physical count observation | See prices, supplier names, invoices |
| Hotel manager (web workspace) | Approve purchases, review variances, clear ETA gates | Use the receiving app as a buyer |
| Distinct manager | Review a submitted physical count | Submit the count they review |
| Server | Validate tenant, role, receipt permission, order state | Trust client quantities |

Authorization rules that matter for the UI:

- The client never decides permissions. Every screen is a rendering of a server
  response; a 401 or 403 is shown as an authorization message, never as an empty
  queue.
- Tenant identity for the outbox comes from `GET /api/v2/me`, not from local
  storage or a cached value.
- A queued receipt is scoped to the tenant that was signed in when it was
  authorized.

## 4. Screen and state model

One route (`mobile/app/index.tsx`) renders every state. There is no navigation
stack below it; subviews replace the body.

```
RootLayout (mobile/app/_layout.tsx)
└── ClerkProvider
    └── SafeAreaProvider
        └── ReceivingHome
            ├── ConfigurationRequired      env missing or origin invalid
            ├── LoadingScreen              outbox opening / Clerk loading
            ├── SecureAccessRecovery       Clerk failed after one retry + 8s timeout
            ├── SignedOut                  hero + "Secure sign in"
            ├── OfflineReceivingState      retryable failure, no active receipt
            └── SignedIn
                ├── ReceivingQueue      handoff list, refresh, empty state
                ├── ReceiptEditor       per-line received/accepted/reason/notes
                └── PhysicalCountScanner camera permission → scan → count → confirm
```

State rules:

1. `outboxState` is `checking | ready | error`. An unavailable SQLite store
   blocks receipt submission with an explicit message; it does not silently fall
   back to memory.
2. `connectionState` flips to `offline` only on a retryable network failure. A
   non-retryable error stays on the current screen as an alert.
3. The offline screen appears only when no receipt is open and the scanner is
   closed, so a receiver mid-count is never ejected by a network blip.
4. A receipt draft is seeded from `remainingQuantity` for both received and
   accepted, because the common case is a complete delivery. Every deviation
   requires a typed value.

## 5. Data contracts

The client is a thin reader of the v2 API. Paths and shapes are defined in
`mobile/src/api/hovin.ts`.

| Call | Method | Purpose | Notes |
|---|---|---|---|
| `/api/v2/me` | GET | Tenant, role, identity | Required before any outbox flush |
| `/api/v2/mobile/receipts` | GET | Assigned handoffs | Only in-transit / partially delivered |
| `/api/v2/mobile/receipts/:orderId` | GET | Receipt context and lines | Seeds the editor |
| `/api/v2/grn` | POST | Record receipt | Carries an idempotency key |
| `/api/v2/inventory/counts?barcode=` | GET | Resolve a permitted item | Never creates an item |
| `/api/v2/inventory/counts` | POST | Submit physical count | Returns `PENDING_REVIEW` |

Client-side invariants:

- `EXPO_PUBLIC_HOVIN_API_ORIGIN` is mandatory. `resolveOrigin()` fails closed:
  no default host, HTTPS required except for an explicit local development
  origin.
- Non-2xx responses become `HovinApiError` with a stable code; the UI maps codes
  to sentences rather than printing server text.
- Receipt lines are mapped by `orderItemId`; the server decides whether a line is
  acceptable.

## 6. Offline outbox

`mobile/src/sync/offlineQueue.ts` implements a SQLite outbox
(`hovin_outbox`, `hovin_device_state`).

Sequence for a receipt that fails mid-send:

1. `submitReceipt` is attempted immediately.
2. On a retryable failure, the payload is enqueued with the idempotency key that
   was already generated for the attempt.
3. `flushGrns` runs on the next signed-in refresh and calls the same endpoint
   with the same key.
4. `recordSuccessfulSync` stores the timestamp shown as "last successful sync".

Known limitation, carried from `docs/recovery/mobile-production-ios-android-checklist.md`
(MOB-03): the server does not yet persist and deduplicate on that idempotency key
for the GRN POST. A retry after a committed-but-lost response can still create a
duplicate GRN. The client behaviour is correct; the guarantee is not yet
end-to-end.

## 7. Authentication and Expo Go

- `ClerkProvider` wraps the app with `tokenCache` backed by secure storage and
  `__experimental_disableNativeClientSync`, which keeps the client on the JS path
  and avoids a native module requirement.
- Sign-in uses Clerk hosted auth (`@clerk/expo/hosted-auth`). The app scheme is
  `hovin`.
- Startup recovery: if Clerk has not loaded, the app retries its initial
  resources once, then shows a recovery screen after an 8-second timeout.

Verified on 2026-11-14:

- Expo Go serves SDK 54 (`exposdk:54.0.0`); iOS and Android bundles compile.
- `@clerk/expo@4.15.1` contains no `requireNativeModule` calls, and every native
  dependency used is present in Expo Go 54.
- On a cold emulator restart, Clerk exceeded the 8-second window and the recovery
  screen appeared. A force-stop and reopen restored the sign-in screen.

Not verified: whether Clerk hosted auth completes inside Expo Go, because the app
scheme `hovin://` is not routable from Expo Go, which receives `exp://` callbacks.
This is expected to block the signed-in flow in Expo Go only.

## 8. Visual system

The visual direction is the repository `DESIGN.md`, implemented for native in
`mobile/src/design/tokens.ts`.

- **Surfaces:** canvas `#101215` → surface `#171B20` → elevated `#1D2329`, with
  inset `#12161A` for inputs. Depth comes from one-step surface lift plus a
  hairline border, not shadows.
- **Accent:** one chromatic accent, ice blue `#9BC9E9`. Green and red appear only
  as status washes with text, never as the only signal.
- **Radius:** 4 / 6 / 8 / 12 / 16 / pill. Buttons and inputs share 8.
- **Rhythm:** 4px base spacing scale.
- **Type:** system family; display titles at weight 700 with negative tracking,
  eyebrows at weight 800 with positive tracking and uppercase. The repository
  DESIGN.md specifies Plus Jakarta Sans (design lock); the app ships it via
  @fontsource/plus-jakarta-sans.
- **States:** every tap target has a pressed opacity, a 44px minimum height, and
  hit slop. Disabled actions expose `accessibilityState.disabled`.

Measured contrast (WCAG):

| Pair | Ratio |
|---|---|
| text on canvas | 17.0:1 |
| soft text on surface | 9.1:1 |
| muted text on surface | 4.98:1 |
| placeholder on inset | 7.2:1 |
| accent ink on accent | 9.4:1 |

## 9. Accessibility and interaction

1. Touch height 44px minimum for every action, including text links.
2. Headings expose `accessibilityRole="header"`; alerts use `accessibilityRole="alert"`.
3. Status is always text plus colour.
4. The keyboard must not cover the receipt editor: the signed-in body is wrapped
   in `KeyboardAvoidingView` with `keyboardShouldPersistTaps="handled"`.
5. No motion is used, so no reduced-motion branch is required.
6. Focus styling for text inputs is not implemented. Native RN has no
   `:focus-visible`; a focused border would need per-field state.

## 10. Error taxonomy

| Situation | Surface | Wording intent |
|---|---|---|
| Not signed in | Hero | Invitation-only receiving |
| Session expired | Alert | Sign in again |
| Not provisioned / wrong role | Alert | Account is not a hotel receiving account |
| Order no longer receivable | Alert | Handoff can no longer be received |
| ETA clearance missing | Alert | Delivery blocked until clearance recorded |
| Retryable network failure | Offline screen | Record is safe; retry when online |
| Outbox unavailable | Alert | Nothing can be recorded until storage returns |
| Camera permission denied | Scanner | Explain the single purpose, offer re-request |
| Uncountable barcode | Alert | Code is not a countable item here |

No error path ever renders an empty queue in place of a failure.

## 11. Risks and open decisions

1. **Server idempotency (MOB-03).** The outbox is only as safe as the server's
   deduplication. This is the highest residual risk in the design.
2. **8-second auth timeout.** It fires on slow cold starts and shows a recovery
   screen that a user may read as a fault. The timeout is a product decision, not
   a technical constant.
3. **Expo Go auth.** The signed-in flow cannot be exercised in Expo Go. Any
   review or demo that claims otherwise is wrong.
4. **Fonts.** The brand typeface is not in the app. The design is consistent with
   itself but not with the web brand.
5. **Evidence upload (MOB-04).** The editor states that upload is unavailable. If
   a delivery dispute needs photos, this design gives the receiver nothing.
6. **Direct dependencies.** `expo-constants` is satisfied only transitively; a
   clean install can break Metro resolution.
7. **Native project drift.** `ios/` and `android/` are committed while config
   lives in `app.json`; config changes do not reach them without prebuild.

## 12. Verification

- `npx tsc --noEmit` — clean.
- `npx vitest run` — 13 tests pass across the API client and outbox.
- Metro bundles: iOS and Android HTTP 200, no errors.
- Rendered in Expo Go on an Android emulator: sign-in screen and secure-access
  recovery screen captured.
- Not verified: signed-in screens, camera flow, receipt submission, offline
  reconnect, and any physical device.

## Detailed Implementation Plan

1. **Tokens and shell.** `mobile/src/design/tokens.ts` holds palette, spacing,
   radius, and touch size. `_layout.tsx` removes hard-coded hex, adds
   `SafeAreaProvider`, and keeps the Clerk fail-closed branch.
2. **Interaction wrapper.** `Tap` wraps `Pressable` with a pressed state and hit
   slop. All interactive elements in `index.tsx` use it.
3. **Screen scaffolding.** Signed-in body wrapped in `KeyboardAvoidingView`; safe
   area from `react-native-safe-area-context` rather than the deprecated RN
   component.
4. **Touch and state audit.** Text actions, mode buttons, back links, and the
   confirmation row raised to 44px. Disabled actions expose
   `accessibilityState`.
5. **Config.** `app.json` adds `userInterfaceStyle: "dark"` and
   `backgroundColor: "#101215"` so the status bar and root view match the app.
6. **Follow-ups not in this change.** Add `expo-constants` as a direct
   dependency; add splash and adaptive icon; decide the auth timeout; add font
   assets; implement input focus styling.
