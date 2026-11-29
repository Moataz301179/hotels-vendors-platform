# Local-only marketplace catalogue seed — pending rights

This directory belongs to Part B slice 1 and is **not publishable**.

- `catalogue-seed.json` — 114 products copied from the 200 named/supplied rows of
  `/Users/Moatazi/hv-work/stage-catalog/manifest.csv`. Every record carries
  `rightsStatus: "PENDING_RIGHTS"` and `localOnly: true`. No supplier name,
  source URL, stock or price is stored here.
- `quarantine.json` — 86 withheld rows: 51 with no registry mapping, 1 with no
  local photo, 23 below the 400x400 image minimum, and 11 whose background still
  read as black-backed after compositing. Nothing was guessed into a department.
- `photos-pending-rights/` — the 114 local JPEGs actually listed. Where a source
  was a cut-out on black, the border-connected black region was composited on
  white with a soft edge; 13 images were repaired this way. No network fetch was
  performed.

**Do not add these images to `public/`, do not serve them from a deployed route,
and do not publish them.** Rights are pending review. The only viewer is the
development-only page `/marketplace/local-preview`, which returns 404 outside
`next dev` and embeds resized bytes directly in the server response.

Rebuild the seed with:

```
npx tsx scripts/build-marketplace-local-seed.ts
```

## Image quality gate

`lib/marketplace-local/image-quality.ts` runs in the seed builder and again
before a card photo is embedded. The threshold is stated in code:
`MIN_IMAGE_DIMENSION = 400` (both width and height). Extreme aspect ratios
outside 0.5–2.0 are also rejected; card images render with `object-fit: contain`
on white so nothing is stretched or cropped.

Transparent images are flattened on white. A near-black cut-out is detected from
a dark, achromatic border, composited on white, then re-checked; if the border
still reads dark, the product is skipped. `quarantine.json` records the reason
and image detail for each rejection.

`qualityScore` is the effective rotation score: a crawl v4 `quality_score` (1-3)
wins when present. Until that column lands, the seed records a `localScore`
derived from the checks alongside `localQualityScore`, `sourceQualityScore` and
`qualityBasis` so the two can be reconciled. This rebuild: 82 local score 3,
27 score 2, 5 score 1; no crawl scores were present in the stage manifest.

Verification: `npx vitest run --config vitest.marketplace-local.config.ts` and
`npx tsc --noEmit -p tsconfig.json`. Preview: `npm run dev` then
`/marketplace/local-preview?seed=2026-11-29`.
