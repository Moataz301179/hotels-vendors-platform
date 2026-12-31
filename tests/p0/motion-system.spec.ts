import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("shared web/mobile motion layer", () => {
  const css = read("app/globals.css");
  const director = read("components/motion/motion-director.tsx");
  const appLayout = read("app/(app)/layout.tsx");
  const marketingLayout = read("app/(marketing)/layout.tsx");
  const loading = read("app/(app)/loading.tsx");
  const mobileMotion = read("mobile/src/motion/MotionEnter.tsx");
  const mobileTabs = read("mobile/app/(phone)/_layout.tsx");
  const mobileSurfaces = read("mobile/src/screens/surfaces.tsx");

  it("defines route, section and status transitions within the calm duration budget and honours reduced motion", () => {
    expect(css).toContain(".hv-route-enter");
    expect(css).toContain("animation: hv-route-in 460ms");
    expect(css).toContain('.hv-motion-ready [data-hv-reveal="true"]');
    expect(css).toContain('.hv-motion-ready [data-hv-reveal="visible"]');
    expect(css).toContain("@keyframes hv-item-in");
    expect(css).toContain("@media (prefers-reduced-motion: no-preference)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("transition: none !important");
    expect(css).toContain(".hv-scroll-progress");
    // pointer aura removed (owner rejection 2026-12-31): no cursor-following light layer
    expect(css).not.toContain(".hv-cursor-aura");
    expect(css).toContain("@keyframes hv-ripple");
    expect(css).toContain("--hv-pull-x");
    expect(css).toContain("[data-hv-media]");
    expect(css).toContain("[data-hv-tilt]");
    expect(css).toContain("@media (hover: hover) and (pointer: fine)");
    // Calm ease-out only: no bounce/spring/overshoot curves in the motion layer.
    const motionLayer = css.replace(/\/\*[\s\S]*?\*\//g, "").slice(css.replace(/\/\*[\s\S]*?\*\//g, "").indexOf(".hv-route-enter"));
    expect(motionLayer).not.toMatch(/spring|bounce|cubic-bezier\([^)]*-0\.|steps\(/i);
  });

  it("mounts one route/section director on the workspace and public shells without wrapping layout", () => {
    expect(appLayout).toContain("<MotionDirector />");
    expect(appLayout).toContain('data-route-root');
    expect(marketingLayout).toContain("<MotionDirector />");
    expect(marketingLayout).toContain("data-route-root");
    expect(director).toContain("usePathname");
    expect(director).toContain("MutationObserver");
    expect(director).toContain("IntersectionObserver");
    expect(director).toContain("prefers-reduced-motion: reduce");
    expect(director).toContain("hv-scroll-progress");
    expect(director).toContain("data-hv-magnetic");
    expect(director).toContain("data-hv-media-parallax");
    expect(director).toContain("data-hv-tilt");
    expect(director).toContain("hv-ripple");
    expect(director).not.toContain("hv-cursor-aura");
    expect(loading).toContain('aria-busy="true"');
    expect(loading).toContain("hv-skeleton");
  });

  it("keeps mobile page, tab and work transitions on the same motion contract", () => {
    expect(mobileMotion).toContain("export function MotionEnter");
    expect(mobileMotion).toContain("useReduceMotion");
    expect(mobileMotion).toContain("style?: StyleProp<ViewStyle>");
    expect(mobileTabs).toContain('animation: reduceMotion ? "none" : "fade"');
    expect(mobileTabs).toContain("transitionSpec");
    expect(mobileSurfaces).toContain("<MotionEnter style={{ flex: 1 }}>");
    expect(mobileSurfaces).toContain("MotionEnter key={task.id} index={index}");
    expect(mobileSurfaces).toContain("MotionEnter key={`status-${detail.status}`}");
  });
});
