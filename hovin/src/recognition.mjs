// Find repeated front-facing packs in one still using a user-selected exemplar.
// Normalize luminance for exposure differences and suppress overlapping matches.
export function locatePacks(image, a, b) {
  const { width, height, data } = image;
  const w = Math.round(Math.abs(a.x - b.x) * width),
    h = Math.round(Math.abs(a.y - b.y) * height);
  const x0 = Math.floor(Math.min(a.x, b.x) * width),
    y0 = Math.floor(Math.min(a.y, b.y) * height);
  if (w < 8 || h < 8 || x0 < 0 || y0 < 0 || x0 + w > width || y0 + h > height) return [];
  const offsets = [];
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++)
      offsets.push(4 * (Math.floor(((y + 0.5) * h) / 8) * width + Math.floor(((x + 0.5) * w) / 8)));
  function grey(i) {
    return (data[i] + 2 * data[i + 1] + data[i + 2]) / 4;
  }
  const sample = offsets.map((o) => grey(4 * (y0 * width + x0) + o));
  const mean = sample.reduce((s, n) => s + n, 0) / 64;
  const norm = sample.map((n) => n - mean),
    energy = norm.reduce((s, n) => s + n * n, 0);
  if (energy < 64 * 100) return [];
  const candidates = [{ x: x0, y: y0, score: 1 }];
  for (let y = 0; y <= height - h; y += Math.max(2, Math.ceil(h / 10), Math.ceil(height / 300)))
    for (let x = 0; x <= width - w; x += Math.max(2, Math.ceil(w / 10), Math.ceil(width / 300))) {
      let sum = 0,
        square = 0,
        dot = 0;
      for (let k = 0; k < 64; k++) {
        const v = grey(4 * (y * width + x) + offsets[k]);
        sum += v;
        square += v * v;
        dot += v * norm[k];
      }
      const score = dot / Math.sqrt(energy * Math.max(1, square - (sum * sum) / 64));
      if (score > 0.88) candidates.push({ x, y, score });
    }
  const kept = [];
  for (const p of candidates.sort((l, r) => r.score - l.score)) {
    if (kept.every((q) => Math.abs(q.x - p.x) >= w * 0.65 || Math.abs(q.y - p.y) >= h * 0.65))
      kept.push(p);
    if (kept.length === 200) break;
  }
  return kept.map((p) => ({ x: p.x / width, y: p.y / height, w: w / width, h: h / height }));
}
