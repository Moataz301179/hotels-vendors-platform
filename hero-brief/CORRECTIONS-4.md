# Corrections, pass 4

You are editing the homepage hero of hotelsvendors.com on branch feat/home-hero-board in /home/ocagent/work/hv-darkhero. Three defects were measured on the built page at 1440x900. Fix these three. Change nothing else.

## 1. Two per-image lines print on top of each other during the turn
At the mid-turn frame the outgoing line and the incoming line are both on screen and drawn over one another: "Buffet stock, priced per item." and "Breakfast supply, one order." land in the same place and neither can be read.

Exactly one line may be visible at any moment: the line that belongs to the face in front. Tie each line's opacity to its own face's front-ness, and let the outgoing line be gone before the incoming one appears. Two line boxes must never overlap at any scroll position.

## 2. The opening frame does not fit the first screen
Measured at 1440x900: the collage stage is 1558px tall, so the opening frame runs past the fold and the bottom half of the first screen is an empty dark band.

The whole opening composition, photographs and their lines, must fit inside 900px at 1440x900, with no empty band under it.

## 3. The leftmost photograph is clipped by the edge of the screen
At 1440 wide the leftmost photograph is cut by the left edge of the viewport. No photograph may be clipped by its container or by the viewport edge.

## Keep, unchanged
- The seven lines, verbatim, one per photograph: Buffet stock, priced per item. / Breakfast supply, one order. / Kitchen equipment, sourced and tracked. / Amenities, restocked on time. / Poolside stock, one order. / Tableware, matched to the menu. / Linen, counted per order.
- The dark ground (measured rgb(23, 22, 21)), his headline "The full procurement system built for Egyptian hotels." and his subline "Know what you are spending before you spend it."
- No image drawn larger than its own file's pixels. No crop. No filter. No tint or veil over a photograph.
- Gold only as hairlines or dots, and only on dark surfaces.
- No supplier names in the hero.

## Build
Use the throwaway build env, never production secrets:

    cd /home/ocagent/work/hv-darkhero
    set -a; . ./.env.build; set +a; npm run build

Then commit on feat/home-hero-board and append to hero-brief/BUILD-NOTES.md. Do not start, stop or touch any port. Do not deploy. Do not touch /var/www or /root.
