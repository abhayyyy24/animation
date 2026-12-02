import { useId, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { buildSwitch, type SwitchRoom } from './layouts/switch';
import { all, ambientCore, glowZone, one, settleZone, sweep, useSceneAnimation } from './shared/anim';
import { Box, CoreBlock, MONO, PacketCard, Person, PersonGlyph, Tile } from './shared/svg';
import { AKEERA, INK } from './theme';
import type { SceneConfig } from './types';

type Props = { config: SceneConfig; className?: string; reducedMotion?: boolean; symbolSrc?: string };

const SANS = 'var(--flow-font-sans, "Roboto", system-ui, sans-serif)';

/** Timing, in seconds. */
const T = 3.4; // the switch
const B0 = T + 3.1; // first beat
const HOP = 0.95;
const TRAIL = [1, 0.55, 0.3, 0.15];

export function SwitchScene({ config, className, reducedMotion, symbolSrc = '/brand/akeera-symbol-colour.png' }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const L = useMemo(() => buildSwitch(config), [config]);
  const ref = useRef<SVGSVGElement>(null);
  const [a0, a1] = config.accent;
  const url = (s: string) => `url(#${uid}-${s})`;

  useSceneAnimation(
    ref,
    (svg) => {
      const q = <E extends Element = SVGElement>(s: string) => all<E>(svg, s);
      const scene = one(svg, '[data-scene]');
      const core = one(svg, '[data-core]');
      const base = { x: L.coreBase.x, y: L.coreBase.y };
      const ambient: gsap.core.Animation[] = [ambientCore(svg)];

      // today: paper passed back and forth between departments, forever
      q('[data-tpacket]').forEach((el, i) => {
        const p = L.tanglePackets[i];
        const path = one<SVGPathElement>(svg, `[data-tangle="${p.path}"]`);
        const tw = gsap.to(el, {
          motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true },
          duration: p.dur,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          repeatDelay: 0.3,
        });
        tw.progress(p.offset);
        ambient.push(tw);
      });
      ambient.push(gsap.to(q('[data-bus-flow]'), { strokeDashoffset: -18, duration: 1.1, ease: 'none', repeat: -1 }));

      const tl = gsap.timeline({ repeat: -1 });
      const tangles = q<SVGPathElement>('[data-tangle]');
      tangles.forEach((p) => gsap.set(p, { strokeDasharray: p.getTotalLength() }));

      /* ---------------- 0: today ---------------- */
      tl.set(q('[data-after]'), { opacity: 0 }, 0)
        .set(q('[data-before]'), { opacity: 1, y: 0 }, 0)
        .set(q('[data-after-head], [data-after-sub]'), { opacity: 0 }, 0)
        .set(q('[data-q]'), { opacity: 0, y: 6 }, 0)
        .set(q('[data-papers]'), { opacity: 1, y: 0 }, 0)
        .set(q('[data-screen]'), { scaleY: 0, transformOrigin: '50% 100%' }, 0)
        .set(q('[data-absorb]'), { opacity: 0 }, 0)
        .set(q('[data-tangle-layer]'), { opacity: 1 }, 0)
        .set(tangles, { strokeDashoffset: 0 }, 0)
        .set(core, { scaleY: 0, opacity: 0, svgOrigin: `${base.x} ${base.y}` }, 0)
        .set(q('[data-core-glow]'), { opacity: 0, scale: 0.4, svgOrigin: `${base.x} ${base.y}` }, 0)
        .set(q('[data-wire]'), { opacity: 0 }, 0)
        .set(q('[data-floor-tint]'), { opacity: 0 }, 0)
        .set(q('[data-orow]'), { opacity: 0 }, 0)
        .set(q('[data-chip]'), { opacity: 0 }, 0)
        .set(q('[data-phase-on]'), { opacity: 0 }, 0)
        .set(one(svg, '[data-phase-on="0"]'), { opacity: 1 }, 0)
        .fromTo(scene, { opacity: 0 }, { opacity: 1, duration: 0.5, immediateRender: false }, 0);

      // the queue builds up while the paper goes round
      tl.to(q('[data-q]'), { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2)', stagger: 0.28 }, 0.2);
      // desks shuffle their paper, impatiently
      tl.to(q('[data-papers]'), { y: -2, duration: 0.12, yoyo: true, repeat: 3, ease: 'sine.inOut', stagger: { each: 0.15, from: 'random' } }, 1.6);

      /* ---------------- T: switch on ---------------- */
      tl.to(q('[data-before]'), { opacity: 0, y: -8, duration: 0.4, ease: 'power2.in' }, T);
      tl.set(q('[data-after]'), { opacity: 1 }, T + 0.3);
      tl.fromTo(q('[data-after-head]'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.12, immediateRender: false }, T + 0.35);
      tl.set(q('[data-phase-on]'), { opacity: 0 }, T).set(one(svg, '[data-phase-on="1"]'), { opacity: 1 }, T);

      // Akeera OS rises out of the floor
      tl.to(q('[data-core-glow]'), { opacity: 0.9, scale: 1, duration: 0.5, ease: 'power2.out' }, T);
      tl.to(core, { opacity: 1, duration: 0.15 }, T + 0.1);
      tl.to(core, { scaleY: 1, duration: 0.9, ease: 'back.out(1.6)' }, T + 0.1);
      tl.to(q('[data-core-glow]'), { opacity: 0.35, duration: 1.2 }, T + 0.8);
      sweep(tl, svg, T + 0.85);

      // the tangle unravels
      tl.to(tangles, { strokeDashoffset: (i: number) => tangles[i].getTotalLength(), duration: 0.7, ease: 'power2.in', stagger: 0.04 }, T + 0.4);
      tl.to(q('[data-tangle-layer]'), { opacity: 0, duration: 0.5 }, T + 0.7);

      // each room changes as the wave reaches it
      L.rooms.forEach((r, ri) => {
        const at = T + 0.6 + r.reach * 1.5;
        tl.to(one(svg, `[data-papers="${r.zone}"]`), { opacity: 0, y: -16, duration: 0.45, ease: 'power2.in' }, at);
        q(`[data-absorb="${ri}"]`).forEach((card, k) => {
          const path = one<SVGPathElement>(svg, `[data-absorb-path="${ri}-${k}"]`);
          tl.set(card, { opacity: 1, scale: 1 }, at + k * 0.07);
          tl.to(card, { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 0.85, ease: 'power2.in' }, at + k * 0.07);
          tl.to(card, { scale: 0.3, opacity: 0, duration: 0.25, ease: 'power1.in' }, at + k * 0.07 + 0.65);
        });
        tl.to(one(svg, `[data-screen="${r.zone}"]`), { scaleY: 1, duration: 0.5, ease: 'back.out(2.4)' }, at + 0.3);
        glowZone(tl, svg, r.zone, at + 0.3);
        settleZone(tl, svg, r.zone, at + 1.1);
      });

      // the queue clears: two people left at the desk, the rest go home
      const people = q('[data-q]');
      tl.to(people.slice(2), { opacity: 0, x: -10, duration: 0.4, ease: 'power2.in', stagger: { each: 0.05, from: 'end' } }, T + 1.1);

      // one corridor, one line into every room
      q<SVGPathElement>('[data-bus]').forEach((p) => {
        const len = p.getTotalLength();
        tl.fromTo(p, { opacity: 1, strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.out', immediateRender: false }, T + 1.5);
      });
      tl.to(q('[data-wire="flow"]'), { opacity: 1, duration: 0.4 }, T + 2.2);
      q<SVGPathElement>('[data-branch]').forEach((p, i) => {
        const len = p.getTotalLength();
        tl.fromTo(p, { opacity: 1, strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.4, ease: 'power2.out', immediateRender: false }, T + 1.9 + i * 0.07);
      });
      tl.to(q('[data-floor-tint]'), { opacity: 1, duration: 1.2 }, T + 1.6);
      tl.fromTo(q('[data-after-sub]'), { opacity: 0 }, { opacity: 1, duration: 0.5, immediateRender: false }, T + 2.2);

      /* ---------------- B0: connected ---------------- */
      tl.set(q('[data-phase-on]'), { opacity: 0 }, B0).set(one(svg, '[data-phase-on="2"]'), { opacity: 1 }, B0);
      let start = B0;
      L.beats.forEach((beat, bi) => {
        const root = one(svg, `[data-beat="${bi}"]`);
        const sparks = all(root, '[data-spark]');
        const flyTo = (path: SVGPathElement, at: number, dur: number) =>
          sparks.forEach((s, k) => {
            const t0 = at + k * 0.045;
            tl.set(s, { opacity: TRAIL[k] }, t0);
            tl.to(s, { motionPath: { path, align: path, alignOrigin: [0.5, 0.5] }, duration: dur, ease: 'power2.inOut' }, t0);
          });
        beat.hops.forEach((_, j) => {
          const t = start + j * HOP;
          flyTo(one<SVGPathElement>(root, `[data-hop="${j}"]`), t, 0.8);
          if (j === 0) sweep(tl, svg, t - 0.1);
          glowZone(tl, svg, beat.chips[j].zone, t + 0.7);
          tl.fromTo(
            one(root, `[data-chip="${j}"]`),
            { opacity: 0, scale: 0.5, y: 8 },
            { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: 'back.out(2.4)', transformOrigin: '50% 100%', immediateRender: false },
            t + 0.72,
          );
        });
        const end = start + beat.hops.length * HOP;
        tl.set(sparks, { opacity: 0 }, end - 0.05);
        // the outcome leaves the room and lands in the list
        const tile = one(root, '[data-tile]');
        const fly = one<SVGPathElement>(root, '[data-fly]');
        tl.set(tile, { opacity: 1 }, end - 0.05);
        tl.to(tile, { motionPath: { path: fly, align: fly, alignOrigin: [0.5, 0.5] }, duration: 0.8, ease: 'power2.inOut' }, end - 0.05);
        tl.to(tile, { opacity: 0, scale: 0.4, duration: 0.2 }, end + 0.6);
        const row = one(svg, `[data-orow="${bi}"]`);
        tl.fromTo(row, { opacity: 0, x: 14 }, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out', immediateRender: false }, end + 0.62);
        // the tick pops by its radius, not a transform, so it can never drift off the text's line
        tl.fromTo(one(row, '[data-check] circle'), { attr: { r: 0 } }, { attr: { r: 7.5 }, duration: 0.45, ease: 'back.out(3)', immediateRender: false }, end + 0.62);
        tl.fromTo(one(row, '[data-check] path'), { opacity: 0 }, { opacity: 1, duration: 0.25, immediateRender: false }, end + 0.8);
        tl.to(all(root, '[data-chip]'), { opacity: 0, y: -6, duration: 0.4 }, end + 0.5);
        beat.chips.forEach((c) => settleZone(tl, svg, c.zone, end + 0.3));
        start = end + 0.6;
      });

      // hold on the finished picture, then go back to today
      const done = start + 2.4;
      tl.to(scene, { opacity: 0, duration: 0.6, ease: 'power1.in' }, done);
      tl.set({}, {}, done + 0.6);

      // progress rail across the three acts
      const prog = one(svg, '[data-prog]');
      // its width grows, not a transform, so it always starts where the rail starts
      const seg = RAIL.w / 3;
      tl.fromTo(prog, { attr: { width: 0 } }, { attr: { width: seg }, duration: T, ease: 'none', immediateRender: false }, 0);
      tl.to(prog, { attr: { width: seg * 2 }, duration: B0 - T, ease: 'none' }, T);
      tl.to(prog, { attr: { width: RAIL.w }, duration: done - B0, ease: 'none' }, B0);

      return { ambient, master: tl };
    },
    [L, config],
    reducedMotion,
    0.82,
  );

  const roomLabel = (r: SwitchRoom) => (
    <text
      key={`l-${r.zone}`}
      x={r.room.labelAt.x}
      y={r.room.labelAt.y + 3}
      textAnchor="end"
      fontFamily={MONO}
      fontSize={9}
      fontWeight={500}
      letterSpacing={1.2}
      fill={INK.label}
    >
      {r.label.toUpperCase()}
    </text>
  );
  const room = (r: SwitchRoom) => (
    <g key={r.zone}>
      <path d={r.room.floor.top} fill={INK.face} stroke={INK.stroke} strokeWidth={0.6} />
      <path d={r.room.floor.front} fill={INK.faceFront} stroke={INK.stroke} strokeWidth={0.6} />
      <path d={r.room.floor.right} fill={INK.faceSide} stroke={INK.stroke} strokeWidth={0.6} />
      <path d={r.room.floor.top} fill={url('floor')} fillOpacity={0.22} data-zone-glow={r.zone} style={{ opacity: 0 }} />
      {r.room.walls.map((w, i) => (
        <Box key={i} faces={w} />
      ))}
      <Person p={r.room.staff} />
      <g data-zone-top={r.zone}>
        <Box faces={r.room.desk} />
        <path d={r.room.desk.top} fill={url('floor')} data-zone-glow={r.zone} style={{ opacity: 0 }} />
        <g data-screen={r.zone}>
          <path d={r.room.screen!.front} fill="#3A404C" />
          <path d={r.room.screen!.right} fill={INK.stroke} />
          <path d={r.room.screen!.top} fill={INK.stroke} />
          <path d={r.room.screen!.front} fill={url('floor')} data-zone-glow={r.zone} style={{ opacity: 0 }} />
        </g>
        <g data-papers={r.zone}>
          {r.papers.map((p, i) => (
            <Box key={i} faces={p} />
          ))}
        </g>
      </g>
      {r.room.chairs.map((c, i) => (
        <Box key={i} faces={c} />
      ))}
    </g>
  );
  const back = L.rooms.filter((r) => r.row === 'back');
  const front = L.rooms.filter((r) => r.row === 'front');
  const chipW = (s: string) => s.length * 6.1 + 22;

  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`${L.view.x0} ${L.view.y0} ${L.view.w} ${L.view.h}`}
      role="img"
      aria-label={`Today: paper on every desk, work passed by hand and a queue in the corridor. Then Akeera OS switches on: ${config.description}`}
      style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={`${uid}-accent`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={a0} />
          <stop offset="1" stopColor={a1} />
        </linearGradient>
        <linearGradient id={`${uid}-brand`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={AKEERA[0]} />
          <stop offset="1" stopColor={AKEERA[1]} />
        </linearGradient>
        <linearGradient id={`${uid}-floor`} gradientUnits="userSpaceOnUse" x1={L.floorRange.x1} y1="0" x2={L.floorRange.x2} y2="0">
          <stop offset="0" stopColor={a0} />
          <stop offset="1" stopColor={a1} />
        </linearGradient>
        <linearGradient id={`${uid}-rail`} gradientUnits="userSpaceOnUse" x1={RAIL.x} y1="0" x2={RAIL.x + RAIL.w} y2="0">
          <stop offset="0" stopColor={AKEERA[0]} />
          <stop offset="1" stopColor={AKEERA[1]} />
        </linearGradient>
        <filter id={`${uid}-blur`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={`${uid}-soft`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>

      {/* ---------- left: the story in words ---------- */}
      <g data-before>
        <text x={40} y={214} fontFamily={MONO} fontSize={11} letterSpacing={1.5} fill={INK.label}>
          TODAY
        </text>
        <text fontFamily={SANS} fontSize={25} fontWeight={500} fill={INK.text}>
          <tspan x={40} y={250}>Paper on every desk.</tspan>
          <tspan x={40} y={281}>Work passed by hand.</tspan>
        </text>
        <text x={40} y={308} fontFamily={MONO} fontSize={11} fill={INK.label}>
          {config.labels.input}
        </text>
      </g>
      <g data-after style={{ opacity: 0 }}>
        <g data-after-head>
          <image href={symbolSrc} x={40} y={203} width={13} height={13} />
          <text x={59} y={214} fontFamily={MONO} fontSize={11} letterSpacing={1.5} fill={url('brand')}>
            WITH AKEERA OS
          </text>
        </g>
        <text data-after-head x={40} y={250} fontFamily={SANS} fontSize={25} fontWeight={500} fill={INK.text}>
          Focus on care.
        </text>
        <text data-after-head x={40} y={281} fontFamily={SANS} fontSize={25} fontWeight={500} fill={INK.text}>
          We’ll handle the chaos.
        </text>
        <text data-after-sub x={40} y={308} fontFamily={MONO} fontSize={11} fill={INK.label}>
          {config.labels.floor}, connected
        </text>
        <text data-after-sub x={L.out.x - 8} y={L.out.y - 26} fontFamily={MONO} fontSize={11} letterSpacing={1.5} fill={INK.label}>
          OUTCOMES
        </text>
      </g>

      {/* progress rail */}
      <g fontFamily={MONO} fontSize={10}>
        <rect x={RAIL.x} y={RAIL.y} width={RAIL.w} height={2} rx={1} fill="#E6E8EC" />
        <rect data-prog x={RAIL.x} y={RAIL.y} width={0} height={2} rx={1} fill={url('rail')} />
        {PHASES.map((p, i) => (
          <g key={p}>
            <text x={RAIL.x + (RAIL.w / 3) * i} y={RAIL.y + 18} fill={INK.strokeSoft}>
              {p}
            </text>
            <text data-phase-on={i} x={RAIL.x + (RAIL.w / 3) * i} y={RAIL.y + 18} fill={i === 0 ? INK.text : url('brand')} style={{ opacity: 0 }}>
              {p}
            </text>
          </g>
        ))}
      </g>

      <g data-scene>
        {/* ---------- the hospital ---------- */}
        <path d={L.floor.top} fill={INK.face} stroke={INK.stroke} strokeWidth={0.8} />
        <path d={L.floor.front} fill={INK.faceFront} stroke={INK.stroke} strokeWidth={0.8} />
        <path d={L.floor.right} fill={INK.faceSide} stroke={INK.stroke} strokeWidth={0.8} />
        <path d={L.floor.top} fill={url('floor')} fillOpacity={0.07} data-floor-tint style={{ opacity: 0 }} />
        <path d={L.baseGlow} fill={url('brand')} filter={url('blur')} data-core-glow style={{ opacity: 0 }} />

        {back.map(room)}

        {/* corridor: one line from Akeera OS, a branch into every room */}
        <g fill="none" strokeLinecap="round">
          {[L.busL, L.busR].map((d, i) => (
            <path key={i} d={d} stroke={INK.strokeSoft} strokeWidth={3} data-bus style={{ opacity: 0 }} />
          ))}
          {[L.busL, L.busR].map((d, i) => (
            <path key={i} d={d} stroke={url('floor')} strokeWidth={1.2} strokeDasharray="2 7" data-bus-flow data-wire="flow" style={{ opacity: 0 }} />
          ))}
          {L.branches.map((b) => (
            <path key={b.zone} d={b.d} stroke={INK.strokeSoft} strokeWidth={2} data-branch style={{ opacity: 0 }} />
          ))}
        </g>

        {/* the queue */}
        {L.queue.map((p, i) => (
          <g key={i} transform={`translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`}>
            <g data-q style={{ opacity: 0 }}>
              <PersonGlyph />
            </g>
          </g>
        ))}

        <g data-core style={{ opacity: 0 }}>
          <CoreBlock core={L.core} />
        </g>

        {front.map(room)}
        {L.rooms.map(roomLabel)}
        {/* today's tangle */}
        <g data-tangle-layer>
          <g fill="none" stroke={INK.curve} strokeWidth={1}>
            {L.tangles.map((d, i) => (
              <path key={i} d={d} data-tangle={i} />
            ))}
          </g>
          {L.tanglePackets.map((_, i) => (
            <g key={i} data-tpacket={i}>
              <PacketCard kind={i % 4 === 0 ? 'person' : 'doc'} />
            </g>
          ))}
        </g>

        {/* paper pulled into the core */}
        {L.absorb.map((paths, ri) =>
          paths.map((d, k) => (
            <g key={`${ri}-${k}`}>
              <path d={d} data-absorb-path={`${ri}-${k}`} fill="none" stroke="none" />
              <g data-absorb={ri} style={{ opacity: 0 }}>
                <PacketCard kind="doc" />
              </g>
            </g>
          )),
        )}

        {/* ---------- beats ---------- */}
        {L.beats.map((b, bi) => (
          <g key={bi} data-beat={bi}>
            {b.hops.map((d, j) => (
              <path key={j} d={d} data-hop={j} fill="none" stroke="none" />
            ))}
            <path d={b.fly} data-fly fill="none" stroke="none" />
            {b.chips.map((c, j) => (
              <g key={j} transform={`translate(${c.at.x.toFixed(1)},${c.at.y.toFixed(1)})`}>
                <g data-chip={j} style={{ opacity: 0 }}>
                  <rect x={-chipW(c.text) / 2} y={-18} width={chipW(c.text)} height={18} rx={9} fill="#fff" stroke={url('accent')} strokeWidth={1.2} />
                  <circle cx={-chipW(c.text) / 2 + 10} cy={-9} r={2.6} fill={a1} />
                  <text x={-chipW(c.text) / 2 + 17} y={-5.5} fontFamily={MONO} fontSize={10} fill={INK.text}>
                    {c.text}
                  </text>
                  <path d="M-3,0L0,4L3,0" fill="#fff" stroke={a1} strokeWidth={1} />
                </g>
              </g>
            ))}
            <g data-tile style={{ opacity: 0 }}>
              <Tile faces={L.tileShape} a1={a1} fill={url('accent')} />
            </g>
            {TRAIL.map((_, k) => (
              <g key={k} data-spark style={{ opacity: 0 }}>
                {k === 0 && <circle r={10} fill={a1} opacity={0.45} filter={url('soft')} />}
                <circle r={k === 0 ? 3.4 : 2.6 - k * 0.5} fill={k === 0 ? '#fff' : a1} stroke={a1} strokeWidth={k === 0 ? 1.8 : 0} />
              </g>
            ))}
          </g>
        ))}

        {/* ---------- outcomes ---------- */}
        {L.beats.map((b, bi) => (
          <g key={bi} data-orow={bi} style={{ opacity: 0 }}>
            <g data-check>
              <circle cx={b.slot.x} cy={b.slot.y - 4} r={7.5} fill={url('accent')} />
              <path d={`M${b.slot.x - 3.4},${b.slot.y - 4}l2.4,2.5l4.6,-5`} fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <text x={b.slot.x + 14} y={b.slot.y - 4} dominantBaseline="central" fontFamily={MONO} fontSize={12} fontWeight={500} fill={INK.text}>
              {b.outcome}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

const RAIL = { x: 40, y: 338, w: 246 };
const PHASES = ['today', 'switch on', 'connected'];
