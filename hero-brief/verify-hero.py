#!/usr/bin/env python3
"""Independent verifier for the hotelsvendors homepage hero on the staging port.

Checks the LIVE served page against the owner's brief. Nothing here reads the
source tree: it judges what a browser receives.

Usage:
    python3 verify-hero.py --base http://127.0.0.1:3009 [--sha <expected short sha>]

Exit code 0 only when every check passes.
"""
import argparse
import json
import sys

from playwright.sync_api import sync_playwright

GOLD = "rgb(182, 146, 59)"


def lum(rgb):
    try:
        parts = [int(x) for x in rgb.replace("rgba(", "").replace("rgb(", "").replace(")", "").split(",")[:3]]
    except Exception:
        return None
    if len(parts) != 3:
        return None
    r, g, b = [p / 255.0 for p in parts]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


class Report:
    def __init__(self):
        self.checks = []

    def add(self, name, ok, detail):
        self.checks.append({"check": name, "ok": bool(ok), "detail": detail})

    def failures(self):
        return [c for c in self.checks if not c["ok"]]

    def dump(self):
        for c in self.checks:
            print(("PASS " if c["ok"] else "FAIL ") + c["check"] + ": " + str(c["detail"]))
        bad = self.failures()
        print("\n%d checks, %d failed" % (len(self.checks), len(bad)))
        return 0 if not bad else 1


PAGE_PROBE = r"""
() => {
  const hero = document.querySelector('.hvch') || document.querySelector('section');
  const cs = hero ? getComputedStyle(hero) : null;
  const imgs = [...document.querySelectorAll('.hvch-card img, .hvch-shot img')].map((i) => {
    const r = i.getBoundingClientRect();
    const s = getComputedStyle(i);
    return {
      src: i.getAttribute('src'),
      nw: i.naturalWidth, nh: i.naturalHeight,
      w: Math.round(r.width), h: Math.round(r.height),
      fit: s.objectFit, filter: s.filter, opacity: s.opacity,
      parentFilter: i.parentElement ? getComputedStyle(i.parentElement).filter : null
    };
  });
  // anything painted over an image: an absolutely positioned painted layer that covers
  // most of an image box, or any gradient/partial-opacity layer inside a figure
  const veils = [];
  document.querySelectorAll('.hvch figure, .hvch-card').forEach((fig) => {
    const fr = fig.getBoundingClientRect();
    fig.querySelectorAll('*').forEach((el) => {
      if (el.tagName === 'IMG') return;
      if (el === fig) return;
      const im = fig.querySelector('img');
      if (im && (im.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)) return;
      const s = getComputedStyle(el);
      const op = parseFloat(s.opacity || '1');
      const bg = s.backgroundColor || '';
      const bgi = s.backgroundImage || '';
      const painted = (bg && bg !== 'rgba(0, 0, 0, 0)') || (bgi && bgi !== 'none');
      if (!painted || op <= 0.01) return;
      const r = el.getBoundingClientRect();
      const covers = r.width >= fr.width * 0.85 && r.height >= fr.height * 0.85;
      const gradient = bgi && bgi !== 'none';
      if (covers || gradient) {
        veils.push({ cls: String(el.className), bg: bg, bgi: bgi.slice(0, 50), op: op, covers: covers });
      }
    });
  });
  const marks = [...document.querySelectorAll('.hvch-marks span')].filter((s) => s.textContent.trim()).map((s) => {
    const r = s.getBoundingClientRect();
    return { t: s.textContent.trim(), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) };
  });
  const bodyText = document.body.innerText || '';
  const gold = [];
  document.querySelectorAll('.hvch *').forEach((el) => {
    const s = getComputedStyle(el);
    if (s.color === 'rgb(182, 146, 59)' || s.backgroundColor === 'rgb(182, 146, 59)' || (s.borderTopColor === 'rgb(182, 146, 59)' && parseFloat(s.borderTopWidth) > 0)) {
      let node = el.parentElement, bg = null;
      while (node) {
        const ns = getComputedStyle(node);
        if (ns.backgroundColor && ns.backgroundColor !== 'rgba(0, 0, 0, 0)') { bg = ns.backgroundColor; break; }
        node = node.parentElement;
      }
      gold.push({ cls: el.className, onBg: bg });
    }
  });
  const faces = [...document.querySelectorAll('.hvch-face')].map((f) => ({ i: f.dataset.face }));
  return {
    ground: cs ? cs.backgroundColor : null,
    groundImage: cs ? cs.backgroundImage.slice(0, 80) : null,
    imgs: imgs,
    veils: veils,
    marks: marks,
    plnty: /plnty/i.test(bodyText),
    gold: gold,
    faces: faces,
    faceText: [...document.querySelectorAll('.hvch-face')].map((f) => (f.innerText || '').trim()),
    bandBottom: (() => { const b = document.querySelector('.hvch-stage') || document.querySelector('.hvch-pin'); if (!b) return null; const r = b.getBoundingClientRect(); return Math.round(r.bottom); })(),
    heroHeight: hero ? Math.round(hero.getBoundingClientRect().height) : 0,
    scrollHeight: document.documentElement.scrollHeight
  };
}
"""


def read_faces(page):
    return page.evaluate(
        """() => [...document.querySelectorAll('.hvch-face')]
             .filter(f => getComputedStyle(f).display !== 'none')
             .map(f => {
               const s = getComputedStyle(f);
               const t = f.style.transform || s.transform;
               const m = /rotateY\(\s*(-?[0-9.]+)deg/.exec(t);
               const ry = m ? parseFloat(m[1]) : 0;
               const norm = ((ry % 360) + 540) % 360 - 180;
               return { i: f.dataset.face, t: t, op: parseFloat(s.opacity || '1'), ry: Math.round(norm), front: Math.abs(norm) <= 80 && parseFloat(s.opacity || '1') > 0.05 };
             })"""
    )


def fronts(faces):
    return [f for f in faces if f.get("front")]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:3009")
    ap.add_argument("--sha", default=None)
    ap.add_argument("--width", type=int, default=1440)
    ap.add_argument("--height", type=int, default=900)
    args = ap.parse_args()

    rep = Report()

    # 1. served release
    import urllib.request
    try:
        with urllib.request.urlopen(args.base + "/api/health", timeout=10) as r:
            health = json.loads(r.read().decode())
    except Exception as e:
        rep.add("served release", False, "health call failed: %s" % e)
        return rep.dump()
    served = health.get("releaseId") or health.get("sourceCommit")
    if args.sha:
        rep.add("served release", args.sha in json.dumps(health), {"expected": args.sha, "releaseId": health.get("releaseId"), "sourceCommit": health.get("sourceCommit")})
    else:
        rep.add("served release", bool(health.get("ok")), {"releaseId": health.get("releaseId")})

    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--headless=new", "--force-device-scale-factor=1"])
        pg = b.new_page(viewport={"width": args.width, "height": args.height})
        pg.goto(args.base + "/", wait_until="networkidle")
        pg.wait_for_timeout(900)
        probe = pg.evaluate(PAGE_PROBE)

        # 2. dark theme
        L = lum(probe["ground"] or "")
        rep.add("dark ground", L is not None and L < 0.25, {"hero background": probe["ground"], "luminance": None if L is None else round(L, 3)})

        # 3. images present, not upscaled, not cropped, not filtered
        imgs = probe["imgs"]
        broken = [i["src"] for i in imgs if not i["nw"]]
        rep.add("images load", not broken and len(imgs) >= 7, {"count": len(imgs), "broken": broken})

        up = []
        for i in imgs:
            if not i["nw"]:
                continue
            if i["w"] > i["nw"] * 1.02 or i["h"] > i["nh"] * 1.02:
                up.append({"src": i["src"], "drawn": [i["w"], i["h"]], "file": [i["nw"], i["nh"]]})
        rep.add("no image drawn above its file size", not up, up or "all at or below native size")

        crop = []
        for i in imgs:
            if not i["nw"] or not i["w"] or not i["h"]:
                continue
            nat = i["nw"] / float(i["nh"])
            box = i["w"] / float(i["h"])
            if i["fit"] in ("cover", "fill") and abs(nat - box) / nat > 0.02:
                crop.append({"src": i["src"], "objectFit": i["fit"], "fileRatio": round(nat, 3), "boxRatio": round(box, 3)})
        rep.add("no crop", not crop, crop or "every image contained at its own ratio")

        filt = [{"src": i["src"], "filter": i["filter"], "parentFilter": i["parentFilter"]} for i in imgs if (i["filter"] not in ("none", "")) or (i["parentFilter"] not in ("none", None, ""))]
        rep.add("no filter on his photographs", not filt, filt or "filter: none")

        rep.add("no veil or tint over his photographs", not probe["veils"], probe["veils"] or "nothing painted over an image")

        # 4. registry band
        marks = probe["marks"]
        overlap = []
        for a in range(len(marks)):
            for c in range(a + 1, len(marks)):
                A, C = marks[a], marks[c]
                if abs(A["y"] - C["y"]) < 12 and not (A["x"] + A["w"] <= C["x"] + 2 or C["x"] + C["w"] <= A["x"] + 2):
                    overlap.append([A["t"], C["t"]])
        clipped = [m["t"] for m in marks if m["x"] < 0 or m["x"] + m["w"] > args.width - 4]
        rows = sorted(set(m["y"] for m in marks))
        rep.add("registry names legible", len(marks) >= 6 and not overlap and not clipped, {"count": len(marks), "rows": len(rows), "overlap": overlap, "clipped": clipped})

        # 5. no Plnty
        texts = [t for t in probe.get("faceText", []) if t]
        rep.add("every photograph carries its line", len(texts) >= 7, {"faces with text": len(texts), "sample": texts[:2]})
        bb = probe.get("bandBottom")
        rep.add("opening frame inside the first screen", bb is not None and bb <= args.height + 2, {"stage bottom": bb, "viewport": args.height})

        rep.add("no Plnty text", not probe["plnty"], "page text scan")

        # 6. gold only on dark
        bad_gold = []
        for g in probe["gold"]:
            gl = lum(g["onBg"] or "") if g["onBg"] else None
            if gl is None or gl >= 0.35:
                bad_gold.append(g)
        rep.add("gold only on dark surfaces", not bad_gold, bad_gold or "%d gold elements, all on dark" % len(probe["gold"]))

        # 7. motion: still opening frame, one face at a time, rotateY turn, incoming depth
        pin = pg.evaluate("() => { const e = document.querySelector('.hvch-pin'); return e ? e.offsetTop : 0; }")
        still_ok, still_detail = True, []
        # the collage is face 0 and must never rotate, at any scroll position
        for off in (0, 100, 200, 320):
            pg.evaluate("(y) => window.scrollTo(0, y)", pin + off)
            pg.wait_for_timeout(70)
            vis = read_faces(pg)
            collage = [v for v in vis if v.get("i") == "0"]
            ry = collage[0]["ry"] if collage else None
            if ry is None or abs(ry) > 1:
                still_ok = False
            still_detail.append({"offset": off, "collage_rotateY": ry})
        rep.add("opening frame still", still_ok, still_detail)

        turn_ok, turn_detail = True, []
        best = None
        for off in range(120, 2200, 80):
            pg.evaluate("(y) => window.scrollTo(0, y)", pin + off)
            pg.wait_for_timeout(45)
            vis = read_faces(pg)
            turned = [v for v in vis if 15 < abs(v["ry"]) < 345 and v["op"] > 0.05]
            deep = [v for v in vis if "translateZ(-" in (v["t"] or "")]
            if turned and deep:
                best = {"offset": off, "faces": vis}
                break
        turn_detail = best or []
        if not best:
            turn_ok = False
        rep.add("turn shows two faces at once", turn_ok, turn_detail)
        depth = bool(best and any("translateZ(-" in (v["t"] or "") for v in best["faces"]))
        rot = bool(best and any(15 < abs(v["ry"]) < 345 for v in best["faces"]))
        rep.add("incoming face waits behind the plane", depth, turn_detail)
        rep.add("turn is a rotateY rotation", rot, turn_detail)

        # 8. settle
        pg.evaluate("(y) => window.scrollTo(0, y)", pin + 2600)
        pg.wait_for_timeout(700)
        vis = read_faces(pg)
        fr = fronts(vis)
        settled = len(fr) == 1
        rep.add("settles on one face", settled, vis)

        pg.close()
        b.close()

    return rep.dump()


if __name__ == "__main__":
    sys.exit(main())
