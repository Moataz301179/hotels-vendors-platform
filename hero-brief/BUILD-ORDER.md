# BUILD ORDER — dark hero, second pass

You wrote `hero-brief/HERO-PLAN.md`. It is reviewed. This file answers the three
things you flagged and gives the visual description you could not get from the
images, because your model cannot view images. Read this whole file before you
build.

## Answers to the three flags in §5 of your plan

**1. The images you could not see.** Described below in words. Treat this as the
visual spec; it replaces "check against template.png".

**2. "No gradient on images" against the turn shading.** Not a conflict once the
two are separated by state. The owner's rule is that his photographs are never
tinted: at rest, on the opening frame, and on every settled face, there is no
overlay, veil, filter or gradient of any kind. The curl shading exists only
*while a face is turning*, is zero at rest, and is clipped to that face's own
image box. A verifier samples the page at rest and must find nothing painted over
an image. Build it that way.

**3. Registry names against "no supplier before award".** Not a conflict. That
rule is about a buyer's request for quote: a buyer never sees which suppliers are
bidding, and never sees an offer attributed to a supplier, before the award. A
public directory of registry members is a different thing, and the owner asked
for it in as many words: the mark band under the hero is the registry names as
text marks. Use the registry names you already found in
`lib/registry/registry-supplier-logos.ts`, as text, two rows of three, no logo
boxes.

## The visual spec, in words

**The template he sent (`hero-brief/template.png`), which is a Plnty screenshot
and is a LAYOUT reference, not a colour reference.** Light ground. One very large
two-line headline in a tight geometric sans, optically centred, occupying about
a third of the frame width on each side. Under it, a two-line subline in a
smaller grey sans. Under that, two pills side by side, the left one filled dark
with a small arrow after the label, the right one outlined on the ground colour.
Under the pills, a single row of partner marks in flat grey, evenly spaced,
about 60 percent of the frame width. Then the collage: seven to nine rounded
cards of different sizes, each tilted a few degrees, overlapping and crossing each
other, several bleeding off the left and right edges of the frame, each with its
own small caption chip in a corner, and a faint checkered pattern on the ground
behind them. Nothing is centred in the collage; it reads as a scatter that was
composed by hand. That is the composition to keep. Only the colours change.

**His dark reference, the live site hero (`hero-brief/ref-live-dark.png`).** A
white navigation bar sits at the very top with the logo lockup at the left, the
menu across the middle and a search field at the right. Below it, a full-bleed
dark hotel lobby photograph fills the rest of the frame: a grand atrium, tall
arched windows, chandeliers, a polished floor. The headline is cream, in a high
contrast serif with fine strokes and sharp serifs, set on two lines, very large,
centred. Under it a bold sans subline, then a line in italic serif. Then the two
pills: the left one filled in a muted plum with cream text, the right one
outlined in cream on the photograph. Everything sits directly on the photograph
with no card or panel behind it. This is the colour temperature and the type
contrast he means by dark.

**His own board page (`hero-brief/ref-board-dark.png`).** Near-black ground, the
same lobby photograph pushed far back and heavily blurred so it reads as texture
and not as content. A small cream wordmark centred, wide-tracked uppercase, with
a small mark beside it. Around it, small uppercase mono labels in a dim grey, set
wide: solution names along the top, a supplier count and a product count at the
lower left, and the line "know what you are spending before you spend it" in small
wide caps near the bottom. Almost nothing is bright; the eye lands on the wordmark
and on the photograph's depth. This is the restraint he likes, and it is the
argument for the style you picked.

**What that means for our hero.** Dark ground, and his seven photographs are the
only photographic content and are never dimmed. Big cream headline, serif if the
project already has a display serif, otherwise the existing heading face at a
large size with tight tracking. Subline in a muted warm grey. Two pills, the
primary filled, the secondary outlined in a hairline. Gold appears only as a
hairline and a dot, on dark, as you proposed. The collage keeps the template's
scatter, tilt and edge bleed. The registry band is small wide-tracked mono text
in two rows of three.

## How it gets to the port, and what you must not touch

You do not touch any port. Do not start, stop, swap or restart anything. Do not
run the staging scripts. Do not touch nginx, pm2, port 3008, port 3010, or the
live release. The parent agent stages your build to port 3009 and runs the
verifier; your job ends at a committed, building branch.

## What to do now

1. Build the dark hero as your plan describes, in
   `components/marketing/home-hero-collage.tsx`, keeping the existing component
   contract and the existing wiring in `homepage-editorial.tsx`. You may rename
   internals but not break the page.
2. Keep the motion exactly as the brief states: still opening frame, then one
   photograph turning at a time, full 360 about its own vertical axis, 10 degree
   lay-back, perspective 1200 to 1400, the incoming face waiting 40px behind the
   plane and coming forward, shading clipped to the image box and zero at rest,
   scroll-scrubbed with reverse, alternating direction, 3 degree overshoot once.
3. No crop, no upscale above the file's own pixels, no tint at rest.
4. Run `npm run build` and make it pass. Fix only what you break; there is a
   known pre-existing red on this branch and you leave it alone.
5. Commit on the current branch `feat/home-hero-board` with a clear message.
6. Write `hero-brief/BUILD-NOTES.md`: what you changed, the measured scale factor
   of each card against its file, the transform values at 0/25/50/75/100 percent
   of a turn, the scroll distance per face, and anything in this order you could
   not do.
7. Stop. Do not stage, do not deploy, do not restart anything.

The verifier that will judge the staged result checks: served sha, dark ground
(luminance under 0.25), every one of his images loading with natural size at or
above its drawn size, no crop (contained at its own ratio), no CSS filter, nothing
painted over an image at rest, registry names legible in rows with no overlap and
no clipping, no Plnty text, gold only on dark surfaces, the opening frame still,
two faces visible during a turn with the incoming one at negative Z, the turn
being a rotateY rotation, and a settle onto one face.
