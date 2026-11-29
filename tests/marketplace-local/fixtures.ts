import type { ImageAuditMetrics, ImageQualityReport } from "../../lib/marketplace-local/image-quality";

export const imageMetrics = (overrides: Partial<ImageAuditMetrics> = {}): ImageAuditMetrics => ({
  auditedPixels: 500 * 500,
  whiteFraction: 1,
  borderDarkFraction: 0,
  borderChromaticFraction: 0,
  transparentFraction: 0,
  edgeChromaticCoverage: 0,
  edgeDominance: 0,
  edgeColourBins: 0,
  edgeLineConsistency: 0,
  distinctColourBins: 1,
  flatBlockFraction: 1,
  ...overrides,
});

export const passingImageReport = (): ImageQualityReport => ({
  ok: true,
  reason: null,
  width: 800,
  height: 800,
  aspectRatio: 1,
  background: "light",
  checks: { minResolution: true, aspectRatio: true, background: true },
  localScore: 3,
  borderDarkFraction: 0,
  transparentFraction: 0,
  composited: false,
  fullResolution: imageMetrics({ auditedPixels: 800 * 800 }),
});
