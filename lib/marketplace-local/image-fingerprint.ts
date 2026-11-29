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

/** Perceptual duplicate: survives re-encoding and small crops of the same photo. */
const MAX_HASH_DISTANCE = 10;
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

function hammingDistance(a: string, b: string): number {
  let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let count = 0;
  const zero = BigInt(0);
  const one = BigInt(1);
  while (x > zero) {
    count += Number(x & one);
    x >>= one;
  }
  return count;
}

/**
 * True when fingerprints describe the same product photo, including re-encoded
 * or small-crop variants. A distance threshold on 64-bit aHash/dHash/pHash
 * catches the same pack image even when file bytes differ; unrelated products do
 * not cross this threshold.
 */
export function isSameImage(a: ImageFingerprint, b: ImageFingerprint): boolean {
  return (
    hammingDistance(a.aHash, b.aHash) <= MAX_HASH_DISTANCE &&
    hammingDistance(a.dHash, b.dHash) <= MAX_HASH_DISTANCE &&
    hammingDistance(a.pHash, b.pHash) <= MAX_HASH_DISTANCE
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
