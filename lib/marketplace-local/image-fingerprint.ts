/**
 * Image identity for the local-only catalogue preview.
 *
 * Three different ways of spelling "the same card image" are handled here:
 * the same file name, the same decoded bytes, and the same perceptual image
 * hash. The fingerprint is derived from the white-backed bytes produced by
 * the image gate, so a re-encoded or resized copy of one photo still resolves
 * to the same identity while two different products that merely share a
 * package shape do not.
 *
 * This module is local-preview only: no network, no persistence, no rights
 * data. It never selects which card wins; callers keep the first card in
 * their own display order and ask `isDuplicateImage` about the rest.
 */

import sharp from "sharp";

export type ImageFingerprint = {
  /** 64-bit average hash, hex. */
  aHash: string;
  /** 64-bit difference hash, hex. */
  dHash: string;
  /** 64-bit DCT perceptual hash, hex. */
  pHash: string;
  /** 64x64 greyscale grid, used to confirm that equal hashes are the same photo. */
  pixels: number[];
};

export type ImageIdentity = {
  /** SHA-256 of the white-backed bytes that are actually rendered on the card. */
  byteHash: string;
  fingerprint: ImageFingerprint;
};

/** A same-photo pair must agree on every hash and be pixel-near-identical. */
const MAX_MEAN_PIXEL_DIFFERENCE = 2;
const MAX_PIXEL_DIFFERENCE_FRACTION = 0.04;
const PIXEL_DIFFERENCE_CUTOFF = 12;
const HASH_GRID = 8;
const DCT_INPUT = 32;

const cosine = (u: number, x: number, size: number) =>
  Math.cos(((2 * x + 1) * u * Math.PI) / (2 * size));

function bitString(bits: boolean[]): string {
  let value = BigInt(0);
  bits.forEach((bit, index) => {
    if (bit) value |= BigInt(1) << BigInt(bits.length - 1 - index);
  });
  return value.toString(16).padStart(bits.length / 4, "0");
}

/** DCT-II low-frequency 8x8 block of a 32x32 greyscale grid. */
function perceptualHash(greyscale: number[]): string {
  const coefficients: number[] = [];
  for (let v = 0; v < HASH_GRID; v += 1) {
    for (let u = 0; u < HASH_GRID; u += 1) {
      let sum = 0;
      for (let y = 0; y < DCT_INPUT; y += 1) {
        for (let x = 0; x < DCT_INPUT; x += 1) {
          sum += greyscale[y * DCT_INPUT + x] * cosine(u, x, DCT_INPUT) * cosine(v, y, DCT_INPUT);
        }
      }
      coefficients.push(sum);
    }
  }
  const sorted = coefficients.slice(1).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return bitString(coefficients.map((value) => value > median));
}

export async function fingerprintImage(bytes: Buffer): Promise<ImageFingerprint> {
  const [grid32, grid8, grid9, grid64] = await Promise.all([
    sharp(bytes).resize(DCT_INPUT, DCT_INPUT, { fit: "fill" }).greyscale().raw().toBuffer(),
    sharp(bytes).resize(HASH_GRID, HASH_GRID, { fit: "fill" }).greyscale().raw().toBuffer(),
    sharp(bytes).resize(HASH_GRID + 1, HASH_GRID, { fit: "fill" }).greyscale().raw().toBuffer(),
    sharp(bytes).resize(64, 64, { fit: "fill" }).greyscale().raw().toBuffer(),
  ]);

  const mean8 = grid8.reduce((sum, value) => sum + value, 0) / grid8.length;
  const dBits: boolean[] = [];
  for (let row = 0; row < HASH_GRID; row += 1) {
    for (let column = 0; column < HASH_GRID; column += 1) {
      const offset = row * (HASH_GRID + 1) + column;
      dBits.push(grid9[offset] > grid9[offset + 1]);
    }
  }

  return {
    aHash: bitString(Array.from(grid8, (value) => value > mean8)),
    dHash: bitString(dBits),
    pHash: perceptualHash(Array.from(grid32)),
    pixels: Array.from(grid64),
  };
}

/** True only when both fingerprints describe the same photo, not a look-alike. */
export function isSameImage(a: ImageFingerprint, b: ImageFingerprint): boolean {
  if (a.aHash !== b.aHash || a.dHash !== b.dHash || a.pHash !== b.pHash) return false;
  if (a.pixels.length !== b.pixels.length) return false;
  let sum = 0;
  let overCutoff = 0;
  for (let i = 0; i < a.pixels.length; i += 1) {
    const difference = Math.abs(a.pixels[i] - b.pixels[i]);
    sum += difference;
    if (difference > PIXEL_DIFFERENCE_CUTOFF) overCutoff += 1;
  }
  return (
    sum / a.pixels.length <= MAX_MEAN_PIXEL_DIFFERENCE &&
    overCutoff / a.pixels.length <= MAX_PIXEL_DIFFERENCE_FRACTION
  );
}

/** Same-file, same-bytes and same-image-hash checks for two cards. */
export function isDuplicateImage<T extends { photoFile: string; departmentKey: string }>(
  kept: T,
  candidate: T,
  identities: Map<string, ImageIdentity>,
): boolean {
  if (kept.departmentKey !== candidate.departmentKey) return false;
  if (kept.photoFile === candidate.photoFile) return true;
  const keptIdentity = identities.get(kept.photoFile);
  const candidateIdentity = identities.get(candidate.photoFile);
  if (!keptIdentity || !candidateIdentity) return false;
  if (keptIdentity.byteHash === candidateIdentity.byteHash) return true;
  return isSameImage(keptIdentity.fingerprint, candidateIdentity.fingerprint);
}
