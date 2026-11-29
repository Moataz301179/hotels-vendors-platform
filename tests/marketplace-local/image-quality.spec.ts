import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  MIN_IMAGE_DIMENSION,
  evaluateProductImage,
} from "../../lib/marketplace-local/image-quality";

const solid = (width: number, height: number, background: string | object) =>
  sharp({ create: { width, height, channels: 3, background } }).jpeg({ quality: 95 }).toBuffer();

const transparentWithCutOut = async () =>
  sharp({
    create: {
      width: 500,
      height: 500,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: Buffer.from('<svg width="260" height="320"><rect x="120" y="90" width="260" height="320" fill="#b22222"/></svg>'), top: 0, left: 0 }])
    .png()
    .toBuffer();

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
});
