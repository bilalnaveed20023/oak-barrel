"use client";

import { gsap, ScrollTrigger } from "./motion";

/**
 * The master motion timeline for the barrel.
 *
 * A paused GSAP timeline whose time axis is *scroll pixels*. Keyframes are
 * anchored to real DOM / ScrollTrigger positions and rebuilt on every
 * ScrollTrigger refresh, so resizes, pin spacers and font swaps can never
 * desync the object from the page. Each frame the Stage calls `sample()`
 * with the (Lenis-smoothed) scroll position and damps toward the result.
 *
 * x / y are fractions of the half-viewport (so poses survive any aspect),
 * s multiplies the fitted base scale, mood indexes the lighting palette,
 * f is idle float amount, sh is contact-shadow opacity.
 */
export type Pose = {
  x: number;
  y: number;
  z: number;
  s: number;
  rx: number;
  ry: number;
  rz: number;
  mood: number;
  f: number;
  sh: number;
};

const P = (p: Partial<Pose>): Pose => ({
  x: 0,
  y: 0,
  z: 0,
  s: 1,
  rx: 0,
  ry: 0,
  rz: 0,
  mood: 0,
  f: 0,
  sh: 0,
  ...p,
});

/** Moods: 0 warm hero · 1 ember · 2 emerald · 3 ivory daylight · 4 gold beauty */
function poses(mobile: boolean) {
  const m = mobile;
  return {
    hero: P({ x: m ? 0.08 : 0.3, y: m ? -0.36 : -0.04, s: m ? 0.8 : 1, rx: 0.16, ry: -0.55, rz: 0.04, mood: 0, f: 1, sh: 0.75 }),
    heroOut: P({ x: m ? 0.22 : 0.32, y: m ? -0.1 : 0.02, s: m ? 0.78 : 0.86, rx: -0.2, ry: 0.9, rz: -0.28, mood: 0.7, f: 0.3 }),
    manifestoIn: P({ x: m ? 0.3 : 0.34, y: m ? 0.2 : 0.1, s: m ? 0.62 : 0.78, rx: -0.35, ry: 1.9, rz: -0.42, mood: 1, f: 0.2 }),
    manifestoOut: P({ x: m ? 0.28 : 0.32, y: m ? -0.3 : -0.2, s: m ? 0.6 : 0.8, rx: 0.3, ry: 3.3, rz: 0.52, mood: 1.6 }),
    // parked in the empty space beside the numbers (y comes from the page, see buildChoreo)
    stats: P({ x: m ? 0.56 : 0.58, s: m ? 0.6 : 0.8, rx: m ? 0.14 : 0.08, ry: 0.4, rz: m ? 0.2 : Math.PI / 2, mood: 3, sh: 0.5 }),
    closing: P({ x: 0, y: m ? 0.02 : -0.1, s: m ? 0.76 : 0.98, rx: 0.2, ry: -0.62, rz: 0.03, mood: 4, f: 1, sh: 0.85 }),
  };
}

export const rig: Pose = P({});

let tl: gsap.core.Timeline | null = null;
let hiddenRanges: [number, number][] = [];
let floatRanges: [number, number][] = [];
let rideRange: [number, number] = [0, 0];

const docTop = (sel: string) => {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) return null;
  return el.getBoundingClientRect().top + window.scrollY;
};

export function buildChoreo() {
  const vh = window.innerHeight;
  // phones and portrait-ish windows (tablets, half-width browser) get the stacked composition
  const mobile = window.innerWidth < 768 || window.innerWidth / vh < 1.2;
  const p = poses(mobile);
  const feat = ScrollTrigger.getById("features");
  const gal = ScrollTrigger.getById("gallery");
  const manifesto = docTop("#manifesto");
  const manifestoEnd = (() => {
    const el = document.querySelector<HTMLElement>("#manifesto");
    return el ? el.getBoundingClientRect().bottom + window.scrollY : null;
  })();
  const stats = docTop("#stats");
  const closing = docTop("#closing");
  const max = ScrollTrigger.maxScroll(window);

  if (!feat || !gal || manifesto == null || manifestoEnd == null || stats == null || closing == null) {
    return false;
  }

  // [scrollPx, pose]
  const keys: [number, Pose][] = [];
  keys.push([0, p.hero]);
  keys.push([Math.min(vh * 0.55, manifesto * 0.6), p.heroOut]);
  keys.push([manifesto, p.manifestoIn]);
  keys.push([Math.max(manifesto + 1, manifestoEnd - vh), p.manifestoOut]);

  // Section 2 has no barrel: it scrolls off the top with section 1, at page speed...
  const leave = Math.max(vh, feat.start - keys[keys.length - 1][0]);
  keys.push([feat.start, { ...p.manifestoOut, y: p.manifestoOut.y + (2 * leave) / vh, ry: p.manifestoOut.ry + 0.4, mood: 2 }]);
  // ...and returns for the numbers, scrolling with the page in the gap beside
  // them (right of the heading; on phones right of the third number) so it never
  // slides over the words.
  const third = docTop("#stats .stat--2") ?? stats;
  const second = docTop("#stats .stat--1") ?? closing;
  const dock = mobile ? third + 118 : (stats + second) / 2 + vh * 0.02;
  const ride = (at: number): Pose => ({ ...p.stats, y: 1 - (2 * (dock - at)) / vh });
  const dockIn = dock - vh * 1.35;
  const dockOut = dock + vh * (mobile ? 0.17 : 0.35);
  keys.push([dockIn, { ...ride(dockIn), ry: -0.3 }]);
  keys.push([dockOut, { ...ride(dockOut), ry: 1.1 }]);
  // last shot: a cut while it is off screen, then up from below with the closing section
  const rest = Math.min(closing + vh * 0.1, max);
  const rise = Math.max(dockOut + 1, rest - vh * 0.75);
  keys.push([rise, { ...p.closing, y: -1.6, ry: p.closing.ry - 0.5 }]);
  keys.push([rest, p.closing]);
  keys.push([max + 1, p.closing]);

  // strictly increasing
  for (let i = 1; i < keys.length; i++) {
    if (keys[i][0] <= keys[i - 1][0]) keys[i][0] = keys[i - 1][0] + 1;
  }

  tl?.kill();
  tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  tl.set(rig, { ...keys[0][1] }, 0);
  for (let i = 1; i < keys.length; i++) {
    const [t0, from] = keys[i - 1];
    const [t1, to] = keys[i];
    tl.fromTo(rig, { ...from }, { ...to, duration: t1 - t0, immediateRender: false }, t0);
  }
  // a fresh timeline already sits at time 0, so tl.time(0) would render nothing:
  // park the playhead at the end so the first sample() always renders.
  tl.time(tl.duration(), true);

  // No barrel from section 2 until the menu card (opaque) starts to leave, so
  // the render loop sleeps. The small lead lets the damped exit finish off screen.
  const menu = document.querySelector<HTMLElement>("#drink-menu");
  const back = Math.min(dockIn, menu ? menu.getBoundingClientRect().bottom + window.scrollY - vh - 2 : gal.end - 2);
  hiddenRanges = [[feat.start + vh * 0.25, back], [dockOut, rise]];
  rideRange = [dockIn, dockOut];
  floatRanges = [
    [-Infinity, vh * 0.9],
    [closing - vh * 0.4, Infinity],
  ];
  return true;
}

export function sample(scrollY: number) {
  if (!tl) return rig;
  tl.time(Math.max(0, Math.min(scrollY, tl.duration())), false);
  return rig;
}

export function isHidden(scrollY: number) {
  return hiddenRanges.some(([a, b]) => scrollY > a && scrollY < b);
}

/** Beside the numbers the barrel scrolls with the page, so it must not trail behind. */
export function isRiding(scrollY: number) {
  return scrollY > rideRange[0] && scrollY < rideRange[1];
}

export function wantsFloat(scrollY: number) {
  return floatRanges.some(([a, b]) => scrollY > a && scrollY < b);
}

export function choreoReady() {
  return tl !== null;
}
