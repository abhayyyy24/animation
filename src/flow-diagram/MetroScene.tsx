import { useId, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { buildMetro } from './layouts/metro';
import { all, ambientCore, ambientPackets, one, sweep, travel, useSceneAnimation } from './shared/anim';
import { Defs, MONO } from './shared/svg';
import { INK } from './theme';
import type { SceneConfig } from './types';

type Props = { config: SceneConfig; className?: string; reducedMotion?: boolean; symbolSrc?: string };

const SPEED = 340; // px / s
const DWELL = 0.5;
const BEAT_GAP = 1.8;
const DIM = 0.42;

/** Fraction along `path` where it first reaches x (paths here always move rightwards). */
function fracAtX(path: SVGPathElement, x: number) {
  const len = path.getTotalLength();
  let lo = 0;
  let hi = len;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (path.getPointAtLength(mid).x < x) lo = mid;
    else hi = mid;
  }
  return hi / len;
}

export function MetroScene({ config, className, reducedMotion, symbolSrc = '/brand/akeera-symbol-colour.png' }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const L = useMemo(() => buildMetro(config), [config]);
  const ref = useRef<SVGSVGElement>(null);
  const url = (s: string) => `url(#${uid}-${s})`;

  useSceneAnimation(
    ref,
    (svg) => {
      const ambient: gsap.core.Animation[] = [...ambientPackets(svg, L.packets), ambientCore(svg)];
      const master = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });

      L.routes.forEach((route, bi) => {
        const root = one(svg, `[data-route="${bi}"]`);
        const path = one<SVGPathElement>(root, '[data-line]');
        const paint = one<SVGPathElement>(root, '[data-paint]');
        const train = one(root, '[data-train]');
        const token = one(svg, `[data-token="${bi}"]`);
        const len = path.getTotalLength();
        const fr = [0, ...route.stations.map((s) => fracAtX(path, s.x)), 1];
        const tl = gsap.timeline();

        // a grey token arrives at the interchange
        travel(tl, token, one<SVGPathElement>(svg, `[data-packet-path="${bi % L.feeders.length}"]`), 0, 1.0);
        tl.set(token, { opacity: 0 }, 1.0);
        sweep(tl, svg, 0.8);

        // the train leaves on its own line, painting it
        let t = 1.05;
        tl.set(paint, { opacity: 1, strokeDasharray: len, strokeDashoffset: len }, t);
        tl.set(train, { opacity: 1 }, t);
        for (let s = 0; s < fr.length - 1; s++) {
          const dur = Math.max(0.45, ((fr[s + 1] - fr[s]) * len) / SPEED);
          tl.to(train, { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], start: fr[s], end: fr[s + 1] }, duration: dur, ease: 'power1.inOut' }, t);
          tl.to(paint, { strokeDashoffset: len * (1 - fr[s + 1]), duration: dur, ease: 'power1.inOut' }, t);
          t += dur;
          if (s < fr.length - 2) {
            // station stop
            tl.fromTo(one(root, `[data-ring="${s}"]`), { opacity: 0.9, attr: { r: 6 } }, { opacity: 0, attr: { r: 18 }, duration: 0.7, ease: 'power2.out', immediateRender: false }, t);
            tl.to(one(root, `[data-stop="${s}"]`), { attr: { fill: route.color }, duration: 0.2 }, t);
            tl.to(all(root, `[data-label="${s}"]`), { opacity: 1, duration: 0.25 }, t);
            t += DWELL;
          }
        }
        // terminal
        tl.fromTo(one(root, '[data-ring="end"]'), { opacity: 0.9, attr: { r: 9 } }, { opacity: 0, attr: { r: 24 }, duration: 0.8, ease: 'power2.out', immediateRender: false }, t);
        tl.to(one(root, '[data-term]'), { attr: { fill: route.color }, duration: 0.2 }, t);
        tl.to(train, { opacity: 0, duration: 0.2 }, t);
        tl.to(one(root, '[data-outcome]'), { opacity: 1, duration: 0.3 }, t);
        const check = one<SVGPathElement>(root, '[data-check]');
        const cl = check.getTotalLength();
        tl.fromTo(check, { opacity: 1, strokeDasharray: cl, strokeDashoffset: cl }, { strokeDashoffset: 0, duration: 0.35, immediateRender: false }, t + 0.1);

        // settle back to the resting map
        const end = t + 1.8;
        tl.to(paint, { opacity: 0, duration: 0.9 }, end);
        tl.to(all(root, '[data-stop],[data-term]'), { attr: { fill: '#fff' }, duration: 0.6 }, end);
        tl.to(all(root, '[data-label]'), { opacity: DIM, duration: 0.6 }, end);
        tl.to(one(root, '[data-outcome]'), { opacity: DIM + 0.1, duration: 0.6 }, end);
        tl.to(check, { opacity: 0, duration: 0.4 }, end);

        master.add(tl, bi * BEAT_GAP);
      });
      return { ambient, master };
    },
    [L, config],
    reducedMotion,
    0.55,
  );

  const { hub } = L;
  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`0 0 ${L.view.w} ${L.view.h}`}
      role="img"
      aria-label={config.description}
      style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
    >
      <Defs uid={uid} accent={config.accent} floorRange={{ x1: 0, x2: 1 }} fadeRight={{ x1: 1390, x2: 1400 }} fadeLeft={{ x1: -30, x2: 120 }} view={L.view} />

      {/* column headers */}
      <g fontFamily={MONO} fontSize={11} fill={INK.label}>
        <text x={L.headers.input} y={L.headers.y}>{config.labels.input}</text>
        <text x={hub.x} y={L.headers.y}>interchange</text>
        <text x={L.headers.stations} y={L.headers.y}>{config.labels.floor}</text>
        <text x={L.headers.outcome} y={L.headers.y}>{config.labels.outcome}</text>
      </g>
      <line x1={16} x2={1384} y1={36} y2={36} stroke="#ECEEF2" />

      {/* feeders */}
      <g mask={url('lmask')}>
        <g fill="none" stroke={INK.curve} strokeWidth={2} strokeLinecap="round">
          {L.feeders.map((d, i) => (
            <path key={i} d={d} data-packet-path={i} />
          ))}
        </g>
        {L.packets.map((_, i) => (
          <g key={i} data-packet={i} style={{ opacity: 0 }}>
            <rect x={-5} y={-3} width={10} height={6} rx={3} fill="#fff" stroke={INK.stroke} strokeWidth={1} />
          </g>
        ))}
      </g>

      {/* lines (resting map) */}
      {L.routes.map((r, bi) => (
        <g key={bi} data-route={bi}>
          <path d={r.d} data-line fill="none" stroke={r.color} strokeOpacity={0.22} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <path d={r.d} data-paint fill="none" stroke={r.color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0 }} />

          {r.stations.map((s, j) => (
            <g key={j}>
              <circle data-ring={j} cx={s.x} cy={s.y} r={6} fill="none" stroke={r.color} strokeWidth={1.5} style={{ opacity: 0 }} />
              <circle data-stop={j} cx={s.x} cy={s.y} r={6} fill="#fff" stroke={r.color} strokeWidth={2.5} />
              <text data-label={j} x={s.x} y={s.y - 13} textAnchor="middle" fontFamily={MONO} fontSize={11.5} fill={INK.text} style={{ opacity: DIM }}>
                {s.tag}
              </text>
              <text data-label={j} x={s.x} y={s.y + 20} textAnchor="middle" fontFamily={MONO} fontSize={9.5} fill={INK.label} letterSpacing={0.6} style={{ opacity: DIM }}>
                {s.zone.toUpperCase()}
              </text>
            </g>
          ))}

          <circle data-ring="end" cx={r.terminal.x} cy={r.terminal.y} r={9} fill="none" stroke={r.color} strokeWidth={1.5} style={{ opacity: 0 }} />
          <circle data-term cx={r.terminal.x} cy={r.terminal.y} r={9} fill="#fff" stroke={r.color} strokeWidth={3} />
          <path data-check d={`M${r.terminal.x - 4},${r.terminal.y}l3,3l5,-6`} fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0 }} />
          <text data-outcome x={r.terminal.x + 18} y={r.terminal.y + 4} fontFamily={MONO} fontSize={12.5} fontWeight={500} fill={INK.text} style={{ opacity: DIM + 0.1 }}>
            {r.outcome}
          </text>

          <g data-train style={{ opacity: 0 }}>
            <circle r={11} fill={r.color} opacity={0.18} />
            <circle r={5.5} fill={r.color} stroke="#fff" strokeWidth={2} />
          </g>
        </g>
      ))}

      {/* interchange: Akeera OS */}
      <rect x={hub.x} y={hub.y} width={hub.w} height={hub.h} rx={hub.r} fill="#fff" stroke="#3A404C" strokeWidth={1.4} />
      <g>
        {L.dots.map((d, i) => (
          <rect key={i} x={d.x - 1.3} y={d.y - 1.3} width={2.6} height={2.6} fill={INK.dot} opacity={d.shade} />
        ))}
        {L.dots.map((d, i) => (d.core ? <rect key={`c${i}`} x={d.x - 1.5} y={d.y - 1.5} width={3} height={3} fill={d.color} data-core-dot /> : null))}
        {L.sweepCols.map((col, c) => (
          <g key={c} data-sweep-col={c} style={{ opacity: 0 }}>
            {col.map((d, i) => (
              <rect key={i} x={d.x - 1.6} y={d.y - 1.6} width={3.2} height={3.2} fill={d.color} />
            ))}
          </g>
        ))}
      </g>
      <line x1={hub.x} x2={hub.x + hub.w} y1={hub.y + hub.h - 30} y2={hub.y + hub.h - 30} stroke="#ECEEF2" />
      <image href={symbolSrc} x={L.hubLabel.x - 42} y={L.hubLabel.y - 10} width={13} height={13} />
      <text x={L.hubLabel.x - 24} y={L.hubLabel.y + 1} fontFamily={MONO} fontSize={11} fill={INK.text}>
        {config.labels.core}
      </text>
      {L.ports.in.map((p, i) => (
        <circle key={`i${i}`} cx={p.x} cy={p.y} r={2.2} fill="#fff" stroke={INK.stroke} strokeWidth={1} />
      ))}

      {/* grey tokens entering per story */}
      {L.routes.map((_, bi) => (
        <circle key={bi} data-token={bi} r={4} fill="#fff" stroke={INK.stroke} strokeWidth={1.4} style={{ opacity: 0 }} />
      ))}
    </svg>
  );
}
