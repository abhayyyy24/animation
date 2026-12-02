import { useId, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { buildDesk } from './layouts/desk';
import { all, one, useSceneAnimation } from './shared/anim';
import { Box, MONO, PacketCard } from './shared/svg';
import { AKEERA, INK } from './theme';
import type { SceneConfig } from './types';

type Props = { config: SceneConfig; className?: string; reducedMotion?: boolean; symbolSrc?: string; logoSrc?: string };

const SANS = 'var(--flow-font-sans, "Roboto", system-ui, sans-serif)';
const RAIL = { x: 40, y: 338, w: 246 };
const PHASES = ['today', 'akeera os', 'clear desk'];

/** Timing, in seconds. */
const T = 3.4; // Akeera OS drops in
const B0 = T + 3.2; // the clear desk
const CHIP = 0.32; // between feature pills

export function DeskScene({
  config,
  className,
  reducedMotion,
  symbolSrc = '/brand/akeera-symbol-colour.png',
  logoSrc = '/brand/akeera-logo-color.png',
}: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const L = useMemo(() => buildDesk(config), [config]);
  const ref = useRef<SVGSVGElement>(null);
  const [a0, a1] = config.accent;
  const url = (s: string) => `url(#${uid}-${s})`;

  useSceneAnimation(
    ref,
    (svg) => {
      const q = <E extends Element = SVGElement>(s: string) => all<E>(svg, s);
      const scene = one(svg, '[data-scene]');
      const ambient: gsap.core.Animation[] = [];

      // sheets in the air, round and round
      q('[data-air]').forEach((el, i) => {
        const path = one<SVGPathElement>(svg, `[data-loop="${i}"]`);
        const tw = gsap.to(el, { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 2.4 + i * 0.5, ease: 'none', repeat: -1 });
        tw.progress(i * 0.27);
        ambient.push(tw);
      });

      const tl = gsap.timeline({ repeat: -1 });
      const sheets = q('[data-piece="sheet"]');
      const things = q('[data-piece="thing"]');

      /* ---------------- 0: today ---------------- */
      tl.set(q('[data-before]'), { opacity: 1, y: 0 }, 0)
        .set(q('[data-after]'), { opacity: 0 }, 0)
        .set(q('[data-after-head], [data-after-sub]'), { opacity: 0 }, 0)
        .set([...sheets, ...things, one(svg, '[data-phone]')], { x: 0, y: 0, opacity: 1 }, 0)
        .set(q('[data-air-layer]'), { opacity: 1 }, 0)
        .set(q('[data-keyboard]'), { opacity: 0, y: -10 }, 0)
        .set(q('[data-drop]'), { opacity: 0, y: -340 }, 0)
        .set(q('[data-logo]'), { opacity: 0 }, 0)
        .set(q('[data-burst]'), { opacity: 0 }, 0)
        .set(q('[data-tint]'), { opacity: 0 }, 0)
        .set(q('[data-chip], [data-wire]'), { opacity: 0 }, 0)
        .set(q('[data-phase-on]'), { opacity: 0 }, 0)
        .set(one(svg, '[data-phase-on="0"]'), { opacity: 1 }, 0)
        .fromTo(scene, { opacity: 0 }, { opacity: 1, duration: 0.5, immediateRender: false }, 0);

      // the paper keeps arriving: sheets drop onto the piles
      tl.fromTo(sheets, { opacity: 0, y: -26 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.in', stagger: { each: 0.045, from: 'random' }, immediateRender: false }, 0.1);
      // the phone rings, three times
      [0.8, 1.9, 2.9].forEach((at) => {
        tl.fromTo(one(svg, '[data-handset]'), { y: 0 }, { y: -3, duration: 0.05, yoyo: true, repeat: 7, ease: 'none', immediateRender: false }, at);
        tl.fromTo(q('[data-ring]'), { opacity: 0 }, { opacity: 1, duration: 0.1, yoyo: true, repeat: 3, stagger: 0.08, immediateRender: false }, at);
      });

      /* ---------------- T: Akeera OS drops in ---------------- */
      tl.to(q('[data-before]'), { opacity: 0, y: -8, duration: 0.4, ease: 'power2.in' }, T);
      tl.set(q('[data-after]'), { opacity: 1 }, T + 0.3);
      tl.fromTo(q('[data-after-head]'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.12, immediateRender: false }, T + 0.35);
      tl.set(q('[data-phase-on]'), { opacity: 0 }, T).set(one(svg, '[data-phase-on="1"]'), { opacity: 1 }, T);

      const drop = one(svg, '[data-drop]');
      tl.set(drop, { opacity: 1 }, T);
      // the screen falls onto the desk, Akeera already on it
      tl.to(drop, { y: 0, duration: 0.55, ease: 'power3.in' }, T);
      tl.to(q('[data-air-layer]'), { opacity: 0, duration: 0.4 }, T + 0.2);
      // landing: light spreads over the desk
      const landed = T + 0.55;
      tl.fromTo(q('[data-burst]'), { opacity: 0 }, { opacity: 1, duration: 0.15, immediateRender: false }, landed);
      tl.to(q('[data-burst]'), { opacity: 0.25, duration: 1.4, ease: 'power2.out' }, landed + 0.15);
      tl.to(q('[data-tint]'), { opacity: 1, duration: 0.8 }, landed);
      tl.to(drop, { y: -6, duration: 0.14, ease: 'power2.out', yoyo: true, repeat: 1 }, landed);
      // the screen has landed: Akeera comes up on it
      tl.to(q('[data-logo]'), { opacity: 1, duration: 0.6, ease: 'power2.out', stagger: 0.15 }, landed + 0.3);

      // the paper folds into one place: the screen
      sheets.forEach((el) => {
        const [x, y] = (el.getAttribute('data-at') ?? '0,0').split(',').map(Number);
        const d = { x: L.target.x - x, y: L.target.y - y };
        tl.to(el, { x: d.x, y: d.y, duration: 0.55, ease: 'power2.in' }, landed + 0.2 + Math.random() * 0.55);
      });
      sheets.forEach((el) => tl.to(el, { opacity: 0, duration: 0.2 }, landed + 0.65 + Math.random() * 0.55));
      // the rest of the clutter goes the same way
      const rest = [...things, one(svg, '[data-phone]')];
      rest.forEach((el, i) => {
        const [x, y] = (el.getAttribute('data-at') ?? '0,0').split(',').map(Number);
        const at = landed + 1.5 + i * 0.16;
        tl.to(el, { x: L.target.x - x, y: L.target.y - y, duration: 0.5, ease: 'power2.in' }, at);
        tl.to(el, { opacity: 0, duration: 0.18 }, at + 0.34);
      });
      tl.to(q('[data-keyboard]'), { opacity: 1, y: 0, duration: 0.5, ease: 'back.out(2)' }, landed + 2.3);
      tl.fromTo(q('[data-after-sub]'), { opacity: 0 }, { opacity: 1, duration: 0.5, immediateRender: false }, landed + 2.2);

      /* ---------------- B0: a clear desk, and what's on the screen ---------------- */
      tl.set(q('[data-phase-on]'), { opacity: 0 }, B0).set(one(svg, '[data-phase-on="2"]'), { opacity: 1 }, B0);
      q<SVGPathElement>('[data-wire]').forEach((w, i) => {
        const len = w.getTotalLength();
        tl.fromTo(w, { opacity: 1, strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out', immediateRender: false }, B0 + i * CHIP);
        tl.fromTo(
          one(svg, `[data-chip="${i}"]`),
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.45, ease: 'back.out(2.4)', immediateRender: false },
          B0 + i * CHIP + 0.2,
        );
      });

      const done = B0 + CHIP * L.chips.length + 3;
      tl.to(scene, { opacity: 0, duration: 0.6, ease: 'power1.in' }, done);
      tl.set({}, {}, done + 0.6);

      const prog = one(svg, '[data-prog]');
      const seg = RAIL.w / 3;
      tl.fromTo(prog, { attr: { width: 0 } }, { attr: { width: seg }, duration: T, ease: 'none', immediateRender: false }, 0);
      tl.to(prog, { attr: { width: seg * 2 }, duration: B0 - T, ease: 'none' }, T);
      tl.to(prog, { attr: { width: RAIL.w }, duration: done - B0, ease: 'none' }, B0);

      return { ambient, master: tl };
    },
    [L, config],
    reducedMotion,
    0.8,
  );

  const g = L.glass;
  const logoW = g.w * 0.74;
  const logoH = logoW / (3200 / 542);
  const chipW = (s: string) => s.length * 6.1 + 22;
  const at = (p: { x: number; y: number }) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;

  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`${L.view.x0} ${L.view.y0} ${L.view.w} ${L.view.h}`}
      role="img"
      aria-label="A front desk buried in paper, files and a ringing phone. Akeera OS drops onto the desk, the paper folds into one screen showing Akeera, and the desk is left clear."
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
        <linearGradient id={`${uid}-rail`} gradientUnits="userSpaceOnUse" x1={RAIL.x} y1="0" x2={RAIL.x + RAIL.w} y2="0">
          <stop offset="0" stopColor={AKEERA[0]} />
          <stop offset="1" stopColor={AKEERA[1]} />
        </linearGradient>
        <linearGradient id={`${uid}-floor`} gradientUnits="userSpaceOnUse" x1={L.floorRange.x1} y1="0" x2={L.floorRange.x2} y2="0">
          <stop offset="0" stopColor={a0} />
          <stop offset="1" stopColor={a1} />
        </linearGradient>
        <filter id={`${uid}-blur`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      {/* ---------- left: the story in words ---------- */}
      <g data-before>
        <text x={40} y={214} fontFamily={MONO} fontSize={11} letterSpacing={1.5} fill={INK.label}>
          TODAY
        </text>
        <text fontFamily={SANS} fontSize={25} fontWeight={500} fill={INK.text}>
          <tspan x={40} y={250}>Paper piles up.</tspan>
          <tspan x={40} y={281}>The phone never stops.</tspan>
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
          {config.labels.floor}, on one screen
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
        {/* floor */}
        <path d={L.floor.top} fill={INK.face} stroke={INK.strokeSoft} strokeWidth={0.8} />
        <path d={L.floor.front} fill={INK.faceFront} stroke={INK.strokeSoft} strokeWidth={0.8} />
        <path d={L.floor.right} fill={INK.faceSide} stroke={INK.strokeSoft} strokeWidth={0.8} />

        {/* the desk */}
        <Box faces={L.body} />
        <Box faces={L.top} />
        <path d={L.deskTop} fill={url('floor')} fillOpacity={0.12} data-tint style={{ opacity: 0 }} />
        <ellipse cx={L.land.x} cy={L.land.y - 6} rx={220} ry={66} fill={url('brand')} filter={url('blur')} data-burst style={{ opacity: 0 }} />

        {/* with Akeera OS: one screen, Akeera on it, dropped onto the desk */}
        <g data-drop style={{ opacity: 0 }}>
          <Box faces={L.monitor.plate} />
          <Box faces={L.monitor.stand} />
          <path d={L.monitor.screen.right} fill={INK.stroke} />
          <path d={L.monitor.screen.top} fill={INK.stroke} />
          <path d={L.monitor.screen.front} fill="#3A404C" />
          <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={2} fill="#fff" />
          <rect x={g.x} y={g.y} width={g.w} height={3} fill={url('brand')} />
          <image data-logo href={logoSrc} x={g.x + (g.w - logoW) / 2} y={g.y + g.h / 2 - logoH / 2 - 6} width={logoW} height={logoH} />
          <text data-logo x={g.x + g.w / 2} y={g.y + g.h / 2 + logoH / 2 + 8} textAnchor="middle" fontFamily={SANS} fontSize={7.5} letterSpacing={0.6} fill={INK.label}>
            Transforming Healthcare
          </text>
        </g>
        <g data-keyboard>
          <Box faces={L.keyboard} />
        </g>

        {/* today: the clutter */}
        {L.pieces.map((p, i) => (
          <g key={i} data-piece={p.kind} data-at={at(p.at)}>
            {p.faces.map((f, k) => (
              <Box key={k} faces={f} />
            ))}
          </g>
        ))}
        <g data-phone data-at={at(L.phone.at)}>
          <Box faces={L.phone.base} />
          <g data-handset>
            <Box faces={L.phone.handset} />
          </g>
          <g fill="none" stroke={INK.stroke} strokeWidth={1.2} strokeLinecap="round">
            {L.rings.map((d, i) => (
              <path key={i} d={d} data-ring style={{ opacity: 0 }} />
            ))}
          </g>
        </g>
        <g data-air-layer>
          {L.loops.map((d, i) => (
            <path key={i} d={d} data-loop={i} fill="none" stroke="none" />
          ))}
          {L.loops.map((_, i) => (
            <g key={i} data-air>
              <g transform="scale(1.5)">
                <PacketCard kind="doc" />
              </g>
            </g>
          ))}
        </g>

        {/* what the screen now does */}
        {L.chips.map((c, i) => {
          const w = chipW(c.text);
          const x0 = c.side === 'l' ? c.x - w : c.x;
          return (
            <g key={i}>
              <path d={c.wire} data-wire fill="none" stroke={a1} strokeWidth={1} strokeDasharray="2 3" style={{ opacity: 0 }} />
              <g data-chip={i} style={{ opacity: 0 }}>
                <rect x={x0} y={c.y - 9} width={w} height={18} rx={9} fill="#fff" stroke={url('accent')} strokeWidth={1.2} />
                <circle cx={x0 + 10} cy={c.y} r={2.6} fill={a1} />
                <text x={x0 + 17} y={c.y} dominantBaseline="central" fontFamily={MONO} fontSize={10} fill={INK.text}>
                  {c.text}
                </text>
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
