"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";

const MOBILE_CSS = '\n.hvboard .hv-mhead{display:none}\n.hvboard .hv-mpanel{display:none}\n@media (max-width:820px){\n.hvboard .hv-head{height:64px}\n.hvboard .hv-head>.el{display:none !important}\n.hvboard .hv-mhead{display:flex;align-items:center;justify-content:space-between;height:64px;padding:0 16px;gap:12px;pointer-events:auto}\n.hvboard .hv-mbrand{display:flex;align-items:center;gap:9px;text-decoration:none;pointer-events:auto}\n.hvboard .hv-mbrand img.mk{width:26px;height:26px;display:block}\n.hvboard .hv-mbrand img.wd{width:104px;height:auto;display:block}\n.hvboard .hv-macts{display:flex;align-items:center;gap:8px}\n.hvboard .hv-mbtn{width:40px;height:40px;display:grid;place-items:center;background:transparent;border:1px solid rgba(242,238,232,.28);border-radius:2px;color:#F2EEE8;padding:0;cursor:pointer}\n.hvboard .hv-mbtn svg{width:18px;height:18px;display:block}\n.hvboard .hv-mpanel{display:none;position:absolute;left:0;right:0;top:100%;background:#111111;border-top:1px solid rgba(242,238,232,.14);box-shadow:0 18px 40px rgba(0,0,0,.5);padding:14px 16px 22px;max-height:calc(100vh - 64px);overflow:auto;pointer-events:auto}\n.hvboard .hv-mpanel[data-open="1"]{display:block}\n.hvboard .hv-msearch{display:flex;gap:8px}\n.hvboard .hv-msearch input{flex:1 1 auto;min-width:0;height:44px;background:rgba(17,17,17,.6);border:1px solid rgba(242,238,232,.30);border-radius:2px;color:#F2EEE8;padding:0 12px;font:500 15px "HVPJS",system-ui,sans-serif}\n.hvboard .hv-msearch button{flex:0 0 auto;height:44px;padding:0 16px;background:transparent;border:1px solid rgba(242,238,232,.42);border-radius:2px;color:#F2EEE8;font:600 12px "HVPJS",system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase}\n.hvboard .hv-mlist{list-style:none;margin:0;padding:0}\n.hvboard .hv-mlist a{display:block;text-decoration:none}\n.hvboard .hv-mt{display:block;padding:14px 0 9px;font:500 12px "HVPJS",system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#9B9A9A;border-bottom:1px solid rgba(242,238,232,.10);text-decoration:none}\n.hvboard .hv-mt[data-active="1"]{color:#F2EEE8;box-shadow:inset 0 -2px 0 #A67C1E}\n.hvboard .hv-ms{display:block;padding:11px 0 11px 12px;font:500 15px "HVPJS",system-ui,sans-serif;color:#D8D4CD;border-bottom:1px solid rgba(242,238,232,.06)}\n.hvboard .hv-mrow{display:flex;gap:10px;padding:14px 0 0}\n.hvboard .hv-mrow a,.hvboard .hv-mlang{flex:1 1 0;text-align:center;padding:12px 0;border:1px solid rgba(242,238,232,.28);border-radius:2px;font:600 12px "HVPJS",system-ui,sans-serif;letter-spacing:.08em;color:#F2EEE8;text-transform:uppercase;text-decoration:none;background:transparent;cursor:pointer}\n}\n';

/* The homepage hero and header, ported from the approved board. The photograph plane
   turns through fifteen frames behind a still type plane; the header row is the live
   site's own row; the intro opens zoomed on the one lockup before anything runs. */

type Item = {
  id: string; kind: string; grp: string; x: number; y: number; size?: number; w?: number; h?: number;
  text?: string; cls?: string; src?: string; num?: string; label?: string; title?: string; sub?: string;
  menu?: string; active?: number; align?: string;
  ph?: { x: number; y: number; size?: number; w?: number; h?: number };
};

const CSS = ".hvboard{--hv-k:0.64;position:relative;width:100%;background:#111;color:#F2EEE8}\n.hvboard .hv-head{position:fixed;top:0;left:0;right:0;z-index:60;width:100%;height:calc(143px * var(--hv-k));pointer-events:none;transition:background-color .18s linear,box-shadow .18s linear;background:transparent}\n.hvboard .hv-head.solid{background:#111111;box-shadow:0 1px 0 rgba(242,238,232,.10)}\n.hvboard .hv-head .el{pointer-events:auto}\n.hvboard .hv-frame{position:relative;width:100%;aspect-ratio:2254/1424;overflow:hidden;background:#111}\n@media (max-width:820px){.hvboard .hv-frame{aspect-ratio:390/844}}\n.hvboard .hv-scroll{position:absolute;inset:0;overflow:hidden;perspective:1400px;perspective-origin:50% 45%}\n.hvboard .hv-scene{position:absolute;inset:0;will-change:transform}\n.hvboard .hv-slides{position:absolute;inset:0}\n.hvboard .hv-slide{position:absolute;inset:0;overflow:hidden;display:none}\n.hvboard .hv-slide:first-child{display:block}\n.hvboard .hv-slide img{width:100%;height:100%;object-fit:cover;display:block}\n.hvboard .hv-slide .scrim{position:absolute;inset:0;pointer-events:none;opacity:0;background:linear-gradient(to left,rgba(0,0,0,.10) 0%,rgba(0,0,0,.10) 72%,rgba(0,0,0,.62) 100%)}\n.hvboard .hv-type{position:absolute;inset:0}\n.hvboard .hv-tint{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(17,17,17,.97) 0%,rgba(17,17,17,.97) 34%,rgba(17,17,17,.93) 40%,rgba(17,17,17,.82) 46%,rgba(17,17,17,.66) 52%,rgba(17,17,17,.42) 62%,rgba(17,17,17,.18) 74%,rgba(17,17,17,0) 84%)}\n.hvboard .hv-pscrim{position:absolute;inset:0;pointer-events:none;z-index:3;background:linear-gradient(180deg,rgba(17,17,17,.62) 0%,rgba(17,17,17,.55) 6%,rgba(17,17,17,.30) 13%,rgba(17,17,17,.10) 18%,rgba(17,17,17,0) 24%,rgba(17,17,17,0) 74%,rgba(17,17,17,.22) 82%,rgba(17,17,17,.48) 90%,rgba(17,17,17,.55) 100%)}\n@media (max-width:820px){.hvboard .hv-tint{background:linear-gradient(180deg,rgba(17,17,17,.97) 0%,rgba(17,17,17,.97) 26%,rgba(17,17,17,.86) 34%,rgba(17,17,17,.6) 41%,rgba(17,17,17,.3) 47%,rgba(17,17,17,.06) 53%,rgba(17,17,17,0) 58%,rgba(17,17,17,.08) 66%,rgba(17,17,17,.5) 74%,rgba(17,17,17,.86) 82%,rgba(17,17,17,.97) 89%,rgba(17,17,17,.97) 100%)}.hvboard .hv-pscrim{display:none}}\n.hvboard .hv-els{position:absolute;inset:0;pointer-events:none}\n.hvboard .hv-els .el{pointer-events:auto}\n.hvboard .el{position:absolute;white-space:nowrap;line-height:1;cursor:pointer;margin:0}\n.hvboard .el.panel,.hvboard .el.field,.hvboard .el.btn,.hvboard .el.line,.hvboard .el.box,.hvboard .el.tri{cursor:default}\n.hvboard .t-nav{font-family:\"HVPJS\",system-ui,sans-serif;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:#9B9A9A}\n.hvboard .t-nav[data-active=\"1\"]{color:#F2EEE8}\n.hvboard .head{font-family:\"HVPJS\",system-ui,sans-serif;color:#F6F2EA;font-weight:400;letter-spacing:-.012em;line-height:1.05;white-space:normal}\n.hvboard .t-eyebrow{color:#868481;letter-spacing:.04em;text-transform:uppercase;font-family:\"SF Mono\",ui-monospace,monospace}\n.hvboard .t-slogan{font-family:\"HVPJS\",system-ui,sans-serif;color:#9F9D99;letter-spacing:.06em}\n.hvboard .cap{display:grid;grid-template-columns:auto max-content 1fr;align-items:start}\n.hvboard .cap .num{color:#666564;font-family:\"HVPJS\",system-ui,sans-serif;font-weight:500;letter-spacing:.14em}\n.hvboard .cap .ttl{color:#C6C4BE;font-family:\"HVPJS\",system-ui,sans-serif;font-weight:600;letter-spacing:.18em;text-transform:uppercase}\n.hvboard .cap .sub{color:#666564;display:block;margin-top:6px;font-family:\"HVPJS\",system-ui,sans-serif;font-weight:400;letter-spacing:normal;text-transform:none}\n.hvboard .cap .rule{height:0;border-top:1px solid rgba(242,238,232,.16)}\n.hvboard .cnt{white-space:nowrap;font-family:\"HVPJS\",system-ui,sans-serif}\n.hvboard .cnt span{color:#B1AFAB}\n.hvboard .cnt b{color:#B1AFAB;font-family:\"SF Mono\",ui-monospace,monospace;font-weight:600;letter-spacing:.1em;margin-right:.5em}\n.hvboard .line{border-top:1px solid rgba(242,238,232,.14)}\n.hvboard .box{background:#A67C1E}\n.hvboard .tri{background:#9B9A9A;clip-path:polygon(0 0,100% 0,50% 100%)}\n.hvboard .field{background:rgba(17,17,17,.30);border:1px solid rgba(242,238,232,.30);border-radius:2px}\n.hvboard .btn{background:transparent;border:1px solid rgba(242,238,232,.42);border-radius:2px}\n.hvboard .panel{background:rgba(17,17,17,.93);border:1px solid rgba(242,238,232,.16);box-shadow:0 10px 26px rgba(0,0,0,.45)}\n.hvboard .t-menuitem{font-family:\"HVPJS\",system-ui,sans-serif;color:#D8D4CD;font-weight:500;letter-spacing:.01em}\n.hvboard .t-ph{font-family:\"HVPJS\",system-ui,sans-serif;color:#8E8B87;font-weight:500}\n.hvboard .t-btn{font-family:\"HVPJS\",system-ui,sans-serif;color:#F2EEE8;font-weight:600;letter-spacing:.08em}\n.hvboard .t-cta{font-family:\"HVPJS\",system-ui,sans-serif;color:#C9C5BE;font-weight:600}\n.hvboard .t-ar{font-family:\"Noto Sans Arabic\",\"Geeza Pro\",\"HVPJS\",system-ui,sans-serif;color:#C9C5BE;font-weight:500}\n@font-face{font-family:\"HVPJS\";font-style:normal;font-weight:400;font-display:swap;src:url(\"/hv-fonts/pjs-400.woff2\") format(\"woff2\")}\n@font-face{font-family:\"HVPJS\";font-style:normal;font-weight:500;font-display:swap;src:url(\"/hv-fonts/pjs-500.woff2\") format(\"woff2\")}\n@font-face{font-family:\"HVPJS\";font-style:normal;font-weight:600;font-display:swap;src:url(\"/hv-fonts/pjs-600.woff2\") format(\"woff2\")}\n@font-face{font-family:\"HVPJS\";font-style:normal;font-weight:700;font-display:swap;src:url(\"/hv-fonts/pjs-700.woff2\") format(\"woff2\")}\n";

const ITEMS: Item[] = [
  { id: 'gold', kind: 'box', grp: 'header', x: 78.00, y: 91.85, size: 8.00, w: 8.00, h: 8.00 , ph: { x: 20.00, y: 28.46, size: 3.17, w: 3.17, h: 3.17 } },
  { id: 'logo-mark', kind: 'img', grp: 'header', src: '/hv-brand/logo-part-mark.svg', x: 162.88, y: 31.80, size: 28.99, w: 28.99, h: 45.97 , ph: { x: 53.63, y: 4.67, size: 11.48, w: 11.48, h: 18.21 } },
  { id: 'logo-word', kind: 'img', grp: 'header', src: '/hv-brand/logo-part-word.svg', x: 100.00, y: 89.35, size: 154.74, w: 154.74, h: 13.00 , ph: { x: 28.72, y: 27.47, size: 61.29, w: 61.29, h: 5.15 } },
  { id: 'logo-tag', kind: 'img', grp: 'header', src: '/hv-brand/logo-part-tag.svg', x: 116.76, y: 107.71, size: 121.18, w: 121.18, h: 6.61 , ph: { x: 35.35, y: 34.74, size: 48.00, w: 48.00, h: 2.61 } },
  { id: 'nav1', kind: 'text', grp: 'header', cls: 't-nav', x: 385.85, y: 62.00, size: 20, text: 'PLATFORM', active: 1, ph: { x: 100.0, y: 40.0, size: 7.5 } },
  { id: 'nav2', kind: 'text', grp: 'header', cls: 't-nav', x: 548.20, y: 62.00, size: 20, text: 'SOLUTIONS', ph: { x: 152.5, y: 40.0, size: 7.5 } },
  { id: 'nav3', kind: 'text', grp: 'header', cls: 't-nav', x: 724.20, y: 62.00, size: 20, text: 'CATALOGUE', ph: { x: 209.5, y: 40.0, size: 7.5 } },
  { id: 'nav4', kind: 'text', grp: 'header', cls: 't-nav', x: 905.70, y: 62.00, size: 20, text: 'HOVIN', ph: { x: 264.4, y: 40.0, size: 7.5 } },
  { id: 'nav5', kind: 'text', grp: 'header', cls: 't-nav', x: 1018.20, y: 62.00, size: 20, text: 'COMPANY', ph: { x: 295.9, y: 40.0, size: 7.5 } },
  { id: 'nav1caret', kind: 'tri', grp: 'header', x: 526.30, y: 69.00, size: 10, h: 6, ph: { x: 146.5, y: 42.5, size: 4, h: 2.4 } },
  { id: 'nav2caret', kind: 'tri', grp: 'header', x: 702.20, y: 69.00, size: 10, h: 6, ph: { x: 203.5, y: 42.5, size: 4, h: 2.4 } },
  { id: 'nav5caret', kind: 'tri', grp: 'header', x: 1152.80, y: 69.00, size: 10, h: 6, ph: { x: 340.5, y: 42.5, size: 4, h: 2.4 } },
  { id: 'navline', kind: 'box', grp: 'header', x: 385.85, y: 88.00, size: 131.00, w: 131.00, h: 3, ph: { x: 100.0, y: 49.5, size: 44.4, h: 2 } },
  { id: 'm1panel', kind: 'panel', grp: 'header', menu: 'm1', x: 508.70, y: 106.80, size: 375.70, h: 166.00, ph: { x: 96.00, y: 56.00, size: 170.00, h: 62.00 } },
  { id: 'm1a', kind: 'text', grp: 'header', cls: 't-menuitem', menu: 'm1', x: 528.70, y: 124.80, size: 18, text: 'How It Works', ph: { x: 104.00, y: 64.00, size: 7 } },
  { id: 'm1b', kind: 'text', grp: 'header', cls: 't-menuitem', menu: 'm1', x: 528.70, y: 193.60, size: 18, text: 'E-Invoicing', ph: { x: 104.00, y: 90.00, size: 7 } },
  { id: 'm2panel', kind: 'panel', grp: 'header', menu: 'm2', x: 646.90, y: 106.80, size: 375.70, h: 303.80, ph: { x: 144.00, y: 56.00, size: 170.00, h: 114.00 } },
  { id: 'm2a', kind: 'text', grp: 'header', cls: 't-menuitem', menu: 'm2', x: 666.90, y: 124.80, size: 18, text: 'For Hotels', ph: { x: 152.00, y: 64.00, size: 7 } },
  { id: 'm2b', kind: 'text', grp: 'header', cls: 't-menuitem', menu: 'm2', x: 666.90, y: 193.60, size: 18, text: 'For Suppliers', ph: { x: 152.00, y: 90.00, size: 7 } },
  { id: 'm2c', kind: 'text', grp: 'header', cls: 't-menuitem', menu: 'm2', x: 666.90, y: 262.40, size: 18, text: 'Funders', ph: { x: 152.00, y: 116.00, size: 7 } },
  { id: 'm2d', kind: 'text', grp: 'header', cls: 't-menuitem', menu: 'm2', x: 666.90, y: 331.20, size: 18, text: 'Logistics & Carriers', ph: { x: 152.00, y: 142.00, size: 7 } },
  { id: 'm5panel', kind: 'panel', grp: 'header', menu: 'm5', x: 1020.40, y: 106.80, size: 375.70, h: 303.80, ph: { x: 210.00, y: 56.00, size: 170.00, h: 114.00 } },
  { id: 'm5a', kind: 'text', grp: 'header', cls: 't-menuitem', menu: 'm5', x: 1040.40, y: 124.80, size: 18, text: 'About', ph: { x: 218.00, y: 64.00, size: 7 } },
  { id: 'm5b', kind: 'text', grp: 'header', cls: 't-menuitem', menu: 'm5', x: 1040.40, y: 193.60, size: 18, text: 'Contact', ph: { x: 218.00, y: 90.00, size: 7 } },
  { id: 'm5c', kind: 'text', grp: 'header', cls: 't-menuitem', menu: 'm5', x: 1040.40, y: 262.40, size: 18, text: 'Investors', ph: { x: 218.00, y: 116.00, size: 7 } },
  { id: 'm5d', kind: 'text', grp: 'header', cls: 't-menuitem', menu: 'm5', x: 1040.40, y: 331.20, size: 18, text: 'Support', ph: { x: 218.00, y: 142.00, size: 7 } },
  { id: 'sfield', kind: 'field', grp: 'header', x: 1329.60, y: 37.20, size: 227.90, h: 69.60, ph: { x: 100.00, y: 8.00, size: 100.00, h: 22.00 } },
  { id: 'sph', kind: 'text', grp: 'header', cls: 't-ph', x: 1347.60, y: 63.00, size: 18, text: 'Search suppliers', ph: { x: 104.00, y: 15.60, size: 6.5 } },
  { id: 'sbtn', kind: 'btn', grp: 'header', x: 1569.90, y: 46.70, size: 99.40, h: 50.60, ph: { x: 204.00, y: 8.00, size: 30.00, h: 22.00 } },
  { id: 'sbtntxt', kind: 'text', grp: 'header', cls: 't-btn', align: 'center', x: 1619.60, y: 64.50, size: 15, text: 'Search', ph: { x: 219.00, y: 16.20, size: 6.0 } },
  { id: 'ar', kind: 'text', grp: 'header', cls: 't-ar', x: 1705.50, y: 62.00, size: 20, text: '\u0627\u0644\u0639\u0631\u0628\u064a\u0629', ph: { x: 240.00, y: 12.00, size: 7.0 } },
  { id: 'signin', kind: 'text', grp: 'header', cls: 't-cta', x: 1835.10, y: 62.00, size: 20, text: 'Sign in', ph: { x: 272.00, y: 12.00, size: 7.0 } },
  { id: 'create', kind: 'text', grp: 'header', cls: 't-cta', x: 1955.90, y: 62.00, size: 20, text: 'Create account', ph: { x: 312.00, y: 12.00, size: 7.0 } },
  { id: 'hrule', kind: 'line', grp: 'header', x: 0, y: 143, size: 2254, w: 2254 , ph: { x: 0, y: 62, size: 390 } },
  { id: 'eyebrow', kind: 'text', grp: 'hero', cls: 't-eyebrow', x: 90, y: 247, size: 16.0, text: 'ONE RECORD \u00b7 REQUEST TO SETTLEMENT' , ph: { x: 20, y: 84, size: 8 } },
  { id: 'eyebrowrule', kind: 'line', grp: 'hero', x: 79, y: 276, size: 859, w: 859 , ph: { x: 20, y: 100, size: 160 } },
  { id: 'cap1', kind: 'cap', grp: 'hero', x: 79, y: 330, size: 15.0, w: 861, num: '01', title: 'ONE REQUIREMENT', sub: 'Every supplier prices the same line.' , ph: { x: 20, y: 127, size: 8.5, w: 350 } },
  { id: 'cap2', kind: 'cap', grp: 'hero', x: 79, y: 410, size: 15.0, w: 861, num: '02', title: 'TWO SIGNATURES', sub: 'Before an order is issued.' , ph: { x: 20, y: 171, size: 8.5, w: 350 } },
  { id: 'cap3', kind: 'cap', grp: 'hero', x: 79, y: 490, size: 15.0, w: 861, num: '03', title: 'RECEIPT AGAINST INVOICE', sub: 'Line by line, before settlement.' , ph: { x: 20, y: 215, size: 8.5, w: 350 } },
  { id: 'cap4', kind: 'cap', grp: 'hero', x: 79, y: 570, size: 15.0, w: 861, num: '04', title: 'ETA CHECK', sub: 'UUID and both tax numbers, before payment.' , ph: { x: 20, y: 259, size: 8.5, w: 350 } },
  { id: 'headline', kind: 'head', cls: 'head', grp: 'hero', x: 80, y: 1002, size: 76.5, w: 1000, text: 'The full procurement system built for Egyptian hotels.' , ph: { x: 20, y: 639, size: 24, w: 350 } },
  { id: 'subline', kind: 'text', grp: 'hero', cls: 't-slogan', x: 82, y: 1207, size: 22.0, text: 'KNOW WHAT YOU ARE SPENDING BEFORE YOU SPEND IT.' , ph: { x: 20, y: 700, size: 8 } },
  { id: 'count1', kind: 'count', grp: 'hero', x: 79, y: 1273, size: 19.2, num: '2,553', label: 'PRODUCTS' , ph: { x: 20, y: 726, size: 8 } },
  { id: 'count2', kind: 'count', grp: 'hero', x: 280, y: 1273, size: 19.2, num: '154', label: 'SUPPLIERS' , ph: { x: 100, y: 726, size: 8 } },
  { id: 'count3', kind: 'count', grp: 'hero', x: 460, y: 1273, size: 19.2, num: '9', label: 'SUPPLIES CATEGORIES' , ph: { x: 180, y: 726, size: 8 } },
];


const LINKS: Record<string, string> = {
  nav3: "/catalog", nav4: "/hovin",
  m1a: "/platform", m1b: "/eta-connect",
  m2a: "/solutions/hotels", m2b: "/solutions/suppliers", m2c: "/solutions/funders", m2d: "/carriers",
  m5a: "/about", m5b: "/contact", m5c: "/investors", m5d: "/support",
  signin: "/login", create: "/register", sbtn: "/suppliers/registry",
};

const MENUS: Record<string, string> = { nav1: "m1", nav2: "m2", nav5: "m5" };

/* The counter line stays wired to the catalogue totals but is not rendered until
   the public total is a number worth printing on the homepage. */
const SHOW_COUNTS = false;

export function HomeHeroBoard({
  productCount,
  supplierCount,
  belowStage,
}: {
  productCount: number;
  supplierCount: number;
  belowStage?: ReactNode;
}) {
  const root = useRef<HTMLDivElement | null>(null);
  const { locale, toggleLocale } = useLanguage();

  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const frame = host.querySelector<HTMLElement>(".hv-frame");
    const head = host.querySelector<HTMLElement>(".hv-head");
    const scene = host.querySelector<HTMLElement>(".hv-scene");
    const slidesHost = host.querySelector<HTMLElement>(".hv-slides");
    const typeLayer = host.querySelector<HTMLElement>(".hv-type");
    const els = host.querySelector<HTMLElement>(".hv-els");
    if (!frame || !head || !scene || !slidesHost || !typeLayer || !els) return;

    const phone = () => window.matchMedia("(max-width: 820px)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes: Record<string, HTMLElement> = {};
    const el = (cls: string) => { const d = document.createElement("div"); d.className = cls; return d; };

    ITEMS.forEach((it) => {
      let node: HTMLElement;
      if (it.kind === "text" || it.kind === "head") {
        node = document.createElement(it.kind === "head" ? "h1" : "div");
        node.className = "el " + (it.cls || "");
        node.textContent = it.text || "";
      }
      else if (it.kind === "cap") {
        node = el("el cap");
        node.innerHTML = '<span class="num"></span><span class="body"><span class="ttl"></span><span class="sub"></span></span><span class="rule"></span>';
        (node.querySelector(".num") as HTMLElement).textContent = it.num || "";
        (node.querySelector(".ttl") as HTMLElement).textContent = it.title || "";
        (node.querySelector(".sub") as HTMLElement).textContent = it.sub || "";
      } else if (it.kind === "count") {
        node = el("el cnt");
        node.innerHTML = "<b></b><span></span>";
        const value = it.id === "count1" ? productCount.toLocaleString("en-GB") : it.id === "count2" ? supplierCount.toLocaleString("en-GB") : "";
        (node.querySelector("b") as HTMLElement).textContent = value;
        (node.querySelector("span") as HTMLElement).textContent = it.label || "";
        if (!SHOW_COUNTS || !value) node.style.display = "none";
      } else if (it.kind === "img") {
        node = el("el");
        node.style.backgroundImage = "url(" + (it.src || "") + ")";
        node.style.backgroundRepeat = "no-repeat";
        node.style.backgroundPosition = "left center";
        node.style.backgroundSize = "contain";
      } else node = el("el " + it.kind);
      if (it.active) node.dataset.active = "1";
      node.dataset.id = it.id;
      if (it.menu) node.dataset.menu = it.menu;
      if (LINKS[it.id]) { node.setAttribute("role", "link"); node.tabIndex = 0; node.dataset.href = LINKS[it.id]; }
      if (MENUS[it.id]) { node.setAttribute("role", "button"); node.tabIndex = 0; node.setAttribute("aria-expanded", "false"); }
      if (it.kind === "panel" || it.kind === "field" || it.kind === "btn") node.style.display = "none";
      (it.grp === "header" ? head : els).appendChild(node);
      nodes[it.id] = node;
    });

    const slides: HTMLElement[] = [];
    for (let n = 1; n <= 15; n++) {
      const d = el("hv-slide");
      d.dataset.slide = String(n);
      const im = document.createElement("img");
      im.alt = "";
      im.decoding = "async";
      d.append(im, el("scrim"));
      slidesHost.appendChild(d);
      slides.push(d);
    }
    const src = (n: number) => "/hv-carousel/c" + String(n).padStart(2, "0") + "-" + (phone() ? "390x844" : "1440x900") + ".webp";
    const setSrcs = () => slides.forEach((d, i) => {
      const im = d.querySelector("img");
      const s = src(i + 1);
      if (im && im.getAttribute("src") !== s) im.src = s;
    });

    function paint() {
      const k = frame!.clientWidth / (phone() ? 390 : 2254);
      host!.style.setProperty("--hv-k", String(k));
      ITEMS.forEach((it) => {
        const v = (phone() && it.ph ? it.ph : it) as { x: number; y: number; size?: number; w?: number; h?: number };
        const node = nodes[it.id];
        if (!node) return;
        node.style.left = v.x * k + "px";
        node.style.top = v.y * k + "px";
        const size = v.size || 0;
        if (it.kind === "text" || it.kind === "head" || it.kind === "cap" || it.kind === "count") node.style.fontSize = size * k + "px";
        if (it.kind === "img" || it.kind === "box" || it.kind === "tri" || it.kind === "field" || it.kind === "btn" || it.kind === "panel") {
          node.style.width = size * k + "px";
          node.style.height = (v.h || 0) * k + "px";
        }
        if (it.kind === "line") node.style.width = size * k + "px";
        if (it.kind === "head") node.style.width = (v.w || 0) * k + "px";
        if (it.kind === "cap") {
          node.style.width = (v.w || 0) * k + "px";
          const ph = phone();
          node.style.gridTemplateColumns = (ph ? "1.76em" : "3.53em") + " max-content 1fr";
          (node.querySelector(".num") as HTMLElement).style.fontSize = (ph ? 0.94 : 0.78) + "em";
          (node.querySelector(".sub") as HTMLElement).style.fontSize = (ph ? 1.12 : 1.43) + "em";
          const rule = node.querySelector(".rule") as HTMLElement;
          rule.style.marginLeft = ph ? "1.2em" : "3.73em";
          rule.style.marginTop = size * k * 0.45 + "px";
        }
        if (it.kind === "count") {
          const ls = phone() ? "0.04em" : "0.1em";
          node.style.letterSpacing = ls;
          const b = node.querySelector("b");
          if (b) (b as HTMLElement).style.letterSpacing = ls;
        }
        node.style.zIndex = it.kind === "panel" ? "5" : it.kind === "field" || it.kind === "btn" ? "5"
          : it.kind === "line" || it.kind === "box" || it.kind === "tri" ? "4" : "6";
        if (it.kind === "field" || it.kind === "btn") node.style.display = "";
      });
      setMenu(openMenu);
      const active = ITEMS.find((i) => i.active);
      const nl = nodes.navline;
      const a = active ? nodes[active.id] : null;
      if (a && nl) {
        nl.style.left = a.style.left;
        nl.style.width = a.getBoundingClientRect().width + "px";
        nl.style.top = parseFloat(a.style.top) + (active!.size || 0) * k * 1.35 + "px";
      }
    }

    let openMenu: string | null = null;
    const setMenu = (m: string | null) => {
      openMenu = m;
      ITEMS.forEach((it) => {
        if (!it.menu) return;
        const n = nodes[it.id];
        if (n) n.style.display = openMenu === it.menu ? "" : "none";
      });
      Object.keys(MENUS).forEach((tab) => {
        const t = nodes[tab];
        if (t) t.setAttribute("aria-expanded", openMenu === MENUS[tab] ? "true" : "false");
      });
    };
    setMenu(null);

    const go = (href: string) => { window.location.href = href; };
    const onPointer = (ev: Event) => {
      const target = ev.target as HTMLElement;
      const t = target.closest ? (target.closest(".el") as HTMLElement | null) : null;
      if (!t) { if (openMenu) setMenu(null); return; }
      if (t.dataset.menu) { const href = LINKS[t.dataset.id || ""]; if (href) go(href); return; }
      const menu = MENUS[t.dataset.id || ""];
      if (menu) { setMenu(openMenu === menu ? null : menu); return; }
      const href = t.dataset.href;
      if (href) go(href); else if (openMenu) setMenu(null);
    };
    const onKey = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement;
      const t = target.closest ? (target.closest(".el") as HTMLElement | null) : null;
      if (!t) return;
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        const menu = MENUS[t.dataset.id || ""];
        if (menu) { setMenu(openMenu === menu ? null : menu); return; }
        const href = t.dataset.href;
        if (href) go(href);
      }
      if (ev.key === "Escape" && openMenu) setMenu(null);
    };
    host.addEventListener("pointerdown", onPointer);
    host.addEventListener("keydown", onKey);

    const mbtns = Array.from(host.querySelectorAll<HTMLButtonElement>(".hv-mbtn"));
    const mpanels = Array.from(host.querySelectorAll<HTMLElement>(".hv-mpanel"));
    const setPanel = (name: string | null) => {
      mpanels.forEach((pn) => { pn.dataset.open = pn.dataset.panel === name ? "1" : "0"; });
      mbtns.forEach((b) => b.setAttribute("aria-expanded", b.dataset.act === name ? "true" : "false"));
      if (name === "search") {
        const inp = host.querySelector<HTMLInputElement>(".hv-msearch input");
        if (inp) window.setTimeout(() => inp.focus(), 40);
      }
    };
    const onMBtn = (ev: Event) => {
      const b = (ev.target as HTMLElement).closest ? ((ev.target as HTMLElement).closest(".hv-mbtn") as HTMLElement | null) : null;
      if (!b) return;
      const name = b.dataset.act || null;
      const open = mpanels.find((pn) => pn.dataset.open === "1");
      const openName = open ? open.dataset.panel || null : null;
      setPanel(openName === name ? null : name);
    };
    mbtns.forEach((b) => b.addEventListener("click", onMBtn));
    const onDocDown = (ev: Event) => {
      const t = ev.target as HTMLElement;
      if (!t.closest || !t.closest(".hv-head")) setPanel(null);
    };
    document.addEventListener("pointerdown", onDocDown);
    const onMKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") setPanel(null); };
    document.addEventListener("keydown", onMKey);

    const INTRO = "perspective(1400px) scale(1.9) rotateX(5deg)";
    const REST = "perspective(1400px) scale(1) rotateX(0deg)";
    let landed = false;
    let started = false;

    const startCarousel = () => {
      if (started) return;
      started = true;
      const DWELL = 2400, TURN = 1600, CYCLE = DWELL + TURN;
      const DESK = [{ s: 1, tx: 0, ty: 0, rx: 0, ry: 0 }, { s: 1.14, tx: -4, ty: 2, rx: -2.5, ry: 3.5 }, { s: 1.1, tx: 3, ty: -1.5, rx: 2, ry: -2.5 }];
      const PHONE = [{ s: 1, tx: 0, ty: 0, rx: 0, ry: 0 }, { s: 1.1, tx: 0, ty: -4, rx: -1.6, ry: 2.6 }, { s: 1.06, tx: 0, ty: 3, rx: 1.6, ry: -2.4 }];
      const poses = () => (window.innerWidth > 820 ? DESK : PHONE);
      const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
      const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
      const clamp = (v: number, a: number) => Math.max(-a, Math.min(a, v));
      const N = slides.length;
      const state = (t: number) => {
        const T = poses();
        const n = Math.floor(Math.max(0, t) / CYCLE);
        const i = n % N;
        const q = Math.max(0, t) - n * CYCLE;
        if (q < DWELL) return { i, j: null as number | null, u: 0, pose: T[i % 3] as { s: number; tx: number; ty: number; rx: number; ry: number; z?: number } };
        const raw = (q - DWELL) / TURN, u = ease(raw), a = T[i % 3], b = T[(i + 1) % 3];
        return {
          i, j: (i + 1) % N, u,
          pose: {
            s: Math.max(lerp(a.s, b.s, u), 1.07), tx: lerp(a.tx, b.tx, u), ty: lerp(a.ty, b.ty, u),
            rx: lerp(a.rx, b.rx, u), ry: lerp(a.ry, b.ry, u), z: 110 * Math.sin(Math.PI * raw),
          },
        };
      };
      const apply = (st: ReturnType<typeof state>) => {
        const p = st.pose;
        const lim = Math.max(0, 50 - 50 / p.s - 3);
        scene!.style.transform = "translate3d(" + clamp(p.tx, lim) + "%," + clamp(p.ty, lim) + "%," + (p.z || 0) + "px) rotateX(" + p.rx + "deg) rotateY(" + p.ry + "deg) scale(" + p.s + ")";
        slides.forEach((sl, k) => {
          const sc = sl.querySelector(".scrim") as HTMLElement | null;
          if (st.j === null) {
            sl.style.display = k === st.i ? "block" : "none";
            sl.style.transform = "none";
            sl.style.zIndex = "1";
            if (sc) sc.style.opacity = "0";
            return;
          }
          const on = k === st.i || k === st.j;
          sl.style.display = on ? "block" : "none";
          if (!on) return;
          if (k === st.i) {
            sl.style.transform = "none";
            sl.style.zIndex = "1";
            if (sc) sc.style.opacity = "0";
          } else {
            sl.style.transformOrigin = "100% 50%";
            sl.style.transform = "perspective(1400px) rotateY(" + -84 * (1 - st.u) + "deg)";
            sl.style.zIndex = "2";
            if (sc) sc.style.opacity = String((0.9 * Math.sin(Math.PI * st.u)).toFixed(3));
          }
        });
      };
      if (reduce) { apply(state(0)); return; }
      const t0 = performance.now();
      let raf = 0;
      const tick = (now: number) => { apply(state(Math.max(0, now - t0))); raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) cancelAnimationFrame(raf);
        else raf = requestAnimationFrame(tick);
      });
    };

    const clearIntro = () => { scene!.style.transform = "none"; typeLayer!.style.transform = "none"; head!.style.transform = "none"; };
    const endIntro = () => {
      if (landed) return;
      landed = true;
      if (reduce) { clearIntro(); startCarousel(); return; }
      const o: KeyframeAnimationOptions = { duration: 1100, easing: "cubic-bezier(.22,.61,.36,1)", fill: "forwards" };
      const from = [{ transform: INTRO }];
      const to = [{ transform: REST }];
      const a = scene!.animate(from, o);
      const t = typeLayer!.animate(from, o);
      const h = head!.animate(from, o);
      a.onfinish = () => {
        clearIntro();
        try { a.cancel(); t.cancel(); h.cancel(); } catch {}
        startCarousel();
      };
    };

    const onScroll = () => {
      const solid = frame!.getBoundingClientRect().bottom <= head!.getBoundingClientRect().height + 4;
      head!.classList.toggle("solid", solid);
    };

    scene.style.transformOrigin = "0% 0%";
    typeLayer.style.transformOrigin = "0% 0%";
    head.style.transformOrigin = "0% 0%";
    if (!reduce) { scene.style.transform = INTRO; typeLayer.style.transform = INTRO; head.style.transform = INTRO; }

    paint();
    setSrcs();
    onScroll();
    const onResize = () => { paint(); setSrcs(); onScroll(); };
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    const inputs: (keyof WindowEventMap)[] = ["wheel", "touchstart", "pointerdown", "keydown"];
    inputs.forEach((e) => window.addEventListener(e, endIntro, { passive: true }));

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      inputs.forEach((e) => window.removeEventListener(e, endIntro));
      host.removeEventListener("pointerdown", onPointer);
      host.removeEventListener("keydown", onKey);
      mbtns.forEach((b) => b.removeEventListener("click", onMBtn));
      document.removeEventListener("pointerdown", onDocDown);
      document.removeEventListener("keydown", onMKey);
    };
  }, [productCount, supplierCount]);

  return (
    <div ref={root} className="hvboard" data-board-hero>
      <style dangerouslySetInnerHTML={{ __html: CSS + MOBILE_CSS }} />
      <div className="hv-head">
        <div className="hv-mhead">
          <a className="hv-mbrand" href="/" aria-label="HOTELSVENDORS home">
            <img className="mk" src="/hv-brand/logo-part-mark.svg" alt="" />
            <img className="wd" src="/hv-brand/logo-part-word.svg" alt="HOTELSVENDORS" />
          </a>
          <div className="hv-macts">
            <button type="button" className="hv-mbtn" data-act="search" aria-label="Search suppliers" aria-expanded="false">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5L21 21" /></svg>
            </button>
            <button type="button" className="hv-mbtn" data-act="menu" aria-label="Menu" aria-expanded="false">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg>
            </button>
          </div>
        </div>
        <div className="hv-mpanel" data-panel="search" data-open="0">
          <form className="hv-msearch" action="/suppliers/registry" method="get">
            <input type="search" name="q" placeholder="Search suppliers" aria-label="Search suppliers" />
            <button type="submit">Search</button>
          </form>
        </div>
        <div className="hv-mpanel" data-panel="menu" data-open="0">
          <ul className="hv-mlist">
            <li>
              <div className="hv-mt" data-active="1">Platform</div>
              <a className="hv-ms" href="/platform">Overview</a>
              <a className="hv-ms" href="/eta-connect">ETA Connect</a>
            </li>
            <li>
              <div className="hv-mt">Solutions</div>
              <a className="hv-ms" href="/solutions/hotels">For hotels</a>
              <a className="hv-ms" href="/solutions/suppliers">For suppliers</a>
              <a className="hv-ms" href="/solutions/funders">For funders</a>
              <a className="hv-ms" href="/carriers">For carriers</a>
            </li>
            <li><a className="hv-mt" href="/catalog">Catalogue</a></li>
            <li><a className="hv-mt" href="/hovin">HOVIN</a></li>
            <li>
              <div className="hv-mt">Company</div>
              <a className="hv-ms" href="/about">About</a>
              <a className="hv-ms" href="/contact">Contact</a>
              <a className="hv-ms" href="/investors">Investors</a>
              <a className="hv-ms" href="/support">Support</a>
            </li>
          </ul>
          <div className="hv-mrow">
            <a href="/login">Sign in</a>
            <a href="/register">Create account</a>
          </div>
          <div className="hv-mrow">
            <button type="button" className="hv-mlang" onClick={() => toggleLocale()}>{locale === "en" ? "\u0627\u0644\u0639\u0631\u0628\u064a\u0629" : "English"}</button>
          </div>
        </div>
      </div>
      <div className="hv-frame">
        <div className="hv-scroll">
          <div className="hv-scene">
            <div className="hv-slides" />
          </div>
          <div className="hv-type">
            <div className="hv-tint" />
            <div className="hv-pscrim" />
            <div className="hv-els" />
          </div>
        </div>
      </div>
      {belowStage}
    </div>
  );
}
