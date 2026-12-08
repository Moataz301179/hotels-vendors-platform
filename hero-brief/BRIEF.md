# Hero rebuild brief: hotelsvendors.com homepage

You are taking over the homepage hero for Hotels Vendors (Egyptian hotel procurement platform).
The previous attempt by another agent produced a light collage hero. The owner rejected it.
Read this whole file before touching anything.

## The owner's words, verbatim

"Dino not this one ,,the theme is a dark theme and please I think you better give it to an opcode agent and let it installing GitHub skill awesome-design-md"

Interpretation: the theme is DARK. The light hero is not accepted. Use the `awesome-design-md`
skill (installed at ~/.config/opencode/skills/awesome-design-md) to pick a design system that
fits a dark, premium, hotel-facing product, and build from its DESIGN.md tokens.

## What exists today

- Repo: /root/build-0fff356c, branch `feat/home-hero-board`.
- Hero component: `components/marketing/home-hero-collage.tsx` (client component, injects its own CSS).
  Wired into `components/marketing/homepage-editorial.tsx`, replacing `HomeHeroPortfolio`.
- `SiteNav` is suppressed on `/` by `components/marketing/hide-on-home.tsx`.
- Owner's seven photographs, native size, at `public/hv-hero/m1.jpeg` ... `m7.jpeg`:
  m1 736x981 buffet counter; m2 736x1104 breakfast buffet; m3 736x1104 commercial kitchen;
  m4 736x1104 bathroom amenities; m5 736x981 poolside lounger; m6 735x490 tabletop flat lay;
  m7 736x920 housekeeping linen.
- The layout template the owner sent is `hero-brief/template.png` (2160x1564, a Plnty screenshot).
- Two reference screenshots of what he means by dark: `hero-brief/ref-board-dark.png` (his own board
  page at :8096, dark chess-lobby hero with the logo mark) and `hero-brief/ref-live-dark.png`
  (the live site hero: dark lobby photograph, serif headline, two pills).
- Staged build currently on port 3009 only. Nothing is deployed.

## Hard constraints from the owner (do not break any of these)

1. Dark theme. The ground is dark, not the cream #F7F5EE the last attempt used. Cream may appear
   only as text or as a small surface if the chosen DESIGN.md calls for it.
2. No crop of any photograph, ever. Each image shows its full frame.
3. No image drawn larger than its own file's pixels. Downscale only. Measure from the file's real
   dimensions, never from a bounding box inflated by a CSS transform.
4. No tint, overlay, gradient, veil or filter on his photographs. They are shown as they are.
5. Palette, exactly these values, no substitutes:
   #F7F5EE, #EFECE3, #DDD7C8, #171615, #57534E, #18181B, #212125, #2F2F35, #B8B2A6,
   gold #B6923B. Gold is decorative only (hairlines, dots, rules) and only on dark surfaces.
   Never gold on a light ground.
6. Brand title big, and his slogan "Know what you are spending before you spend it." stays as the
   subline. The locked headline is "The full procurement system built for Egyptian hotels."
7. Two pills: Hotels (primary) and Suppliers (secondary).
8. A registry mark band under the hero: real supplier names as text marks, not half-empty logo boxes.
   No invented logos. Two rows of three, no name truncated, no overlap.
9. No Plnty text or branding anywhere in the page.
10. Buyer-facing surfaces never name or show the supplier before an award.
11. Nothing invented: no invented copy, counts, statistics or product claims. Any number on the page
    must come from a live source or the owner's own words.

## The motion he asked for, and the corrections he made along the way

The hero carries a motion. It was iterated with the owner many times; this is the final state:

- The opening frame is his template composition: dark ground, big brand title, his slogan, the two
  pills, and his seven photographs composed as a band. This frame is STILL. It does not rotate.
- After it, the motion turns one photograph at a time, never the whole band at once.
- Each turn is a full 360 degree rotation about the image's own vertical axis, reading like a page
  turning: the face curls away, passes edge on, shows its back, and comes back to the plane while
  the next face takes its place.
- rotateY only for the turn, with transform-origin at each face's own centre. Not a hinge on an edge,
  not a translateY, not a cross-fade.
- A small rotateX lay-back of about 10 degrees (8 to 12 acceptable) so the face reads as a surface
  with depth while it turns. Flat at rest.
- Perspective on the parent, 1200 to 1400.
- The next face waits behind the plane on Z, about 40px, and comes forward as the turn completes.
  The depth belongs to the incoming face, not the outgoing one.
- Shading that sells the curl: a light shift across the face as it turns, clipped to the image box,
  never painted across the full section width.
- The turn is scrubbed by scroll position, not played on a timer, so scrolling back turns it back at
  the speed of the scroll. Equivalent of about 900ms of turn at a normal scroll.
- An ease-out settle, then a snap to the nearest face so it never rests half turned, with a small
  overshoot of about 3 degrees past the resting angle and back, once, no second bounce.
- Direction alternates each turn.
- Only one motion on the page. No other animated element competes with it.

## What to produce first

Do not deploy. Do not touch ports 3008, 3010, the live release, or the staging nginx.

First deliverable, written to `hero-brief/HERO-PLAN.md` in the repo, then stop:

1. Which style you picked from the awesome-design-md library and why it fits a dark premium
   hotel-procurement hero. Name the DESIGN.md path you read.
2. The dark hero composition: ground colour, type scale for the headline and subline, the two pills,
   how the seven photographs are composed in the opening frame (each card's CSS width and height and
   the scale factor against its file), and where the registry band sits.
3. How the 360 turn is implemented, concretely: the transform values at 0, 25, 50, 75 and 100 percent
   of a turn, the shading element and where it is clipped, the scroll distance per face.
4. The files you will change, and the exact palette tokens you will use, mapped to the approved hex
   values above.
5. Anything in the brief you believe cannot be met, stated plainly, before you build.

Build nothing until that plan is reviewed.
