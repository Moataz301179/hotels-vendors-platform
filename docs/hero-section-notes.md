# Hero section notes

## Known limitation: the counters sit below the fold at exactly 1440x900

At 1440x900 the header is 64px tall and the hero frame is 900px tall, so the frame
alone ends at y=964, 64px past the fold, before the counters are counted. The
counters occupy y=902 to y=964.

Bringing them into the first screen at that exact viewport would need the frame at
about 792px, and an 8:5 plate cannot fill a 1440x792 frame without cropping 108px
off the plate's height or letterboxing its sides. Cropping would cut into the
pieces and letterboxing breaks the full-bleed frame, so neither was done.

Decision, as given: the frame stays as approved and the counters stay below the
fold at exactly 1440x900. Not a bug to fix later without a new decision.

## The owner's five plates

The five files he supplied are one room, not five scenes:

- `hero-01-hotel`: RGBA, opaque over columns 0 to 2061 of 2880 (0 to 71.6%).
- `hero-02-atrium`: RGBA, opaque over columns 2062 to 2879 (71.6% to 100%).
- `hero-03-pieces`: RGBA, 7.8% opaque, the chess pieces on their own plane.
- `hero-colour`, `hero-colour2`: the same room flattened, differing only in the
  knight's sharpness.

The two alpha channels sum to exactly 1.00 everywhere: no overlap, no gap, a single
cut between column 2061 and 2062. Composited in the order above they make one clean
full frame with no visible seam.

The hero currently uses only the two flattened frames, with a gaussian blur baked
into the right 68 to 96 percent ramp of each file. That is a pool of one room shown
twice, and the rotation cannot honestly show four scenes from this material.

Whether the pieces were meant to move on their own plane is with the owner. If the
layers go back in, the pieces plane moves and the room stops rotating, so the turn
is a removable motion rather than something the hero is built around.
