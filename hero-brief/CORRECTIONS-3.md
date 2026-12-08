# Corrections pass 3 — dark hero

Commit `c18b7168` is staged on 3009 and passes all 15 verifier checks. The
collage no longer rotates, the registry is six names in two rows, the primary
pill is filled. Three composition problems remain, all visible in the frames.

## 1. Each photograph must carry its own line. It is missing entirely.

The owner's rule: each image carries its own marketing line, revealed as the
motion turns to it. Right now the turning faces are a photograph and nothing
else. Put the line back, one per photograph, exactly these, they are approved
copy:

m1 buffet counter: "Buffet stock, priced per item."
m2 breakfast buffet: "Breakfast supply, one order."
m3 commercial kitchen: "Kitchen equipment, sourced and tracked."
m4 guest amenities: "Amenities, restocked on time."
m5 poolside: "Poolside stock, one order."
m6 tabletop: "Tableware, matched to the menu."
m7 housekeeping linen: "Linen, counted per order."

Set it in the same face as the photograph, cream on the dark ground, below the
image or beside it, never on top of the photograph itself.

## 2. The photo act is too empty.

A single portrait photograph about 350 by 560px floats in a 1440px dark field
with nothing around it. That reads as a slide, not a composed hero. Give the act
a composition: the photograph larger in the frame (aim for 60 to 70 percent of
the viewport height at 1440, still never above its own pixel size), the line set
at a readable size beside or under it, and the dark space used on purpose, for
example the line on one side and the photograph on the other, or the photograph
centred with the line beneath it and the registry caption line at the base.

## 3. The opening frame runs past the fold.

At 1440x900 the collage band is cut off at the bottom edge: the cards continue
below the viewport. The opening frame should read as one whole composition
inside the first screen, band included, so the hero is a single frame and not a
scroll.

## Rules that do not change

No crop. No image above its own pixels. No tint, filter, veil or gradient on his
photographs at rest. Dark ground #171615. Palette as approved, gold only as a
hairline and a dot on dark. No Plnty text. No supplier named as an offer before
award. One motion on the page only.

Touch no port, stage nothing, deploy nothing, restart nothing. Run `npm run
build` until it passes, commit on `feat/home-hero-board`, append to
`hero-brief/BUILD-NOTES.md`, and stop.
