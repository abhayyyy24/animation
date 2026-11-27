import { useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(MotionPathPlugin);

export const all = <T extends Element = SVGElement>(root: ParentNode, s: string) =>
  Array.from(root.querySelectorAll<T>(s));
export const one = <T extends Element = SVGElement>(root: ParentNode, s: string) =>
  root.querySelector<T>(s)!;

type TL = gsap.core.Timeline;

/** Grey input packets drifting along [data-packet-path=i] forever. */
export function ambientPackets(svg: SVGSVGElement, packets: { path: number; dur: number; offset: number }[]) {
  return all(svg, '[data-packet]').map((el, i) => {
    const p = packets[i];
    const path = one<SVGPathElement>(svg, `[data-packet-path="${p.path}"]`);
    const tl = gsap.timeline({ repeat: -1 });
    tl.to(el, { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true }, duration: p.dur, ease: 'none' }, 0)
      .fromTo(el, { opacity: 0 }, { opacity: 1, duration: p.dur * 0.1, ease: 'none' }, 0)
      .to(el, { opacity: 0, duration: p.dur * 0.08, ease: 'none' }, p.dur * 0.9);
    tl.progress(p.offset);
    return tl;
  });
}

/** The lit "plus" on the Akeera OS core breathes. */
export function ambientCore(svg: SVGSVGElement) {
  return gsap.to(all(svg, '[data-core-dot]'), {
    opacity: 0.25,
    duration: 1.4,
    ease: 'sine.inOut',
    stagger: { each: 0.012, from: 'center', yoyo: true, repeat: -1 },
  });
}

/** Light wave across the core's dot matrix. */
export function sweep(tl: TL, svg: SVGSVGElement, at: number) {
  const cols = all(svg, '[data-sweep-col]');
  tl.fromTo(cols, { opacity: 0 }, { opacity: 1, duration: 0.22, stagger: 0.035, ease: 'power1.out', immediateRender: false }, at);
  tl.to(cols, { opacity: 0, duration: 0.4, stagger: 0.035, ease: 'power1.in' }, at + 0.3);
}

/** Draw a stroke on (dash trick). */
export function drawStroke(tl: TL, el: SVGGeometryElement, at: number, dur = 0.6) {
  const len = el.getTotalLength();
  tl.fromTo(
    el,
    { opacity: 1, strokeDasharray: len, strokeDashoffset: len },
    { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut', immediateRender: false },
    at,
  );
}

/** Move the spark along a path. */
export function travel(tl: TL, spark: Element, path: SVGPathElement, at: number, dur = 0.6) {
  tl.set(spark, { opacity: 1 }, at);
  tl.to(spark, { motionPath: { path, align: path, alignOrigin: [0.5, 0.5] }, duration: dur, ease: 'power2.inOut' }, at);
}

/**
 * Place beats so they overlap for flow, but each outcome gets the label slot to itself.
 * `exits[i]` is when beat i's outcome appears, relative to its own start.
 */
export function scheduleBeats(exits: number[], minGap: number, outcomeHold = 2) {
  const starts: number[] = [];
  exits.forEach((exit, i) => {
    if (i === 0) return starts.push(0);
    const prev = starts[i - 1];
    starts.push(Math.max(prev + minGap, prev + exits[i - 1] + outcomeHold - exit));
  });
  return starts;
}

export function glowZone(tl: TL, svg: SVGSVGElement, zone: string, at: number) {
  tl.fromTo(all(svg, `[data-zone-glow="${zone}"]`), { opacity: 0 }, { opacity: 0.9, duration: 0.35, stagger: { each: 0.025, from: 'random' }, immediateRender: false }, at);
  tl.fromTo(all(svg, `[data-zone-top="${zone}"]`), { y: 0 }, { y: -4, duration: 0.35, ease: 'back.out(2)', stagger: { each: 0.025, from: 'random' }, immediateRender: false }, at);
}

export function settleZone(tl: TL, svg: SVGSVGElement, zone: string, at: number) {
  tl.to(all(svg, `[data-zone-glow="${zone}"]`), { opacity: 0, duration: 0.8 }, at);
  tl.to(all(svg, `[data-zone-top="${zone}"]`), { y: 0, duration: 0.6, ease: 'power2.inOut' }, at);
}

export function fadeIn(tl: TL, el: Element | Element[], at: number, from: gsap.TweenVars = { y: 4 }) {
  tl.fromTo(el, { opacity: 0, ...from }, { opacity: 1, x: 0, y: 0, duration: 0.3, immediateRender: false }, at);
}

/**
 * Builds the scene's animations inside a gsap context, pauses them off-screen,
 * and freezes a representative frame for reduced motion.
 */
export function useSceneAnimation(
  ref: RefObject<SVGSVGElement | null>,
  build: (svg: SVGSVGElement) => { ambient: gsap.core.Animation[]; master: TL },
  deps: unknown[],
  reducedMotion?: boolean,
  freezeAt = 0.12,
) {
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const reduce = reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let anims: gsap.core.Animation[] = [];
    const ctx = gsap.context(() => {
      const { ambient, master } = build(svg);
      anims = [...ambient, master];
      if (reduce) {
        master.progress(freezeAt);
        anims.forEach((a) => a.pause());
      }
    }, svg);
    const io = new IntersectionObserver(([entry]) => {
      if (reduce) return;
      anims.forEach((a) => (entry.isIntersecting ? a.resume() : a.pause()));
    });
    io.observe(svg);
    return () => {
      io.disconnect();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reducedMotion]);
}
