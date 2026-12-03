import test from "node:test";
import assert from "node:assert/strict";
import { locatePacks } from "../src/recognition.mjs";
test("repeated exemplar returns two non-overlapping packs and abstains on blank sample", () => {
  const data = new Uint8Array(64 * 32 * 4);
  for (const left of [4, 36])
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const idx = 4 * ((y + 4) * 64 + left + x);
        data.fill((x * 47 + y * 31) % 256, idx, idx + 3);
      }
  const image = { width: 64, height: 32, data };
  assert.equal(locatePacks(image, { x: 4 / 64, y: 4 / 32 }, { x: 20 / 64, y: 20 / 32 }).length, 2);
  assert.deepEqual(
    locatePacks(
      { ...image, data: new Uint8Array(data.length) },
      { x: 0, y: 0 },
      { x: 0.25, y: 0.5 },
    ),
    [],
  );
});
