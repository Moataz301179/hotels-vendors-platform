# Automated pixel audit — Arabic RTL and rendering

**Producer:** orchestrator (capture + measurement harness)
**Scope:** `docs/design/wizard/shots/` only. Local worktree only. No deploy/push.

**Why this exists:** the available subagents could not accept image input (Brand Guardian and Reality Checker declared this explicitly; the UI Finish-Gate Reviewer call was blocked by tool permission). To avoid a false PASS on Arabic, rendering was verified programmatically at the pixel and font-table level rather than by subjective glance.

## Method

1. **Screenshot integrity** — every mobile/AR capture is 390×844, non-blank, and has >500 luminance-ink pixels (`analyze-pixels.py`).
2. **RTL alignment from pixels** — for each screen, the H1 band from the live layout was cropped out of the PNG and the leftmost/rightmost text-ink columns measured. EN H1 ink starts at x=24–25 px; AR H1 ink ends at 25–26 px from the right edge. This is measured in the rendered pixels, not inferred from `dir`.
3. **Arabic actually rendered** — EN and AR captures of the same track/screen differ by 4.0%–10.2% of pixels. Identical screenshots would indicate Arabic did not render.
4. **No tofu / no missing glyphs** — the bundled WOFF2 fonts were parsed with `fontTools`. All 43 unique Arabic code points used in `app.js` are present in both `NotoSansArabic-var.woff2` and `NotoNaskhArabic-var.woff2` (0 missing), and both fonts contain Arabic shaping features `init`, `medi`, `fina`, `rlig`, `liga`.
5. **Fonts loaded** — `document.fonts` reports `Noto Sans Arabic` and `Noto Naskh Arabic` as `loaded`; `document.fonts.check('16px "Noto Naskh Arabic"')` and `'16px "Noto Sans Arabic"'` both return `true`; computed H1 font-family resolves to `"Noto Naskh Arabic", "Source Serif 4", Georgia, serif` in Arabic.
6. **Mixed-direction tokens** — `Solver`, phone numbers, SMS code, and `CHV000` compute to `direction: ltr` with `unicode-bidi: isolate`, and are contained inside their Arabic line boxes.

## Results

| Track / screen | EN H1 left margin | AR H1 right margin | EN↔AR pixel diff |
|---|---|---|---|
| supplier / hook | 25 px | 25 px | 9.75% |
| supplier / name | 24 px | 25 px | 4.87% |
| supplier / role | 24 px | 25 px | 5.80% |
| supplier / approve (No) | 25 px | 25 px | 10.23% |
| supplier / account | 25 px | 26 px | 7.92% |
| supplier / sms | 25 px | 26 px | 4.05% |
| supplier / verified | 25 px | 25 px | 5.55% |
| hotel / hook | 25 px | 25 px | 7.80% |
| hotel / name | 24 px | 25 px | 5.43% |
| hotel / role | 24 px | 25 px | 6.59% |
| hotel / approve (No) | 25 px | 25 px | 9.88% |
| hotel / account | 25 px | 26 px | 7.90% |
| hotel / sms | 25 px | 26 px | 4.02% |
| hotel / verified | 25 px | 25 px | 5.84% |

Issues: **0** from `analyze-pixels.py`; **0** from `verify-visual.cjs` across 42 live renders.

## Limitation

This is objective pixel/geometry evidence, not a human aesthetic or native-language sign-off. It proves Arabic glyphs are present, shaped, right-aligned, and not clipped at the measured H1 band; it does not replace a native Arabic copy review before production.
