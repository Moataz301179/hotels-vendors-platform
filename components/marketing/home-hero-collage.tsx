"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* Dark homepage hero: still opening scatter of the owner's seven photographs,
   then a scroll-scrubbed 360 turn of one photograph at a time. Photographs are
   never cropped, never upscaled, never tinted. */

type Card = { id: string; src: string; w: number; h: number; fw: number; fh: number; x: number; y: number; r: number };

const CARDS: Card[] = [
  { id: "m6", src: "/hv-hero/m6.jpeg", w: 300, h: 200, fw: 735, fh: 490, x: -86, y: 236, r: -5 },
  { id: "m1", src: "/hv-hero/m1.jpeg", w: 236, h: 314, fw: 736, fh: 981, x: 108, y: 30, r: 4 },
  { id: "m2", src: "/hv-hero/m2.jpeg", w: 224, h: 336, fw: 736, fh: 1104, x: 296, y: 126, r: -4 },
  { id: "m3", src: "/hv-hero/m3.jpeg", w: 232, h: 348, fw: 736, fh: 1104, x: 492, y: 34, r: 3 },
  { id: "m4", src: "/hv-hero/m4.jpeg", w: 228, h: 342, fw: 736, fh: 1104, x: 900, y: 24, r: -3 },
  { id: "m7", src: "/hv-hero/m7.jpeg", w: 244, h: 305, fw: 736, fh: 920, x: 1078, y: 156, r: 4 },
  { id: "m5", src: "/hv-hero/m5.jpeg", w: 238, h: 317, fw: 736, fh: 981, x: 1278, y: 20, r: -4 },
];

const FACES = [
  { src: "/hv-hero/m1.jpeg", fw: 736, fh: 981, alt: "Buffet counter" },
  { src: "/hv-hero/m2.jpeg", fw: 736, fh: 1104, alt: "Breakfast buffet" },
  { src: "/hv-hero/m3.jpeg", fw: 736, fh: 1104, alt: "Commercial kitchen" },
  { src: "/hv-hero/m4.jpeg", fw: 736, fh: 1104, alt: "Bathroom amenities" },
  { src: "/hv-hero/m5.jpeg", fw: 736, fh: 981, alt: "Poolside lounger" },
  { src: "/hv-hero/m6.jpeg", fw: 735, fh: 490, alt: "Tabletop flat lay" },
  { src: "/hv-hero/m7.jpeg", fw: 736, fh: 920, alt: "Housekeeping linen" },
];

const HOLD = 560;
const PER = 640;
const DEPTH = 40;
const TILT = 10;

const CSS = `
.hvch{--k:1;position:relative;width:100%;background:#171615;color:#F7F5EE;overflow:clip}
.hvch-inner{position:relative;max-width:1440px;margin:0 auto;padding:calc(44px * var(--k)) 24px 0;text-align:center}
.hvch-mark{display:inline-flex;align-items:center;justify-content:center;margin:0 auto}
.hvch-mark img{display:block;width:168px;height:39px}
.hvch h1{margin:calc(30px * var(--k)) auto 0;max-width:1080px;font:500 clamp(38px,4.7vw,68px)/1.04 "HVPJS",system-ui,-apple-system,sans-serif;letter-spacing:-0.015em;color:#F7F5EE;text-wrap:balance}
.hvch-sub{margin:18px auto 0;max-width:560px;font:400 clamp(16px,1.35vw,20px)/1.5 "HVPJS",system-ui,sans-serif;color:#B8B2A6}
.hvch-ctas{display:flex;gap:12px;justify-content:center;margin-top:28px;flex-wrap:wrap}
.hvch-pill{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 26px;border-radius:999px;font:500 12px/1 "HVMONO",ui-monospace,SFMono-Regular,monospace;letter-spacing:0.14em;text-transform:uppercase;text-decoration:none;white-space:nowrap;transition:background-color 180ms ease,border-color 180ms ease,color 180ms ease}
.hvch-pill.primary{background:#F7F5EE;color:#171615;border:1px solid #F7F5EE}
.hvch-pill.primary:hover{background:#EFECE3;color:#171615;border-color:#EFECE3}
.hvch-pill.secondary{background:transparent;color:#F7F5EE;border:1px solid #6A665E}
.hvch-pill.secondary:hover{border-color:#B8B2A6;color:#F7F5EE}
.hvch-pill:focus-visible{outline:2px solid #F7F5EE;outline-offset:2px}
.hvch-band{position:relative;width:100%;height:calc(520px * var(--k));margin-top:calc(48px * var(--k));overflow:visible}
.hvch-card{position:absolute;margin:0;overflow:hidden;border-radius:0;background:#18181B;outline:1px solid #2F2F35;outline-offset:-1px}
.hvch-card img{display:block;width:100%;height:100%;object-fit:contain}
.hvch-pin{position:relative}
.hvch-stage{position:sticky;top:0;height:92vh;min-height:560px;display:flex;align-items:center;justify-content:center;perspective:1300px;perspective-origin:50% 50%;overflow:visible}
.hvch-face{position:absolute;left:50%;top:50%;margin:0;transform-origin:50% 50%;backface-visibility:visible;opacity:0;pointer-events:none;will-change:transform}
.hvch-shot{position:relative;display:block;margin:0;overflow:hidden;background:#18181B;outline:1px solid #2F2F35;outline-offset:-1px}
.hvch-shot img{display:block;width:100%;height:100%;object-fit:contain}
.hvch-shade{position:absolute;inset:0;pointer-events:none;opacity:0}
.hvch-marks{max-width:1120px;margin:0 auto;padding:0 0 40px}
.hvch-rule{height:1px;background:#B6923B;max-width:1120px;margin:0 auto}
.hvch-cap{display:flex;align-items:center;justify-content:center;gap:10px;margin:20px auto 18px;font:500 11px/1 "HVMONO",ui-monospace,SFMono-Regular,monospace;letter-spacing:0.14em;text-transform:uppercase;color:#EFECE3}
.hvch-dot{width:3px;height:3px;border-radius:999px;background:#B6923B;flex:0 0 auto}
.hvch-markrow{display:grid;grid-template-columns:repeat(3,max-content);justify-content:center;align-items:start;gap:10px 48px}
.hvch-markrow + .hvch-markrow{margin-top:10px}
.hvch-markrow span{font:400 11px/1.5 "HVMONO",ui-monospace,SFMono-Regular,monospace;letter-spacing:0.12em;text-transform:uppercase;color:#B8B2A6;white-space:nowrap;text-align:center}
@media (max-width:1200px){.hvch{--k:0.84}}
@media (max-width:1024px){.hvch{--k:0.72}}
@media (max-width:900px){
  .hvch{--k:0.62}
  .hvch-markrow{grid-template-columns:repeat(2,max-content);gap:10px 28px}
}
@media (max-width:767px){
  .hvch-inner{padding:32px 16px 0}
  .hvch h1{font-size:clamp(34px,8.5vw,38px);max-width:340px}
  .hvch-sub{font-size:15px;max-width:320px}
  .hvch-pill{min-height:44px;padding:0 20px}
  .hvch-band{height:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:28px}
  .hvch-card{position:relative !important;left:auto !important;top:auto !important;width:100% !important;height:auto !important;transform:none !important}
  .hvch-card img{width:100%;height:auto}
  .hvch-pin{display:none}
  .hvch-markrow{grid-template-columns:1fr;gap:8px}
  .hvch-markrow span{white-space:normal}
}
@media (max-width:420px){
  .hvch-band{grid-template-columns:1fr}
}
@media (prefers-reduced-motion: reduce){
  .hvch-pin{display:none}
}
`;

function faceStyle(fw: number, fh: number) {
  const maxW = 460;
  const maxH = 560;
  let w = maxW;
  let h = Math.round((w * fh) / fw);
  if (h > maxH) {
    h = maxH;
    w = Math.round((h * fw) / fh);
  }
  return { width: `${w}px`, height: `${h}px`, marginLeft: `${-w / 2}px`, marginTop: `${-h / 2}px` };
}

export function HomeHeroCollage({
  headline,
  subline,
  primary,
  secondary,
  marks,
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
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pin = host.querySelector<HTMLElement>(".hvch-pin");
    const faces = Array.from(host.querySelectorAll<HTMLElement>(".hvch-face"));
    const shades = faces.map((f) => f.querySelector<HTMLElement>(".hvch-shade"));
    if (reduce || !pin || faces.length < 2) return;

    let prog = 0;
    let settle = 0;
    let raf = 0;

    const place = (p: number) => {
      faces.forEach((f, i) => {
        f.style.opacity = "0";
        f.style.pointerEvents = "none";
        f.style.zIndex = "1";
        f.style.transition = "";
        if (shades[i]) shades[i]!.style.opacity = "0";
      });
      const q = Math.max(0, Math.min(p, faces.length - 1));
      const base = Math.floor(q);
      const t = q - base;
      const ease = t * t * (3 - 2 * t);
      const sign = base % 2 === 0 ? 1 : -1;
      const a = faces[base];
      const b = faces[base + 1];
      if (!a) return;
      const shade = Math.sin(Math.PI * ease);

      a.style.display = "block";
      a.style.opacity = "1";
      a.style.pointerEvents = "auto";
      a.style.zIndex = "3";
      a.style.transform = `translateZ(0px) rotateY(${sign * 360 * ease}deg) rotateX(${-TILT * 0.5 * shade}deg)`;
      const as = shades[base];
      if (as) {
        as.style.opacity = String(0.55 * shade);
        as.style.backgroundImage = `linear-gradient(${sign > 0 ? 90 : 270}deg, rgba(23,22,21,0.82), rgba(23,22,21,0) 74%)`;
      }

      if (b && t > 0.001) {
        b.style.display = "block";
        b.style.opacity = "1";
        b.style.zIndex = "2";
        b.style.transform = `translateZ(${-DEPTH * (1 - ease)}px) rotateY(0deg) rotateX(0deg)`;
        const bs = shades[base + 1];
        if (bs) {
          bs.style.opacity = String(0.28 * (1 - ease));
          bs.style.backgroundImage = `linear-gradient(${sign > 0 ? 90 : 270}deg, rgba(23,22,21,0.82), rgba(23,22,21,0) 74%)`;
        }
      }
    };

    const overshoot = (idx: number, sign: number) => {
      const f = faces[idx];
      if (!f) return;
      f.style.transition = "transform 120ms ease-out";
      f.style.transform = `translateZ(0px) rotateY(${3 * sign}deg) rotateX(0deg)`;
      window.setTimeout(() => {
        f.style.transition = "transform 160ms ease-in-out";
        f.style.transform = "translateZ(0px) rotateY(0deg) rotateX(0deg)";
        window.setTimeout(() => {
          f.style.transition = "";
        }, 180);
      }, 130);
    };

    const snap = () => {
      const target = Math.max(0, Math.min(faces.length - 1, Math.round(prog)));
      if (Math.abs(prog - target) < 0.001) return;
      prog = target;
      place(prog);
      const sign = target % 2 === 0 ? 1 : -1;
      if (target > 0) overshoot(target, sign);
    };

    const onScroll = () => {
      const narrow = window.matchMedia("(max-width: 767px)").matches;
      if (narrow) {
        pin.style.height = "";
        prog = 0;
        place(0);
        return;
      }
      pin.style.height = `${HOLD + (faces.length - 1) * PER + Math.round(window.innerHeight * 0.92)}px`;
      const top = pin.offsetTop;
      const y = Math.max(0, window.scrollY - top);
      if (y < HOLD) {
        prog = 0;
        window.clearTimeout(settle);
        if (raf) window.cancelAnimationFrame(raf);
        raf = 0;
        const stuck = window.scrollY + 1 >= top;
        faces.forEach((f, i) => {
          const show = stuck && i === 0;
          f.style.opacity = show ? "1" : "0";
          f.style.pointerEvents = show ? "auto" : "none";
          f.style.transition = "";
          f.style.zIndex = show ? "3" : "1";
          f.style.transform = show ? "translateZ(0px) rotateY(0deg) rotateX(0deg)" : "";
          if (shades[i]) shades[i]!.style.opacity = "0";
        });
        return;
      }
      prog = Math.min(faces.length - 1, (y - HOLD) / PER);
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        faces.forEach((f) => {
          f.style.transition = "";
        });
        place(prog);
      });
      window.clearTimeout(settle);
      settle = window.setTimeout(snap, 170);
    };

    faces.forEach((f, i) => {
      f.style.opacity = "0";
      f.style.pointerEvents = "none";
      if (shades[i]) shades[i]!.style.opacity = "0";
    });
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

  return (
    <section ref={root} className="hvch" data-hero-collage>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="hvch-inner">
        <a className="hvch-mark" href="/" aria-label="HotelsVendors">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-white.svg" width={168} height={39} alt="HotelsVendors" />
        </a>
        <h1>{headline}</h1>
        <p className="hvch-sub">{subline}</p>
        <div className="hvch-ctas">
          <a className="hvch-pill primary" href={primary.href}>{primary.label}</a>
          <a className="hvch-pill secondary" href={secondary.href}>{secondary.label}</a>
        </div>

        <div className="hvch-band" aria-label="Hotel procurement scenes">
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
              <img src={c.src} width={c.fw} height={c.fh} alt="" loading="eager" decoding="async" />
            </figure>
          ))}
        </div>

        <div className="hvch-pin">
          <div className="hvch-stage" aria-hidden="true">
            {FACES.map((f, i) => (
              <figure className="hvch-face" data-face={i} key={f.src} style={faceStyle(f.fw, f.fh)}>
                <div className="hvch-shot" style={{ width: "100%", height: "100%" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.src} width={f.fw} height={f.fh} alt="" loading={i === 0 ? "eager" : "lazy"} decoding="async" />
                  <span className="hvch-shade" aria-hidden="true" />
                </div>
              </figure>
            ))}
          </div>
        </div>

        <div className="hvch-marks">
          <div className="hvch-rule" aria-hidden="true" />
          <div className="hvch-cap"><span className="hvch-dot" aria-hidden="true" />Registry</div>
          {[marks.slice(0, 3), marks.slice(3, 6)].filter((row) => row.length > 0).map((row, ri) => (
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
