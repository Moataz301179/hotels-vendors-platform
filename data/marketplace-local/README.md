# Local-only marketplace catalogue seed — pending rights

This directory belongs to Part B slice 1 and is **not publishable**.

- `catalogue-seed.json` — 148 products copied from the 200 named/supplied rows of
  `/Users/Moatazi/hv-work/stage-catalog/manifest.csv`. Every record carries
  `rightsStatus: "PENDING_RIGHTS"` and `localOnly: true`. No supplier name,
  source URL, stock or price is stored here.
- `quarantine.json` — 52 rows the mapping file cannot place or whose local photo
  is missing. Nothing was guessed into a department.
- `photos-pending-rights/` — the 148 real local JPEGs actually listed. These are
  copied from the stage image folder; no network fetch was performed.

**Do not add these images to `public/`, do not serve them from a deployed route,
and do not publish them.** Rights are pending review. The only viewer is the
development-only page `/marketplace/local-preview`, which returns 404 outside
`next dev` and embeds resized bytes directly in the server response.

Rebuild the seed with:

```
npx tsx scripts/build-marketplace-local-seed.ts
```
