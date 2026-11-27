import { useId, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { buildHub } from './layouts/hub';
import {
  all,
  ambientCore,
  ambientPackets,
  drawStroke,
  fadeIn,
  glowZone,
  one,
  scheduleBeats,
  settleZone,
  sweep,
  travel,
  useSceneAnimation,
} from './shared/anim';
import { Box, CoreBlock, Defs, MONO, PacketCard, Spark, Tile, ZoneBox } from './shared/svg';
import { INK } from './theme';
import type { SceneConfig } from './types';

type Props = { config: SceneConfig; className?: string; reducedMotion?: boolean; symbolSrc?: string };

const HOP = 1.05;
const BACK = 0.5;
const BEAT_GAP = 2.4;

export function HubScene({ config, className, reducedMotion, symbolSrc = '/brand/akeera-symbol-colour.png' }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const L = useMemo(() => buildHub(config), [config]);
  const ref = useRef<SVGSVGElement>(null);
  const a1 = config.accent[1];
  const url = (s: string) => `url(#${uid}-${s})`;
  const byZone = Object.fromEntries(L.clusters.map((c) => [c.zone, c]));

  useSceneAnimation(
    ref,
    (svg) => {
      const ambient: gsap.core.Animation[] = [...ambientPackets(svg, L.packets), ambientCore(svg)];
      // live "data" crawling along every road
      ambient.push(gsap.to(all(svg, '[data-road-flow]'), { strokeDashoffset: -18, duration: 1.2, ease: 'none', repeat: -1 }));

      const master = gsap.timeline({ repeat: -1, repeatDelay: 0.4 });
      const exitPath = one<SVGPathElement>(svg, '[data-exit-path]');
      const entryPulse = one<SVGPathElement>(svg, '[data-entry-pulse]');
      const gateGlow = one(svg, '[data-gate-glow]');

      const built: { tl: gsap.core.Timeline; exit: number }[] = [];
      config.beats.forEach((beat, bi) => {
        const root = one(svg, `[data-beat="${bi}"]`);
        const spark = one(root, '[data-spark]');
        const tl = gsap.timeline();
        travel(tl, spark, entryPulse, 0, 0.5);
        sweep(tl, svg, 0.4);
        let t = 0.7;
        let prev: string | null = null;
        beat.steps.forEach((s, j) => {
          if (prev) {
            travel(tl, spark, one<SVGPathElement>(svg, `[data-pulse-back="${prev}"]`), t, BACK);
            sweep(tl, svg, t + BACK - 0.1);
            t += BACK;
          }
          drawStroke(tl, one<SVGPathElement>(svg, `[data-road-hi="${s.zone}"]`), t, 0.55);
          travel(tl, spark, one<SVGPathElement>(svg, `[data-pulse="${s.zone}"]`), t, 0.6);
          glowZone(tl, svg, s.zone, t + 0.55);
          fadeIn(tl, one(root, `[data-tag="${j}"]`), t + 0.6);
          tl.to(one<SVGPathElement>(svg, `[data-road-hi="${s.zone}"]`), { opacity: 0, duration: 0.5 }, t + 1.1);
          prev = s.zone;
          t += HOP;
        });
        // back to the hub, then out
        travel(tl, spark, one<SVGPathElement>(svg, `[data-pulse-back="${prev}"]`), t, BACK);
        t += BACK;
        sweep(tl, svg, t - 0.1);
        const out = one(svg, `[data-out="${bi}"]`);
        tl.set(out, { opacity: 1 }, t);
        tl.to(out, { motionPath: { path: exitPath, align: exitPath, alignOrigin: [0.5, 0.5] }, duration: 4.2, ease: 'none' }, t);
        tl.set(spark, { opacity: 0 }, t);
        const atGate = t + 4.2 * L.gateAt;
        tl.fromTo(gateGlow, { opacity: 0 }, { opacity: 0.5, duration: 0.15, yoyo: true, repeat: 1, immediateRender: false }, atGate - 0.05);
        fadeIn(tl, one(root, '[data-outcome]'), atGate);
        tl.to(one(root, '[data-outcome]'), { opacity: 0, duration: 0.3 }, atGate + 1.6);
        const end = t + 0.3;
        tl.to(all(root, '[data-tag]'), { opacity: 0, duration: 0.5 }, end);
        beat.steps.forEach((s) => settleZone(tl, svg, s.zone, end));
        tl.set(out, { opacity: 0 }, t + 4.2);
        built.push({ tl, exit: atGate });
      });
      const starts = scheduleBeats(built.map((b) => b.exit), BEAT_GAP, 2);
      built.forEach((b, i) => master.add(b.tl, starts[i]));
      return { ambient, master };
    },
    [L, config],
    reducedMotion,
    0.1,
  );

  const backs = L.clusters.filter((c) => c.row === 'back');
  const fronts = L.clusters.filter((c) => c.row === 'front');
  const cluster = (c: (typeof L.clusters)[number]) => (
    <g key={c.zone}>
      {c.boxes.map((b, i) =>
        b.top ? (
          <ZoneBox key={i} faces={b.faces} zone={c.zone} glowFill={url('floor')} opacity={b.fade} />
        ) : (
          <Box key={i} faces={b.faces} opacity={b.fade} />
        ),
      )}
    </g>
  );

  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`0 0 ${L.view.w} ${L.view.h}`}
      role="img"
      aria-label={config.description}
      style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
    >
      <Defs
        uid={uid}
        accent={config.accent}
        floorRange={L.floorRange}
        fadeRight={{ x1: L.railFrom.x + 120, x2: L.view.w }}
        fadeLeft={{ x1: -20, x2: 140 }}
        view={L.view}
      />

      {/* floor + roads */}
      <path d={L.floor.top} fill={INK.face} stroke={INK.stroke} strokeWidth={0.8} />
      <path d={L.floor.front} fill={INK.faceFront} stroke={INK.stroke} strokeWidth={0.8} />
      <path d={L.floor.right} fill={INK.faceSide} stroke={INK.stroke} strokeWidth={0.8} />
      <g fill={INK.stroke}>
        {L.floorTicks.map((p, i) => (
          <rect key={i} x={p.x - 0.5} y={p.y - 0.5} width={1} height={1} />
        ))}
      </g>
      <g fill="none" strokeLinecap="round">
        <path d={L.entryRoad} stroke={INK.strokeSoft} strokeWidth={1} />
        <line x1={L.railFrom.x - 340} y1={L.railFrom.y} x2={L.view.w} y2={L.railFrom.y} stroke={INK.strokeSoft} strokeWidth={1} mask={url('rmask')} />
        {L.clusters.map((c) => (
          <g key={c.zone}>
            <path d={c.road} stroke={INK.strokeSoft} strokeWidth={1} />
            <path d={c.road} stroke={INK.stroke} strokeWidth={1} strokeDasharray="2 7" data-road-flow />
            <path d={c.road} stroke={url('floor')} strokeWidth={2} data-road-hi={c.zone} style={{ opacity: 0 }} />
            <path d={c.pulse} data-pulse={c.zone} stroke="none" />
            <path d={c.pulseBack} data-pulse-back={c.zone} stroke="none" />
          </g>
        ))}
        <path d={L.entryPulse} data-entry-pulse stroke="none" />
        <path d={L.exitPath} data-exit-path stroke="none" />
      </g>

      {/* department labels on the floor */}
      <g fontFamily={MONO} fontSize={10.5} fill={INK.label}>
        {L.clusters.map((c) => (
          <text key={c.zone} x={c.labelPos.x} y={c.labelPos.y}>
            {c.label}
          </text>
        ))}
      </g>

      {backs.map(cluster)}

      {/* inputs (curves + packets ride onto the entry road) */}
      <g mask={url('lmask')}>
        <g fill="none" stroke={INK.curve} strokeWidth={1}>
          {L.paths.map((d, i) => (
            <path key={i} d={d} data-packet-path={i} />
          ))}
        </g>
        {L.packets.map((p, i) => (
          <g key={i} data-packet={i} style={{ opacity: 0 }}>
            <PacketCard kind={p.kind} />
          </g>
        ))}
      </g>

      {/* outcome tiles leave along the exit road (behind the core, under the front row) */}
      <g mask={url('rmask')}>
        {config.beats.map((_, bi) => (
          <g key={bi} data-out={bi} style={{ opacity: 0 }}>
            <Tile faces={L.tileShape} a1={a1} fill={url('accent')} />
          </g>
        ))}
      </g>

      <CoreBlock core={L.core} />
      {fronts.map(cluster)}

      <path d={L.gate} fill={INK.face} fillOpacity={0.85} stroke="#3A404C" strokeWidth={1} />
      <path d={L.gate} fill={url('accent')} data-gate-glow style={{ opacity: 0 }} />

      {/* beats */}
      {config.beats.map((beat, bi) => (
        <g key={bi} data-beat={bi}>
          {beat.steps.map((s, j) => {
            const c = byZone[s.zone];
            return (
              <text
                key={j}
                data-tag={j}
                x={c.tagPos.x}
                y={c.tagPos.y}
                fontFamily={MONO}
                fontSize={10.5}
                fill={INK.text}
                style={{ opacity: 0 }}
              >
                · {s.tag}
              </text>
            );
          })}
          <text data-outcome x={L.outcomePos.x} y={L.outcomePos.y} fontFamily={MONO} fontSize={12} fontWeight={500} fill={INK.text} style={{ opacity: 0 }}>
            → {beat.outcome}
          </text>
          <Spark a1={a1} />
        </g>
      ))}

      {/* labels */}
      <g fontFamily={MONO} fontSize={11} fill={INK.label}>
        <text x={L.labels.input} y={L.labels.y}>{config.labels.input}</text>
        <text x={L.labels.floor} y={L.labels.y}>{config.labels.floor}</text>
        <image href={symbolSrc} x={L.labels.core} y={L.labels.y - 11} width={13} height={13} />
        <text x={L.labels.core + 18} y={L.labels.y}>{config.labels.core}</text>
        <text x={L.labels.outcome} y={L.labels.y}>{config.labels.outcome}</text>
      </g>
    </svg>
  );
}
