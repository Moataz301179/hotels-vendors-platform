# Corrections pass 2 — dark hero

Commit `1b6f5d44` is staged on port 3009 and verified. It passes the dark ground,
no-crop, no-upscale, no-filter, no-tint, no-Plnty and gold-on-dark checks. Four
things to fix, in this order. Nothing else in the build changes.

## 1. The opening collage must not turn. This is the one real defect.

Measured on the staged build: at 160px into the pinned section, face 0 is at
`rotateY 56deg` with the next face waiting at `rotateY 0`. The collage is the
thing that turns, so the first motion on the page is the whole band rotating.
The owner rejected exactly that.

The rule: frame 0, the collage of all seven photographs, is still. It never
rotates. The first turn is between the first photograph and the second
photograph, so the first thing that turns is one image. Entering the pinned
section may hand over from the collage to the first photograph, but that handover
must not be a rotation of the collage: cut to it, or fade it, and let the
rotations begin from the photographs.

So the turn set is the photographs only. Face 0 out of the rotation entirely.

## 2. The registry band is six names in two rows of three.

Measured: seven names in three rows. The owner asked for two rows of three, no
truncation, no overlap. Drop to the six that fit and keep two rows.

## 3. The two pills.

In his template the primary pill is filled and the secondary is outlined. Right
now both read as outlined hairlines on the dark ground. Make the primary clearly
filled (cream ground with dark text is the safest read on #171615) and the
secondary a hairline outline. Both are the same height and the primary sits left.

## 4. The collage composition.

Measured from the frame: the cards are evenly spaced with visible gaps, so the
band reads as a row of pictures rather than a composed scatter. In his template
the cards overlap each other, cross at slight angles, and several run off the
left and right edges of the frame. Tighten the spacing so neighbours overlap by
20 to 60px, keep the tilts, keep the edge bleed, keep every frame whole and
unscaled.

## Rules that do not change

No crop. No image drawn above its file's pixels. No tint, filter, veil or
gradient on his photographs at rest. Dark ground. Palette as approved, gold only
as a hairline and a dot on dark. No Plnty text. No supplier named as an offer
before award.

Do not touch any port, do not stage, do not deploy, do not restart anything.
Run `npm run build` until it passes, commit on `feat/home-hero-board`, append what
you changed to `hero-brief/BUILD-NOTES.md`, and stop.
