# HOVIN field app

Use Node 22.23 or later. From this directory run `npm ci --legacy-peer-deps` and `npm test`. Local tests use SQLite and the shared backend validation functions.

For device testing configure `EXPO_PUBLIC_HOVIN_API_ORIGIN` with an isolated HTTPS backend and `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` with its matching test publishable key. Use a provisioned hotel employee with email-code authentication. Build locally with `npx expo run:ios` or `npx expo run:android`. The database requires a native build containing SQLCipher.

Open a delivery online to cache its lines. Enter an explicit quantity for each line, including zero for a missing line. The backend determines partial delivery. Confirmed receipts, stock observations and quotation requests survive interruption through SQLite. Activity shows queued, server-recorded and review states. Review a rejected entry alongside the current PO or stock record before entering a corrected observation. Approval always requires a server response.

An offline stock observation is eligible to sync for 24 hours from capture. After that window HOVIN keeps the original observation in Activity, warns that it is stale and offers **Capture a fresh count**. The recovery creates a new observation and capture time. It never rewrites or silently drops the original queued record.

For a camera count, scan or enter a known product code, take one front-facing shelf photo and tap opposite corners of one package. Review highlighted same-size packages and edit the suggested number before confirming. Use manual entry for mixed packaging, occlusion, blank samples or differing scale. Shelf photos are decoded locally. The API receives the human-confirmed observation.
