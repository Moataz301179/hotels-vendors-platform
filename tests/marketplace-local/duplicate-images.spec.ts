import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  fingerprintImage,
  isDuplicateImage,
  isSameImage,
  type ImageFingerprint,
  type ImageIdentity,
} from "../../lib/marketplace-local/image-fingerprint";

const PHOTOS = path.join(process.cwd(), "data/marketplace-local/photos-pending-rights");

const fingerprint = (overrides: Partial<ImageFingerprint> = {}): ImageFingerprint => ({
  aHash: "aaaaaaaaaaaaaaaa",
  dHash: "bbbbbbbbbbbbbbbb",
  pHash: "cccccccccccccccc",
  pixels: Array.from({ length: 64 * 64 }, () => 120),
  ...overrides,
});

type Card = { id: string; departmentKey: string; photoFile: string };

describe("image identity", () => {
  it("treats near-identical pixels with equal hashes as one image", () => {
    const base = fingerprint();
    const reEncoded = fingerprint({
      pixels: base.pixels.map((value, index) => (index % 97 === 0 ? value + 1 : value)),
    });
    expect(isSameImage(base, reEncoded)).toBe(true);
  });

  it("does not merge a different photo that merely shares a hash bucket", () => {
    const base = fingerprint();
    expect(isSameImage(base, fingerprint({
      pixels: base.pixels.map((value, index) => (index % 3 === 0 ? value + 40 : value)),
    }))).toBe(false);
    expect(isSameImage(base, fingerprint({ pHash: "cccccccccccccccd" }))).toBe(false);
  });

  it("catches same file, same bytes and same image hash within one department", () => {
    const identities = new Map<string, ImageIdentity>([
      ["a.jpg", { byteHash: "one", fingerprint: fingerprint() }],
      ["b.jpg", { byteHash: "one", fingerprint: fingerprint({ pHash: "dddddddddddddddd" }) }],
      ["c.jpg", { byteHash: "two", fingerprint: fingerprint() }],
      ["d.jpg", { byteHash: "three", fingerprint: fingerprint({ pHash: "eeeeeeeeeeeeeeee" }) }],
    ]);
    const card = (id: string, photoFile: string, departmentKey = "beverages"): Card => ({
      id,
      photoFile,
      departmentKey,
    });
    const kept = card("local-00001", "a.jpg");

    expect(isDuplicateImage(kept, card("local-00002", "a.jpg"), identities)).toBe(true);
    expect(isDuplicateImage(kept, card("local-00003", "b.jpg"), identities)).toBe(true);
    expect(isDuplicateImage(kept, card("local-00004", "c.jpg"), identities)).toBe(true);
    expect(isDuplicateImage(kept, card("local-00005", "d.jpg"), identities)).toBe(false);
    expect(isDuplicateImage(kept, card("local-00006", "c.jpg", "linen-textiles"), identities)).toBe(false);
  });
});

describe("generated marketplace-local seed", () => {
  it("has no two cards in one department resolving to the same image", async () => {
    const seed = JSON.parse(
      readFileSync(path.join(process.cwd(), "data/marketplace-local/catalogue-seed.json"), "utf8"),
    ) as { products: (Card & { name: string })[] };
    const audit = JSON.parse(
      readFileSync(path.join(process.cwd(), "data/marketplace-local/image-audit-report.json"), "utf8"),
    ) as {
      droppedImages: {
        localFile: string;
        reason: string;
        duplicateOf?: string;
      }[];
    };

    const identities = new Map<string, ImageIdentity>();
    for (const product of seed.products) {
      const bytes = readFileSync(path.join(PHOTOS, product.photoFile));
      identities.set(product.photoFile, {
        byteHash: createHash("sha256").update(bytes).digest("hex"),
        fingerprint: await fingerprintImage(bytes),
      });
    }

    const collisions: string[] = [];
    for (let i = 0; i < seed.products.length; i += 1) {
      for (let j = i + 1; j < seed.products.length; j += 1) {
        if (isDuplicateImage(seed.products[i], seed.products[j], identities)) {
          collisions.push(`${seed.products[i].id}/${seed.products[j].id}`);
        }
      }
    }
    expect(collisions).toEqual([]);

    const duplicateDrops = audit.droppedImages.filter((drop) => drop.reason === "DUPLICATE_IMAGE");
    expect(duplicateDrops.length).toBeGreaterThan(0);
    for (const drop of duplicateDrops) {
      expect(drop.duplicateOf).toBeTruthy();
      expect(seed.products.some((product) => product.photoFile === drop.duplicateOf)).toBe(true);
      expect(seed.products.some((product) => product.photoFile === drop.localFile)).toBe(false);
    }
  }, 30_000);
});
