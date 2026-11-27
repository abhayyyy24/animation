import { useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import type { Layout } from './layout';
import type { SceneConfig } from './types';
import { scheduleBeats } from './shared/anim';

gsap.registerPlugin(MotionPathPlugin);

const HOP = 1.15; // seconds per department hop
const BEAT_GAP = 2.1; // seconds between beat starts

export function useFlowTimeline(
  ref: RefObject<SVGSVGElement | null>,
  L: Layout,
  config: SceneConfig,
  reducedMotion?: boolean,
) {
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const reduce =
      reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const anims: gsap.core.Animation[] = [];

    const ctx = gsap.context(() => {
      const q = <T extends Element = SVGElement>(s: string, root: ParentNode = svg) =>
        Array.from(root.querySelectorAll<T>(s));
      const one = <T extends Element = SVGElement>(s: string, root: ParentNode = svg) =>
        root.querySelector<T>(s)!;

      /* ---- ambient: packets drifting in ---- */
      q('[data-packet]').forEach((el, i) => {
        const p = L.packets[i];
        const path = one<SVGPathElement>(`[data-curve-path="${p.curve}"]`);
        const tl = gsap.timeline({ repeat: -1 });
        tl.to(el, { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true }, duration: p.dur, ease: 'none' }, 0)
          .fromTo(el, { opacity: 0 }, { opacity: 1, duration: p.dur * 0.1, ease: 'none' }, 0)
          .to(el, { opacity: 0, duration: p.dur * 0.08, ease: 'none' }, p.dur * 0.9);
        tl.progress(p.offset);
        anims.push(tl);
      });

      /* ---- ambient: core breathing ---- */
      anims.push(
        gsap.to(q('[data-core-dot]'), {
          opacity: 0.25,
          duration: 1.4,
          ease: 'sine.inOut',
          stagger: { each: 0.012, from: 'center', yoyo: true, repeat: -1 },
        }),
      );

      /* ---- ambient: outcome conveyor ---- */
      const railTiles = q('[data-rail-tile]');
      railTiles.forEach((el, i) => {
        const tw = gsap.fromTo(el, { x: L.gateCenter.x }, { x: L.gateCenter.x + L.railLen, duration: 14, ease: 'none', repeat: -1 });
        tw.progress(i / railTiles.length);
        anims.push(tw);
      });

      /* ---- story beats ---- */
      const sweepCols = q('[data-sweep-col]');
      const gateGlow = one('[data-gate-glow]');
      const master = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });

      const built: { tl: gsap.core.Timeline; exit: number }[] = [];
      L.beats.forEach((beat, bi) => {
        const root = one(`[data-beat="${bi}"]`);
        const tl = gsap.timeline();

        // core lights up as the data passes through
        tl.fromTo(sweepCols, { opacity: 0 }, { opacity: 1, duration: 0.22, stagger: 0.035, ease: 'power1.out' }, 0);
        tl.to(sweepCols, { opacity: 0, duration: 0.4, stagger: 0.035, ease: 'power1.in' }, 0.3);

        let t = 0.35;
        const drawArc = (j: number, at: number) => {
          const arc = one<SVGPathElement>(`[data-arc="${j}"]`, root);
          const spark = one(`[data-spark="${j}"]`, root);
          const len = arc.getTotalLength();
          tl.fromTo(
            arc,
            { opacity: 1, strokeDasharray: len, strokeDashoffset: len },
            { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut', immediateRender: false },
            at,
          );
          tl.set(spark, { opacity: 1 }, at);
          tl.to(
            spark,
            { motionPath: { path: arc, align: arc, alignOrigin: [0.5, 0.5] }, duration: 0.7, ease: 'power2.inOut' },
            at,
          );
          tl.to(spark, { opacity: 0, duration: 0.15 }, at + 0.7);
        };

        beat.tiles.forEach((tile, j) => {
          drawArc(j, t);
          const tileEl = one(`[data-tile="${j}"]`, root);
          tl.fromTo(tileEl, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2.2)' }, t + 0.6);
          tl.fromTo(one(`[data-tag="${j}"]`, root), { opacity: 0, x: -4 }, { opacity: 1, x: 0, duration: 0.3 }, t + 0.72);
          tl.fromTo(
            one(`[data-drop="${j}"]`, root),
            { opacity: 1, attr: { y2: tile.drop.y1 } },
            { attr: { y2: tile.drop.y2 }, duration: 0.35, ease: 'power1.in', immediateRender: false },
            t + 0.82,
          );
          tl.fromTo(
            q(`[data-zone-glow="${tile.zone}"]`),
            { opacity: 0 },
            { opacity: 0.9, duration: 0.35, stagger: { each: 0.025, from: 'random' } },
            t + 1.05,
          );
          tl.fromTo(
            q(`[data-zone-top="${tile.zone}"]`),
            { y: 0 },
            { y: -4, duration: 0.35, ease: 'back.out(2)', stagger: { each: 0.025, from: 'random' } },
            t + 1.05,
          );
          t += HOP;
        });

        // last hop → gate → outcome rail
        drawArc(beat.tiles.length, t);
        const exit = t + 0.7;
        tl.fromTo(gateGlow, { opacity: 0 }, { opacity: 0.55, duration: 0.15, yoyo: true, repeat: 1 }, exit - 0.05);
        tl.fromTo(one('[data-outcome]', root), { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: 0.3 }, exit);
        tl.to(one('[data-outcome]', root), { opacity: 0, duration: 0.3 }, exit + 1.5);
        const out = one(`[data-out-tile="${bi}"]`);
        tl.fromTo(out, { x: L.gateCenter.x }, { x: L.gateCenter.x + L.railLen * 0.8, duration: 3.4, ease: 'none' }, exit);
        tl.fromTo(out.firstElementChild, { opacity: 0 }, { opacity: 1, duration: 0.2 }, exit);

        // settle back
        const end = exit + 0.6;
        tl.to(q('[data-arc],[data-drop],[data-tile],[data-tag]', root), { opacity: 0, duration: 0.6 }, end);
        beat.tiles.forEach((tile) => {
          tl.to(q(`[data-zone-glow="${tile.zone}"]`), { opacity: 0, duration: 0.8 }, end);
          tl.to(q(`[data-zone-top="${tile.zone}"]`), { y: 0, duration: 0.6, ease: 'power2.inOut' }, end);
        });

        built.push({ tl, exit });
      });
      const starts = scheduleBeats(built.map((b) => b.exit), BEAT_GAP, 2);
      built.forEach((b, i) => master.add(b.tl, starts[i]));
      anims.push(master);

      if (reduce) {
        master.progress(0.12);
        anims.forEach((a) => a.pause());
      }
    }, svg);

    /* pause while off-screen */
    const io = new IntersectionObserver(([entry]) => {
      if (reduce) return;
      anims.forEach((a) => (entry.isIntersecting ? a.resume() : a.pause()));
    });
    io.observe(svg);

    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, [ref, L, config, reducedMotion]);
}
