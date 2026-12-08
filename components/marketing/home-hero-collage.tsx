"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* Homepage hero to Mozi's template: light ground, centred headline and subline,
   two pills, then a composed full-width band of his seven photographs, then the
   registry names as text marks. Every card is drawn below its file's own size. */

type Card = { id: string; src: string; w: number; h: number; fw: number; fh: number; x: number; y: number; r: number };

const CARDS: Card[] = [
  { id: "m6", src: "/hv-hero/m6.jpeg", w: 300, h: 200, fw: 735, fh: 490, x: -70, y: 210, r: -3 },
  { id: "m1", src: "/hv-hero/m1.jpeg", w: 250, h: 333, fw: 736, fh: 981, x: 120, y: 40, r: 2 },
  { id: "m2", src: "/hv-hero/m2.jpeg", w: 210, h: 315, fw: 736, fh: 1104, x: 380, y: 120, r: -2 },
  { id: "m3", src: "/hv-hero/m3.jpeg", w: 210, h: 315, fw: 736, fh: 1104, x: 560, y: 60, r: 2.5 },
  { id: "m4", src: "/hv-hero/m4.jpeg", w: 200, h: 300, fw: 736, fh: 1104, x: 930, y: 40, r: 3 },
  { id: "m7", src: "/hv-hero/m7.jpeg", w: 240, h: 300, fw: 736, fh: 920, x: 1110, y: 150, r: -2 },
  { id: "m5", src: "/hv-hero/m5.jpeg", w: 230, h: 307, fw: 736, fh: 981, x: 1330, y: 30, r: -3 },
];

const LINES = ["Buffet stock, priced per item.", "Breakfast supply, one order.", "Kitchen equipment, sourced and tracked.", "Amenities, restocked on time.", "Poolside stock, one order.", "Tableware, matched to the menu.", "Linen, counted per order."];

const TURN_MS = 1400;
const HOLD_MS = 5200;

const CSS = `
.hvch{--k:1;position:relative;width:100%;background:#F7F5EE;color:#171615;overflow:hidden}
.hvch-inner{position:relative;max-width:1440px;margin:0 auto;padding:calc(44px * var(--k)) 0 0;text-align:center}
.hvch h1{margin:0 auto;max-width:calc(1080px * var(--k));font:500 calc(62px * var(--k))/1.06 "HVPJS",system-ui,-apple-system,sans-serif;letter-spacing:-0.02em;color:#171615}
.hvch-sub{margin:calc(18px * var(--k)) auto 0;max-width:calc(620px * var(--k));font:400 calc(17px * var(--k))/1.5 "HVPJS",system-ui,sans-serif;color:#57534E}
.hvch-ctas{display:flex;gap:calc(12px * var(--k));justify-content:center;margin-top:calc(24px * var(--k))}
.hvch-pill{display:inline-flex;align-items:center;gap:8px;padding:calc(13px * var(--k)) calc(22px * var(--k));border-radius:999px;font:600 calc(14px * var(--k))/1 "HVPJS",system-ui,sans-serif;text-decoration:none;white-space:nowrap}
.hvch-pill.dark{background:#18181B;color:#F7F5EE;border:1px solid #18181B}
.hvch-pill.out{border:1px solid #DDD7C8;color:#171615;background:transparent}
.hvch-band{position:relative;width:100%;height:calc(470px * var(--k));margin-top:calc(34px * var(--k))}
.hvch-card{position:absolute;margin:0;overflow:hidden;border-radius:calc(8px * var(--k));box-shadow:0 calc(14px * var(--k)) calc(30px * var(--k)) rgba(23,22,21,.14);background:#EFECE3}
.hvch-card img{display:block;width:100%;height:100%;object-fit:contain}
.hvch-card .tint{position:absolute;inset:0;background:rgba(17,17,17,.45);pointer-events:none}
.hvch-mid{position:absolute;left:calc(786px * var(--k));top:calc(176px * var(--k));z-index:9}

.hvch-pin{position:relative}
.hvch-stage{position:sticky;top:calc(20px * var(--k));perspective:1400px;perspective-origin:50% 50%;height:calc(470px * var(--k));margin-top:calc(34px * var(--k))}
.hvch-face{position:absolute;inset:0;transform-origin:50% 50%;backface-visibility:hidden;transform:rotateY(90deg) translateZ(40px);transition:transform 1400ms cubic-bezier(.4,0,.2,1),opacity 200ms linear;opacity:0;pointer-events:none}
.hvch-stage .hvch-face{transition:none}
.hvch-stage.is-settling .hvch-face{transition:transform 340ms cubic-bezier(.16,1,.3,1),opacity 200ms linear}
.hvch-face.is-on{transform:rotateY(0deg) translateZ(0);opacity:1;pointer-events:auto}
.hvch-face.is-out{transform:rotateY(-90deg) translateZ(40px);opacity:0}
.hvch-shot{position:absolute;left:50%;top:0;transform:translateX(-50%);height:100%;margin:0;overflow:hidden;border-radius:calc(8px * var(--k));box-shadow:0 calc(14px * var(--k)) calc(30px * var(--k)) rgba(23,22,21,.14)}
.hvch-shot img{display:block;height:100%;width:auto;max-width:none}
.hvch-shot .tint{position:absolute;inset:0;background:rgba(17,17,17,.45);pointer-events:none}
.hvch-shade{position:absolute;inset:0;pointer-events:none;opacity:0;border-radius:calc(8px * var(--k))}
.hvch-line{position:absolute;left:0;right:0;bottom:calc(26px * var(--k));margin:0;font:600 calc(20px * var(--k))/1.2 "HVPJS",system-ui,sans-serif;color:#F7F5EE;text-align:center;letter-spacing:.01em;text-shadow:0 1px 12px rgba(0,0,0,.55)}

}
.hvch-marks{display:block;max-width:calc(1120px * var(--k));margin:0 auto;padding:calc(18px * var(--k)) calc(24px * var(--k)) calc(34px * var(--k));font:500 calc(11px * var(--k))/1 "HVPJS",system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#8A8478}
.hvch-markrow{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:calc(8px * var(--k)) calc(26px * var(--k))}
.hvch-markrow + .hvch-markrow{margin-top:calc(10px * var(--k))}
.hvch-marks span{white-space:nowrap}
.hvch-marks i{font-style:normal;color:#DDD7C8}
@media (max-width:820px){
  .hvch h1{font-size:30px;max-width:340px}
  .hvch-sub{font-size:15px;max-width:320px}
}
@media (max-width:640px){
  .hvch-stage{height:auto;perspective:none;margin-top:calc(20px * var(--k))}
  .hvch-face{position:relative;inset:auto;transform:none !important;transition:none;display:none;opacity:1}
  .hvch-face.is-on{display:block}
  .hvch-face.is-out{display:none}
  .hvch-band{height:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:0 14px;margin-top:0}
  .hvch-card{position:relative !important;left:auto !important;top:auto !important;width:auto !important;height:auto !important;aspect-ratio:3/4;transform:none !important}
  .hvch-card img{width:100%;height:100%;object-fit:contain}
  .hvch-mid{position:relative !important;left:auto !important;top:auto !important;grid-column:span 2;justify-self:stretch;justify-content:center;margin:0}
  .hvch-shot{position:relative;left:auto;transform:none;height:auto;width:100%}
  .hvch-shot img{width:100%;height:auto}
  .hvch-line{position:relative;bottom:auto;margin:10px 0 0;color:#171615;text-shadow:none;font-size:14px}
  .hvch-marks{max-width:100%;padding-left:14px;padding-right:14px}
  .hvch-markrow{flex-direction:column;gap:6px}
  .hvch-markrow + .hvch-markrow{margin-top:6px}
`;

export function HomeHeroCollage({
  headline,
  subline,
  primary,
  secondary,
  marks,
  lines = [],
  belowStage,
}: {
  headline: string;
  subline: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
  marks: string[];
  lines?: string[];
  belowStage?: ReactNode;
}) {
  const root = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const faces = Array.from(host.querySelectorAll<HTMLElement>(".hvch-face"));
    const shades = faces.map((f) => f.querySelector<HTMLElement>(".hvch-shade"));
    if (faces.length < 2) return;
    const N = faces.length;
    const PER = 700;            // px of scroll for one full 360 turn of one face
    const DEPTH = 40;           // Z separation, carried by the incoming face only
    const TILT = 10;            // degrees of rotateX: the face lays back and shows its depth
    const stage = host.querySelector<HTMLElement>(".hvch-stage");
    let prog = 0;
    let settle = 0;
    let raf = 0;

    const place = (p: number) => {
      // p is the continuous step: 0 is the collage, 1..7 are the seven photographs.
      // The collage never rotates. The turn is always one photograph to the next.
      shades.forEach((sh) => {
        if (sh) sh.style.opacity = "0";
      });
      faces.forEach((f) => {
        f.style.display = "none";
        f.style.pointerEvents = "none";
        f.style.opacity = "0";
        f.style.transform = "rotateY(0deg)";
        f.style.opacity = "1";
      });
      const collage = faces[0];
      if (p < 1) {
        collage.style.display = "block";
        collage.style.opacity = "1";
        collage.style.pointerEvents = "auto";
        return;
      }
      const q = Math.min(p, N - 1) - 1;      // 0..6 across the photographs
      const base = Math.floor(q);
      const t = q - base;
      const ease = t * t * (3 - 2 * t);
      const sign = base % 2 === 0 ? 1 : -1;  // direction alternates each turn
      const a = faces[1 + base];
      const b = faces[2 + base];
      if (!a) return;
      const shade = Math.sin(Math.PI * ease);     // peaks as the face passes edge on
      a.style.display = "block";
      a.style.opacity = "1";
      a.style.pointerEvents = "auto";
      a.style.zIndex = "3";
      a.style.backfaceVisibility = "visible";
      a.style.transform = `rotateY(${sign * 360 * ease}deg) rotateX(${-TILT * 0.5 * shade}deg)`;
      const as = shades[1 + base];
      if (as) {
        as.style.opacity = String(0.62 * shade);
        as.style.backgroundImage = `linear-gradient(${sign > 0 ? 90 : 270}deg, rgba(0,0,0,0.92), rgba(0,0,0,0) 76%)`;
      }
      if (b && ease > 0.001) {
        b.style.display = "block";
        b.style.opacity = "1";
        b.style.backfaceVisibility = "visible";
        b.style.transform = `translateZ(${-DEPTH * (1 - ease)}px)`;
        const bs = shades[2 + base];
        if (bs) {
          bs.style.opacity = String(0.34 * (1 - ease));
          bs.style.backgroundImage = `linear-gradient(${sign > 0 ? 90 : 270}deg, rgba(0,0,0,0.92), rgba(0,0,0,0) 76%)`;
        }
      }
    };

    const overshoot = (idx: number, sign: number) => {
      const f = faces[idx];
      if (!f) return;
      f.style.transition = "transform 120ms ease-out";
      f.style.transform = `rotateY(${3 * sign}deg)`;
      window.setTimeout(() => {
        f.style.transition = "transform 160ms ease-in-out";
        f.style.transform = "rotateY(0deg)";
        window.setTimeout(() => {
          f.style.transition = "";
        }, 180);
      }, 130);
    };

    const snap = () => {
      const target = Math.round(prog);
      if (Math.abs(prog - target) < 0.0005) return;
      if (stage) stage.classList.add("is-settling");
      prog = target;
      place(prog);
      if (Math.round(prog) >= 1) overshoot(Math.round(prog), (Math.round(prog) - 1) % 2 === 0 ? 1 : -1);
      window.setTimeout(() => {
        if (stage) stage.classList.remove("is-settling");
      }, 380);
    };

    const pin = host.querySelector<HTMLElement>(".hvch-pin");
    const narrow = () => window.matchMedia("(max-width: 640px)").matches;

    const onScroll = () => {
      if (pin) pin.style.height = narrow() ? "" : `${(N - 1) * PER + Math.round(window.innerHeight * 0.92)}px`;
      if (narrow()) {
        prog = 0;
        place(0);
        return;
      }
      const top = pin ? pin.offsetTop : 0;
      const y = Math.max(0, window.scrollY - top);
      prog = Math.min(N - 1, y / PER);
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        if (stage) stage.classList.remove("is-settling");
        place(prog);
      });
      window.clearTimeout(settle);
      settle = window.setTimeout(snap, 170);
    };

    place(0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.clearTimeout(settle);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const host = root.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const faces = Array.from(host.querySelectorAll<HTMLElement>(".hvch-face"));
    const shades = faces.map((f) => f.querySelector<HTMLElement>(".hvch-shade"));
    if (faces.length < 2) return;
    let i = 0;
    const turn = () => {
      const next = (i + 1) % faces.length;
      faces.forEach((f, k) => {
        f.classList.toggle("is-on", k === next);
        f.classList.toggle("is-out", k === i);
      });
      i = next;
    };
    const id = window.setInterval(turn, 5200 + 1400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section ref={root} className="hvch" data-hero-collage>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="hvch-inner">
        <h1>{headline}</h1>
        <p className="hvch-sub">{subline}</p>
        <div className="hvch-ctas">
          <a className="hvch-pill dark" href={primary.href}>{primary.label} &#8599;</a>
          <a className="hvch-pill out" href={secondary.href}>{secondary.label}</a>
        </div>
        <div className="hvch-pin">
        <div className="hvch-stage">
          <div className="hvch-face is-on" data-face="0">
        <div className="hvch-band">
          {CARDS.map((c) => (
            <figure
              key={c.id}
              className="hvch-card"
              data-card={c.id}
              style={{
                left: `calc(${c.x}px * var(--k))`,
                top: `calc(${c.y}px * var(--k))`,
                width: `calc(${c.w}px * var(--k))`,
                height: `calc(${c.h}px * var(--k))`,
                transform: `rotate(${c.r}deg)`,
                zIndex: 2,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.src} width={c.fw} height={c.fh} alt="" />
              <span className="tint" aria-hidden="true" />
            </figure>
          ))}
          <a className="hvch-pill dark hvch-mid" href={primary.href}>{primary.label} &#8599;</a>
        </div>
          </div>
          <div className="hvch-face" data-face="1">
            <figure className="hvch-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hv-hero/m1.jpeg" width={736} height={981} alt="" />
              <span className="tint" aria-hidden="true" />
            </figure>
            <span className="hvch-shade" aria-hidden="true" />
            <p className="hvch-line">{(lines[0] || LINES[0] || "")}</p>
          </div>
          <div className="hvch-face" data-face="2">
            <figure className="hvch-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hv-hero/m2.jpeg" width={736} height={1104} alt="" />
              <span className="tint" aria-hidden="true" />
            </figure>
            <span className="hvch-shade" aria-hidden="true" />
            <p className="hvch-line">{(lines[1] || LINES[1] || "")}</p>
          </div>
          <div className="hvch-face" data-face="3">
            <figure className="hvch-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hv-hero/m3.jpeg" width={736} height={1104} alt="" />
              <span className="tint" aria-hidden="true" />
            </figure>
            <span className="hvch-shade" aria-hidden="true" />
            <p className="hvch-line">{(lines[2] || LINES[2] || "")}</p>
          </div>
          <div className="hvch-face" data-face="4">
            <figure className="hvch-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hv-hero/m4.jpeg" width={736} height={1104} alt="" />
              <span className="tint" aria-hidden="true" />
            </figure>
            <span className="hvch-shade" aria-hidden="true" />
            <p className="hvch-line">{(lines[3] || LINES[3] || "")}</p>
          </div>
          <div className="hvch-face" data-face="5">
            <figure className="hvch-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hv-hero/m5.jpeg" width={736} height={981} alt="" />
              <span className="tint" aria-hidden="true" />
            </figure>
            <span className="hvch-shade" aria-hidden="true" />
            <p className="hvch-line">{(lines[4] || LINES[4] || "")}</p>
          </div>
          <div className="hvch-face" data-face="6">
            <figure className="hvch-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hv-hero/m6.jpeg" width={735} height={490} alt="" />
              <span className="tint" aria-hidden="true" />
            </figure>
            <span className="hvch-shade" aria-hidden="true" />
            <p className="hvch-line">{(lines[5] || LINES[5] || "")}</p>
          </div>
          <div className="hvch-face" data-face="7">
            <figure className="hvch-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hv-hero/m7.jpeg" width={736} height={920} alt="" />
              <span className="tint" aria-hidden="true" />
            </figure>
            <span className="hvch-shade" aria-hidden="true" />
            <p className="hvch-line">{(lines[6] || LINES[6] || "")}</p>
          </div>
        </div>
        </div>
        <div className="hvch-marks">
          {[marks.slice(0, 3), marks.slice(3, 6)].map((row, ri) => (
            <div className="hvch-markrow" key={ri}>
              {row.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
      {belowStage}
    </section>
  );
}
