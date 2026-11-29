import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  MIN_IMAGE_DIMENSION,
  evaluateProductImage,
} from "../../lib/marketplace-local/image-quality";

const solid = (width: number, height: number, background: string | object) =>
  sharp({ create: { width, height, channels: 3, background } }).jpeg({ quality: 95 }).toBuffer();

const transparentWithCutOut = async () => {
  // Varied product pixels keep this fixture a photo-like cut-out rather than
  // a flat block that the pixelation check would legitimately reject.
  const size = 500;
  const data = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      if ((x - 250) ** 2 + (y - 250) ** 2 <= 130 ** 2) {
        data[offset] = 150 + (x % 32);
        data[offset + 1] = 40 + (y % 48);
        data[offset + 2] = 30 + ((x + y) % 40);
        data[offset + 3] = 255;
      }
    }
  }
  return sharp(data, { raw: { width: size, height: size, channels: 4 } }).png().toBuffer();
};

const blackBacked = async (background = "#000000") =>
  sharp({
    create: { width: 500, height: 500, channels: 3, background },
  })
    .composite([{
      input: Buffer.from('<svg width="500" height="500"><circle cx="250" cy="250" r="130" fill="#d2691e"/></svg>'),
      top: 0,
      left: 0,
    }])
    .jpeg({ quality: 95 })
    .toBuffer();

const pixelAt = async (bytes: Buffer, x: number, y: number) => {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const offset = (y * info.width + x) * info.channels;
  return [data[offset], data[offset + 1], data[offset + 2]];
};

/**
 * Build raw pixels directly so the audit sees an exact defect rather than one
 * blurred by JPEG compression. The right-edge band is only 18px of 600px: it
 * must be measured at full resolution, not averaged into a small sample.
 */
const withRightEdgeStreak = async () => {
  const size = 600;
  const data = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 3;
      let colour = [255, 255, 255];
      if ((x - 250) ** 2 + (y - 300) ** 2 <= 100 ** 2) colour = [224, 205, 170];
      if (x >= size - 30 && x < size - 12) {
        const green = 150 + (y % 4) * 12;
        colour = [green - 60, green, green - 50];
      }
      data[offset] = colour[0];
      data[offset + 1] = colour[1];
      data[offset + 2] = colour[2];
    }
  }
  return sharp(data, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
};

const hardColourBlock = () =>
  solid(500, 500, { r: 210, g: 105, b: 30 });

const transparentWithColouredEdge = async () => {
  const size = 500;
  const data = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      let colour = [0, 0, 0, 0];
      if (x >= size - 30) colour = [120, 180, 120, 255];
      else if ((x - 250) ** 2 + (y - 250) ** 2 <= 120 ** 2) colour = [200, 60, 60, 255];
      data[offset] = colour[0];
      data[offset + 1] = colour[1];
      data[offset + 2] = colour[2];
      data[offset + 3] = colour[3];
    }
  }
  return sharp(data, { raw: { width: size, height: size, channels: 4 } }).png().toBuffer();
};

const pixelatedBlocks = () => {
  const size = 400;
  const data = Buffer.alloc(size * size * 3);
  const palette = [
    [110, 80, 60], [150, 110, 80], [190, 150, 110], [220, 200, 170],
    [120, 160, 110], [170, 200, 150], [110, 140, 190], [210, 140, 130],
  ];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const colour = palette[((x >> 3) + (y >> 3) * 7) % palette.length];
      const offset = (y * size + x) * 3;
      data[offset] = colour[0];
      data[offset + 1] = colour[1];
      data[offset + 2] = colour[2];
    }
  }
  return sharp(data, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
};

describe("image quality gate", () => {
  it("states and enforces a 400x400 minimum", async () => {
    expect(MIN_IMAGE_DIMENSION).toBe(400);
    const small = await evaluateProductImage(await solid(300, 300, "#ffffff"));
    expect(small.report.ok).toBe(false);
    expect(small.report.reason).toBe("IMAGE_TOO_SMALL");
    expect(small.report.localScore).toBe(0);

    const exact = await evaluateProductImage(await solid(400, 400, "#ffffff"));
    expect(exact.report.ok).toBe(true);
    expect(exact.report.checks.minResolution).toBe(true);
  });

  it("rejects extreme aspect ratios instead of stretching or cropping", async () => {
    const result = await evaluateProductImage(await solid(900, 400, "#ffffff"));
    expect(result.report.reason).toBe("BAD_ASPECT_RATIO");
    expect(result.report.aspectRatio).toBe(2.25);
  });

  it("composites transparent backgrounds on white", async () => {
    const result = await evaluateProductImage(await transparentWithCutOut());
    expect(result.report.ok).toBe(true);
    expect(result.report.background).toBe("transparent-composited");
    expect(result.report.composited).toBe(true);
    expect(await pixelAt(result.bytes, 5, 5)).toEqual([255, 255, 255]);
  });

  it("composites a black cut-out on white without erasing the product", async () => {
    const result = await evaluateProductImage(await blackBacked());
    expect(result.report.ok).toBe(true);
    expect(result.report.background).toBe("black-composited");
    expect(result.report.borderDarkFraction).toBeLessThan(0.12);
    expect(await pixelAt(result.bytes, 5, 5)).toEqual([255, 255, 255]);
    const center = await pixelAt(result.bytes, 250, 250);
    expect(center[0]).toBeGreaterThan(center[2]);
  });

  it("skips an image that still reads as dark-backed after compositing", async () => {
    // RGB 63 is too bright for the near-black cut-out mask but still reads as
    // a dark border, so the gate must reject rather than ship a black card.
    const result = await evaluateProductImage(await blackBacked("#3f3f3f"));
    expect(result.report.ok).toBe(false);
    expect(result.report.reason).toBe("BLACK_BACKGROUND_UNRESOLVED");
    expect(result.bytes.length).toBe(0);
  });

  it("scores clean square images 3, repaired cut-outs 2 and off-preference ratios lower", async () => {
    const clean = await evaluateProductImage(await solid(500, 500, "#ffffff"));
    expect(clean.report.localScore).toBe(3);

    const repaired = await evaluateProductImage(await blackBacked());
    expect(repaired.report.localScore).toBe(2);

    const wide = await evaluateProductImage(await solid(800, 500, "#ffffff"));
    expect(wide.report.ok).toBe(true);
    expect(wide.report.localScore).toBe(2);
  });

  it("audits every full-resolution pixel, not a 128px sample", async () => {
    const result = await evaluateProductImage(await withRightEdgeStreak());
    expect(result.report.fullResolution.auditedPixels).toBe(600 * 600);
    expect(result.report.fullResolution.whiteFraction).toBeGreaterThan(0.1);
  });

  it("rejects a narrow green smear repeated down the right edge", async () => {
    // This is the defect class of the reviewed "White Cheese with Jalapeno"
    // photo: an otherwise white product image with a green streak at the edge.
    const result = await evaluateProductImage(await withRightEdgeStreak());
    expect(result.report.ok).toBe(false);
    expect(result.report.reason).toBe("COLOR_STREAK_OR_SMEAR");
    expect(result.report.fullResolution.edgeChromaticCoverage).toBeGreaterThan(0.5);
    expect(result.report.fullResolution.edgeLineConsistency).toBe(1);
    expect(result.bytes.length).toBe(0);
  });

  it("rejects a hard single-colour block that survives as a cut-out", async () => {
    const result = await evaluateProductImage(await hardColourBlock());
    expect(result.report.ok).toBe(false);
    expect(result.report.reason).toBe("HARD_COLOR_BLOCK");
  });

  it("rejects a non-white background left at a composited edge", async () => {
    const result = await evaluateProductImage(await transparentWithColouredEdge());
    expect(result.report.ok).toBe(false);
    expect(result.report.reason).toBe("NON_WHITE_BACKGROUND");
    expect(result.bytes.length).toBe(0);
  });

  it("rejects heavy pixelation measured across 8x8 blocks", async () => {
    const result = await evaluateProductImage(await pixelatedBlocks());
    expect(result.report.ok).toBe(false);
    expect(result.report.reason).toBe("HEAVY_PIXELATION");
    expect(result.report.fullResolution.flatBlockFraction).toBe(1);
  });
});
