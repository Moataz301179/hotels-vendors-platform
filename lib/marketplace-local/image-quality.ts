/**
 * Image quality gate for the local-only catalogue preview.
 *
 * The gate runs in the seed builder (before a product is listed) and again in
 * the photo reader (before a photo is embedded in a card). A product whose
 * image fails any check is quarantined; it is never replaced with art or a
 * different product's photo.
 *
 * `sharp` is used for metadata, sampling and compositing. Nothing here touches
 * the taxonomy, the sidebar, the card copy or the theme.
 */

import sharp from "sharp";

/** Hard minimum: reject any image below 400x400 pixels. */
export const MIN_IMAGE_DIMENSION = 400;

/** Cards render with object-fit: contain, but extreme crops still fail. */
const MIN_ASPECT_RATIO = 0.5;
const MAX_ASPECT_RATIO = 2;
const PREFERRED_MIN_ASPECT_RATIO = 0.75;
const PREFERRED_MAX_ASPECT_RATIO = 4 / 3;

/** A near-black cut-out: border pixels are dark and achromatic. */
const NEAR_BLACK_MAX_CHANNEL = 60;
const NEAR_BLACK_MAX_CHROMA = 30;
const DARK_BORDER_LUMINANCE = 64;
const CUT_OUT_BORDER_FRACTION = 0.6;
const RESIDUAL_BORDER_FRACTION = 0.12;
const TRANSPARENT_ALPHA_MAX = 16;
const TRANSPARENT_FRACTION = 0.05;
const SAMPLE_SIZE = 128;

export type ImageRejectReason =
  | "IMAGE_UNREADABLE"
  | "IMAGE_TOO_SMALL"
  | "BAD_ASPECT_RATIO"
  | "BLACK_BACKGROUND_UNRESOLVED";

export type ImageBackground =
  | "light"
  | "transparent-composited"
  | "black-composited";

export type ImageQualityReport = {
  ok: boolean;
  reason: ImageRejectReason | null;
  width: number;
  height: number;
  aspectRatio: number | null;
  background: ImageBackground | "unresolved";
  checks: {
    minResolution: boolean;
    aspectRatio: boolean;
    background: boolean;
  };
  /** 0 means rejected; 1-3 can be reconciled with crawl v4's quality_score. */
  localScore: 0 | 1 | 2 | 3;
  borderDarkFraction: number | null;
  transparentFraction: number | null;
  composited: boolean;
};

export type EvaluatedImage = {
  report: ImageQualityReport;
  /** White-backed bytes, ready to be written/copied into the local photo set. */
  bytes: Buffer;
};

type Sample = {
  borderDarkFraction: number;
  transparentFraction: number;
};

function rejected(
  reason: ImageRejectReason,
  width = 0,
  height = 0,
  sample: Sample | null = null,
): EvaluatedImage {
  const aspectRatio = width > 0 && height > 0 ? width / height : null;
  return {
    bytes: Buffer.alloc(0),
    report: {
      ok: false,
      reason,
      width,
      height,
      aspectRatio,
      background: "unresolved",
      checks: {
        minResolution: width >= MIN_IMAGE_DIMENSION && height >= MIN_IMAGE_DIMENSION,
        aspectRatio:
          aspectRatio !== null &&
          aspectRatio >= MIN_ASPECT_RATIO &&
          aspectRatio <= MAX_ASPECT_RATIO,
        background: false,
      },
      localScore: 0,
      borderDarkFraction: sample?.borderDarkFraction ?? null,
      transparentFraction: sample?.transparentFraction ?? null,
      composited: false,
    },
  };
}

async function sampleImage(bytes: Buffer): Promise<Sample> {
  const { data, info } = await sharp(bytes)
    .ensureAlpha()
    .resize(SAMPLE_SIZE, SAMPLE_SIZE, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const edge = Math.max(2, Math.floor(SAMPLE_SIZE * 0.05));
  let borderCount = 0;
  let borderDark = 0;
  let transparent = 0;

  for (let y = 0; y < SAMPLE_SIZE; y += 1) {
    for (let x = 0; x < SAMPLE_SIZE; x += 1) {
      const offset = (y * SAMPLE_SIZE + x) * info.channels;
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      const alpha = data[offset + 3];
      if (alpha <= TRANSPARENT_ALPHA_MAX) transparent += 1;
      if (x < edge || y < edge || x >= SAMPLE_SIZE - edge || y >= SAMPLE_SIZE - edge) {
        borderCount += 1;
        if ((r + g + b) / 3 < DARK_BORDER_LUMINANCE) borderDark += 1;
      }
    }
  }

  return {
    borderDarkFraction: borderDark / borderCount,
    transparentFraction: transparent / (SAMPLE_SIZE * SAMPLE_SIZE),
  };
}

/**
 * Replace only the near-black region connected to the border. A flood fill
 * keeps dark product detail intact; a short blur feathers the cut-out edge so
 * it does not read as a pixelated black halo on white.
 */
async function compositeCutOutOnWhite(
  bytes: Buffer,
  width: number,
  height: number,
): Promise<Buffer> {
  const { data, info } = await sharp(bytes)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const channels = info.channels;
  const pixels = width * height;
  const visited = new Uint8Array(pixels);
  const queue = new Int32Array(pixels);
  let head = 0;
  let tail = 0;

  const isNearBlack = (offset: number) => {
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const max = Math.max(r, g, b);
    return max <= NEAR_BLACK_MAX_CHANNEL && max - Math.min(r, g, b) <= NEAR_BLACK_MAX_CHROMA;
  };
  const push = (pixel: number) => {
    if (visited[pixel]) return;
    visited[pixel] = 1;
    queue[tail] = pixel;
    tail += 1;
  };

  for (let x = 0; x < width; x += 1) {
    if (isNearBlack(x * channels)) push(x);
    const bottom = (height - 1) * width + x;
    if (isNearBlack(bottom * channels)) push(bottom);
  }
  for (let y = 0; y < height; y += 1) {
    const left = y * width;
    const right = left + width - 1;
    if (isNearBlack(left * channels)) push(left);
    if (isNearBlack(right * channels)) push(right);
  }

  while (head < tail) {
    const pixel = queue[head];
    head += 1;
    const x = pixel % width;
    const y = (pixel - x) / width;
    if (x > 0 && isNearBlack((pixel - 1) * channels)) push(pixel - 1);
    if (x < width - 1 && isNearBlack((pixel + 1) * channels)) push(pixel + 1);
    if (y > 0 && isNearBlack((pixel - width) * channels)) push(pixel - width);
    if (y < height - 1 && isNearBlack((pixel + width) * channels)) push(pixel + width);
  }

  const raw = Buffer.alloc(pixels * 4);
  for (let pixel = 0; pixel < pixels; pixel += 1) {
    const source = pixel * channels;
    const target = pixel * 4;
    raw[target] = data[source];
    raw[target + 1] = data[source + 1];
    raw[target + 2] = data[source + 2];
    raw[target + 3] = visited[pixel] ? 0 : 255;
  }

  return sharp(raw, { raw: { width, height, channels: 4 } })
    .blur(0.6)
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 88 })
    .toBuffer();
}

async function flattenTransparency(bytes: Buffer): Promise<Buffer> {
  return sharp(bytes)
    .rotate()
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 88 })
    .toBuffer();
}

/** Local 1-3 score: resolution + native light background + preferred aspect. */
function scoreFor(background: ImageBackground, aspectRatio: number): 1 | 2 | 3 {
  const preferredAspect =
    aspectRatio >= PREFERRED_MIN_ASPECT_RATIO && aspectRatio <= PREFERRED_MAX_ASPECT_RATIO;
  const nativeLight = background === "light";
  return (1 + (nativeLight ? 1 : 0) + (preferredAspect ? 1 : 0)) as 1 | 2 | 3;
}

/**
 * Evaluate one image and return white-backed bytes for accepted products.
 * Rejected products return an empty byte buffer and a recorded reason.
 */
export async function evaluateProductImage(bytes: Buffer): Promise<EvaluatedImage> {
  let width = 0;
  let height = 0;
  let sample: Sample;
  try {
    const pipeline = sharp(bytes, { failOn: "error" });
    const metadata = await pipeline.metadata();
    width = metadata.width ?? 0;
    height = metadata.height ?? 0;
    if (!width || !height) return rejected("IMAGE_UNREADABLE");
    sample = await sampleImage(bytes);
  } catch {
    return rejected("IMAGE_UNREADABLE");
  }

  if (width < MIN_IMAGE_DIMENSION || height < MIN_IMAGE_DIMENSION) {
    return rejected("IMAGE_TOO_SMALL", width, height, sample);
  }

  const aspectRatio = width / height;
  if (aspectRatio < MIN_ASPECT_RATIO || aspectRatio > MAX_ASPECT_RATIO) {
    return rejected("BAD_ASPECT_RATIO", width, height, sample);
  }

  let background: ImageBackground = "light";
  let normalized = bytes;
  if (sample.transparentFraction > TRANSPARENT_FRACTION) {
    normalized = await flattenTransparency(bytes);
    background = "transparent-composited";
  } else if (sample.borderDarkFraction >= CUT_OUT_BORDER_FRACTION) {
    normalized = await compositeCutOutOnWhite(bytes, width, height);
    background = "black-composited";
  }

  const after = await sampleImage(normalized);
  const backgroundOk =
    after.borderDarkFraction < RESIDUAL_BORDER_FRACTION &&
    (background === "light" || after.transparentFraction <= TRANSPARENT_FRACTION);
  if (!backgroundOk) {
    return rejected("BLACK_BACKGROUND_UNRESOLVED", width, height, after);
  }

  return {
    bytes: normalized,
    report: {
      ok: true,
      reason: null,
      width,
      height,
      aspectRatio,
      background,
      checks: { minResolution: true, aspectRatio: true, background: true },
      localScore: scoreFor(background, aspectRatio),
      borderDarkFraction: after.borderDarkFraction,
      transparentFraction: after.transparentFraction,
      composited: background !== "light",
    },
  };
}
