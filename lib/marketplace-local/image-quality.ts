/**
 * Image quality gate for the local-only catalogue preview.
 *
 * The gate runs in the seed builder (before a product is listed) and again in
 * the photo reader (before a photo is embedded in a card). A product whose
 * image fails any check is quarantined; it is never replaced with art or a
 * different product's photo.
 *
 * Every image is decoded and inspected at its original, full resolution. The
 * old 128px border sample could miss a narrow colour streak or a flat cut-out
 * residue; this audit measures the whole pixel grid instead. `sharp` is used
 * for decoding, metadata and compositing. Nothing here touches the taxonomy,
 * the sidebar, the card copy or the theme.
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

/** Full-resolution defect thresholds. Colours are quantised to 16 levels. */
const WHITE_FLOOR = 245;
const CHROMATIC_MIN = 25;
const EDGE_BAND_FRACTION = 0.05;
const HARD_BLOCK_COVERAGE = 0.9;
const HARD_BLOCK_DOMINANCE = 0.8;
const HARD_BLOCK_COLOUR_BINS = 12;
const STREAK_WHITE_FRACTION = 0.12;
const STREAK_COVERAGE = 0.3;
const STREAK_LINE_COVERAGE = 0.5;
const STREAK_CONSISTENCY = 0.6;
const STREAK_DOMINANCE = 0.2;
const STREAK_COLOUR_BINS = 100;
const COMPOSITE_RESIDUE_COVERAGE = 0.3;
const COMPOSITE_RESIDUE_DOMINANCE = 0.2;
const COMPOSITE_RESIDUE_COLOUR_BINS = 120;
const PIXELATION_COLOUR_BINS = 90;
const FLAT_BLOCK_FRACTION = 0.6;
const FLAT_BLOCK_SIZE = 8;
const FLAT_BLOCK_SPREAD = 6;

export type ImageRejectReason =
  | "IMAGE_UNREADABLE"
  | "IMAGE_TOO_SMALL"
  | "BAD_ASPECT_RATIO"
  | "BLACK_BACKGROUND_UNRESOLVED"
  | "HARD_COLOR_BLOCK"
  | "COLOR_STREAK_OR_SMEAR"
  | "NON_WHITE_BACKGROUND"
  | "HEAVY_PIXELATION";

export type ImageBackground =
  | "light"
  | "transparent-composited"
  | "black-composited";

export type ImageAuditMetrics = {
  auditedPixels: number;
  whiteFraction: number;
  borderDarkFraction: number;
  borderChromaticFraction: number;
  transparentFraction: number;
  /** Strongest edge-band chromatic coverage, dominance and colour variety. */
  edgeChromaticCoverage: number;
  edgeDominance: number;
  edgeColourBins: number;
  edgeLineConsistency: number;
  /** Distinct quantised colours and flat 8x8 blocks across the whole image. */
  distinctColourBins: number;
  flatBlockFraction: number;
};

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
  /** Measurements from every pixel of the decoded image, never a sample. */
  fullResolution: ImageAuditMetrics;
};

export type EvaluatedImage = {
  report: ImageQualityReport;
  /** White-backed bytes, ready to be written/copied into the local photo set. */
  bytes: Buffer;
};

type Edge = "left" | "right" | "top" | "bottom";

type EdgeSample = {
  coverage: number;
  dominance: number;
  colourBins: number;
  lineConsistency: number;
};

type FullSample = {
  metrics: ImageAuditMetrics;
  edges: Record<Edge, EdgeSample>;
};

function emptyMetrics(): ImageAuditMetrics {
  return {
    auditedPixels: 0,
    whiteFraction: 0,
    borderDarkFraction: 0,
    borderChromaticFraction: 0,
    transparentFraction: 0,
    edgeChromaticCoverage: 0,
    edgeDominance: 0,
    edgeColourBins: 0,
    edgeLineConsistency: 0,
    distinctColourBins: 0,
    flatBlockFraction: 0,
  };
}

function rejected(
  reason: ImageRejectReason,
  width = 0,
  height = 0,
  sample?: FullSample,
): EvaluatedImage {
  const aspectRatio = width > 0 && height > 0 ? width / height : null;
  const metrics = sample?.metrics ?? emptyMetrics();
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
      borderDarkFraction: metrics.borderDarkFraction,
      transparentFraction: metrics.transparentFraction,
      composited: false,
      fullResolution: metrics,
    },
  };
}

const isChromatic = (r: number, g: number, b: number) =>
  Math.max(r, g, b) - Math.min(r, g, b) > CHROMATIC_MIN && Math.min(r, g, b) < WHITE_FLOOR;

/** Transparent pixels are ignored as background, not treated as product colour. */
function colourAt(data: Uint8Array | Buffer, offset: number, channels: number) {
  if (channels >= 4 && data[offset + 3] <= TRANSPARENT_ALPHA_MAX) {
    return [255, 255, 255] as const;
  }
  return [data[offset], data[offset + 1], data[offset + 2]] as const;
}

const colourBin = (r: number, g: number, b: number) => (r >> 4) << 8 | (g >> 4) << 4 | (b >> 4);

const distinctBin = (r: number, g: number, b: number) => (r >> 3) << 10 | (g >> 3) << 5 | (b >> 3);

function edgeSample(
  data: Uint8Array | Buffer,
  channels: number,
  width: number,
  height: number,
  band: number,
  edge: Edge,
): EdgeSample {
  const bins = new Map<number, number>();
  const lines = new Map<number, { chromatic: number; total: number }>();
  let chromatic = 0;

  const lineAt = (x: number, y: number) => (edge === "left" || edge === "right" ? y : x);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const onEdge =
        (edge === "left" && x < band) ||
        (edge === "right" && x >= width - band) ||
        (edge === "top" && y < band) ||
        (edge === "bottom" && y >= height - band);
      if (!onEdge) continue;
      const line = lineAt(x, y);
      const count = lines.get(line) ?? { chromatic: 0, total: 0 };
      count.total += 1;
      const [r, g, b, a] = [
        data[(y * width + x) * channels],
        data[(y * width + x) * channels + 1],
        data[(y * width + x) * channels + 2],
        channels >= 4 ? data[(y * width + x) * channels + 3] : 255,
      ];
      if (isChromatic(r, g, b) && a > TRANSPARENT_ALPHA_MAX) {
        chromatic += 1;
        count.chromatic += 1;
        const bin = colourBin(r, g, b);
        bins.set(bin, (bins.get(bin) ?? 0) + 1);
      }
      lines.set(line, count);
    }
  }

  const total = [...lines.values()].reduce((sum, line) => sum + line.total, 0);
  const consistent = [...lines.values()].filter(
    (line) => line.chromatic / line.total > STREAK_LINE_COVERAGE,
  ).length;
  return {
    coverage: total > 0 ? chromatic / total : 0,
    dominance: chromatic > 0 ? Math.max(...bins.values()) / chromatic : 0,
    colourBins: bins.size,
    lineConsistency: lines.size > 0 ? consistent / lines.size : 0,
  };
}

/**
 * Decode once and measure the entire image: border/alpha statistics, flat
 * cut-out blocks, upscaling artefacts and colour distributions at full size.
 */
async function fullResolutionSample(bytes: Buffer): Promise<FullSample> {
  const { data, info } = await sharp(bytes, { failOn: "error" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const width = info.width;
  const height = info.height;
  const channels = info.channels;
  const pixels = width * height;
  const band = Math.max(4, Math.round(Math.min(width, height) * EDGE_BAND_FRACTION));

  let white = 0;
  let transparent = 0;
  let borderDark = 0;
  let borderCount = 0;
  let borderChromatic = 0;
  const colourBins = new Set<number>();

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * channels;
      const alpha = channels >= 4 ? data[offset + 3] : 255;
      const [r, g, b] = colourAt(data, offset, channels);
      if (alpha <= TRANSPARENT_ALPHA_MAX) transparent += 1;
      if (Math.min(r, g, b) >= WHITE_FLOOR) white += 1;
      colourBins.add(distinctBin(r, g, b));
      if (
        x < band || y < band || x >= width - band || y >= height - band
      ) {
        borderCount += 1;
        if ((r + g + b) / 3 < DARK_BORDER_LUMINANCE) borderDark += 1;
        if (isChromatic(r, g, b) && alpha > TRANSPARENT_ALPHA_MAX) borderChromatic += 1;
      }
    }
  }

  let flatBlocks = 0;
  let blockCount = 0;
  for (let by = 0; by + FLAT_BLOCK_SIZE <= height; by += FLAT_BLOCK_SIZE) {
    for (let bx = 0; bx + FLAT_BLOCK_SIZE <= width; bx += FLAT_BLOCK_SIZE) {
      let minR = 255; let maxR = 0;
      let minG = 255; let maxG = 0;
      let minB = 255; let maxB = 0;
      for (let y = by; y < by + FLAT_BLOCK_SIZE; y += 1) {
        for (let x = bx; x < bx + FLAT_BLOCK_SIZE; x += 1) {
          const [r, g, b] = colourAt(data, (y * width + x) * channels, channels);
          minR = Math.min(minR, r); maxR = Math.max(maxR, r);
          minG = Math.min(minG, g); maxG = Math.max(maxG, g);
          minB = Math.min(minB, b); maxB = Math.max(maxB, b);
        }
      }
      blockCount += 1;
      if (
        maxR - minR <= FLAT_BLOCK_SPREAD &&
        maxG - minG <= FLAT_BLOCK_SPREAD &&
        maxB - minB <= FLAT_BLOCK_SPREAD
      ) {
        flatBlocks += 1;
      }
    }
  }

  const edges: Record<Edge, EdgeSample> = {
    left: edgeSample(data, channels, width, height, band, "left"),
    right: edgeSample(data, channels, width, height, band, "right"),
    top: edgeSample(data, channels, width, height, band, "top"),
    bottom: edgeSample(data, channels, width, height, band, "bottom"),
  };
  const strongest = Object.values(edges).reduce((best, edge) =>
    edge.coverage * edge.dominance > best.coverage * best.dominance ? edge : best,
  );

  return {
    metrics: {
      auditedPixels: pixels,
      whiteFraction: white / pixels,
      borderDarkFraction: borderCount > 0 ? borderDark / borderCount : 0,
      borderChromaticFraction: borderCount > 0 ? borderChromatic / borderCount : 0,
      transparentFraction: transparent / pixels,
      edgeChromaticCoverage: strongest.coverage,
      edgeDominance: strongest.dominance,
      edgeColourBins: strongest.colourBins,
      edgeLineConsistency: strongest.lineConsistency,
      distinctColourBins: colourBins.size,
      flatBlockFraction: blockCount > 0 ? flatBlocks / blockCount : 0,
    },
    edges,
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

/** A flat, single-colour region touching an edge is an unresolved cut-out block. */
function hasHardColourBlock(sample: FullSample): boolean {
  const m = sample.metrics;
  return (
    m.edgeChromaticCoverage >= HARD_BLOCK_COVERAGE &&
    m.edgeDominance >= HARD_BLOCK_DOMINANCE &&
    m.edgeColourBins <= HARD_BLOCK_COLOUR_BINS
  );
}

/** A chromatic band repeated along an edge of an otherwise white photo is a smear. */
function hasColourStreak(sample: FullSample): boolean {
  const m = sample.metrics;
  return (
    m.whiteFraction >= STREAK_WHITE_FRACTION &&
    m.edgeChromaticCoverage >= STREAK_COVERAGE &&
    m.edgeLineConsistency >= STREAK_CONSISTENCY &&
    m.edgeDominance >= STREAK_DOMINANCE &&
    m.edgeColourBins <= STREAK_COLOUR_BINS
  );
}

/** Compositing must leave a white border, not a surviving coloured block. */
function hasCompositeResidue(sample: FullSample): boolean {
  const m = sample.metrics;
  return (
    m.edgeChromaticCoverage >= COMPOSITE_RESIDUE_COVERAGE &&
    m.edgeDominance >= COMPOSITE_RESIDUE_DOMINANCE &&
    m.edgeColourBins <= COMPOSITE_RESIDUE_COLOUR_BINS
  );
}

/** Few quantised colours plus flat 8x8 blocks mean a heavily upscaled image. */
function isHeavilyPixelated(sample: FullSample): boolean {
  const m = sample.metrics;
  return (
    m.whiteFraction < 0.95 &&
    m.distinctColourBins < PIXELATION_COLOUR_BINS &&
    m.flatBlockFraction >= FLAT_BLOCK_FRACTION
  );
}

/**
 * Evaluate one image and return white-backed bytes for accepted products.
 * Rejected products return an empty byte buffer and a recorded reason.
 */
export async function evaluateProductImage(bytes: Buffer): Promise<EvaluatedImage> {
  let width = 0;
  let height = 0;
  let before: FullSample;
  try {
    const metadata = await sharp(bytes, { failOn: "error" }).metadata();
    width = metadata.width ?? 0;
    height = metadata.height ?? 0;
    if (!width || !height) return rejected("IMAGE_UNREADABLE");
    before = await fullResolutionSample(bytes);
  } catch {
    return rejected("IMAGE_UNREADABLE");
  }

  if (width < MIN_IMAGE_DIMENSION || height < MIN_IMAGE_DIMENSION) {
    return rejected("IMAGE_TOO_SMALL", width, height, before);
  }

  const aspectRatio = width / height;
  if (aspectRatio < MIN_ASPECT_RATIO || aspectRatio > MAX_ASPECT_RATIO) {
    return rejected("BAD_ASPECT_RATIO", width, height, before);
  }

  let background: ImageBackground = "light";
  let normalized = bytes;
  if (before.metrics.transparentFraction > TRANSPARENT_FRACTION) {
    normalized = await flattenTransparency(bytes);
    background = "transparent-composited";
  } else if (before.metrics.borderDarkFraction >= CUT_OUT_BORDER_FRACTION) {
    normalized = await compositeCutOutOnWhite(bytes, width, height);
    background = "black-composited";
  }

  const after = await fullResolutionSample(normalized);
  const darkUnresolved = after.metrics.borderDarkFraction >= RESIDUAL_BORDER_FRACTION;
  if (darkUnresolved) {
    return rejected("BLACK_BACKGROUND_UNRESOLVED", width, height, after);
  }
  if (background !== "light" && hasCompositeResidue(after)) {
    return rejected("NON_WHITE_BACKGROUND", width, height, after);
  }
  if (hasHardColourBlock(after)) {
    return rejected("HARD_COLOR_BLOCK", width, height, after);
  }
  if (hasColourStreak(after)) {
    return rejected("COLOR_STREAK_OR_SMEAR", width, height, after);
  }
  if (isHeavilyPixelated(after)) {
    return rejected("HEAVY_PIXELATION", width, height, after);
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
      borderDarkFraction: after.metrics.borderDarkFraction,
      transparentFraction: after.metrics.transparentFraction,
      composited: background !== "light",
      fullResolution: after.metrics,
    },
  };
}
