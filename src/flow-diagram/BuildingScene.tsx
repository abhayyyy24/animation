import { useId, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { buildBuilding } from './layouts/building';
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
import { CoreBlock, Defs, MONO, PacketCard, Spark, Tile, ZoneBox } from './shared/svg';
import { INK } from './theme';
import type { SceneConfig } from './types';

type Props = { config: SceneConfig; className?: string; reducedMotion?: boolean; symbolSrc?: string };

const HOP = 1.25;
const BEAT_GAP = 2.4;

export function BuildingScene({ config, className, reducedMotion, symbolSrc = '/brand/akeera-symbol-colour.png' }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const L = useMemo(() => buildBuilding(config), [config]);
  const ref = useRef<SVGSVGElement>(null);
  const a1 = config.accent[1];
  const url = (s: string) => `url(#${uid}-${s})`;

  useSceneAnimation(
    ref,
    (svg) => {
      const ambient: gsap.core.Animation[] = [...ambientPackets(svg, L.packets), ambientCore(svg)];
      const master = gsap.timeline({ repeat: -1, repeatDelay: 0.4 });
      const exitPath = one<SVGPathElement>(svg, '[data-exit-path]');
      const gateGlow = one(svg, '[data-gate-glow]');

      const built: { tl: gsap.core.Timeline; exit: number }[] = [];
      L.beats.forEach((beat, bi) => {
        const root = one(svg, `[data-beat="${bi}"]`);
        const spark = one(root, '[data-spark]');
        const tl = gsap.timeline();
        let t = 0;
        beat.hops.forEach((_, j) => {
          const zone = beat.tags[j].zone;
          sweep(tl, svg, t);
          travel(tl, spark, one<SVGPathElement>(root, `[data-hop="${j}"]`), t, 0.95);
          const plate = one(svg, `[data-plate-hi="${zone}"]`);
          tl.fromTo(plate, { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, t + 0.5);
          tl.to(plate, { opacity: 0, duration: 0.6 }, t + 1.6);
          glowZone(tl, svg, zone, t + 0.9);
          fadeIn(tl, one(root, `[data-tag="${j}"]`), t + 0.9, { x: -4 });
          t += HOP;
        });
        const exitArc = one<SVGPathElement>(root, '[data-exit-arc]');
        drawStroke(tl, exitArc, t - 0.2, 0.7);
        travel(tl, spark, exitArc, t - 0.2, 0.7);
        const exit = t + 0.5;
        tl.set(spark, { opacity: 0 }, exit);
        tl.fromTo(gateGlow, { opacity: 0 }, { opacity: 0.55, duration: 0.15, yoyo: true, repeat: 1, immediateRender: false }, exit - 0.05);
        fadeIn(tl, one(root, '[data-outcome]'), exit);
        tl.to(one(root, '[data-outcome]'), { opacity: 0, duration: 0.3 }, exit + 1.6);
        const out = one(svg, `[data-out="${bi}"]`);
        tl.set(out, { opacity: 1 }, exit);
        tl.to(out, { motionPath: { path: exitPath, align: exitPath, alignOrigin: [0.5, 0.5] }, duration: 3.2, ease: 'none' }, exit);
        tl.set(out, { opacity: 0 }, exit + 3.2);
        const end = exit + 0.5;
        tl.to(all(root, '[data-tag],[data-exit-arc]'), { opacity: 0, duration: 0.5 }, end);
        beat.tags.forEach((tg) => settleZone(tl, svg, tg.zone, end));
        built.push({ tl, exit });
      });
      const starts = scheduleBeats(built.map((b) => b.exit), BEAT_GAP, 2.1);
      built.forEach((b, i) => master.add(b.tl, starts[i]));
      return { ambient, master };
    },
    [L, config],
    reducedMotion,
    0.1,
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
        fadeRight={{ x1: L.gateCenter.x + 90, x2: L.view.w }}
        fadeLeft={{ x1: -20, x2: 140 }}
        view={L.view}
      />

      {/* floors, bottom → top */}
      {L.floors.map((f) => (
        <g key={f.zone}>
          <path d={f.plate.top} fill={INK.face} stroke={INK.stroke} strokeWidth={0.8} />
          <path d={f.plate.front} fill={INK.faceFront} stroke={INK.stroke} strokeWidth={0.8} />
          <path d={f.plate.right} fill={INK.faceSide} stroke={INK.stroke} strokeWidth={0.8} />
          <path d={f.plate.top} fill="none" stroke={url('floor')} strokeWidth={1.6} data-plate-hi={f.zone} style={{ opacity: 0 }} />
          <path d={f.corridor} stroke={INK.strokeSoft} strokeWidth={1} strokeDasharray="2 5" />
          {f.rooms.map((r, i) => (
            <ZoneBox key={i} faces={r.faces} zone={f.zone} glowFill={url('floor')} />
          ))}
          <g stroke={INK.stroke} strokeWidth={0.7}>
            <path d={f.bridge[0]} />
            <path d={f.bridge[1]} />
          </g>
          <text x={f.labelPos.x} y={f.labelPos.y} fontFamily={MONO} fontSize={11} fill={INK.label}>
            {f.label}
          </text>
        </g>
      ))}

      {/* inputs → spine */}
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

      <CoreBlock core={L.core} />

      {/* gate + rail */}
      <line x1={L.gateCenter.x} y1={L.gateCenter.y} x2={L.view.w} y2={L.gateCenter.y} stroke={INK.strokeSoft} strokeWidth={1} mask={url('rmask')} />
      <path d={L.exitPath} data-exit-path fill="none" stroke="none" />
      <g mask={url('rmask')}>
        {L.beats.map((_, bi) => (
          <g key={bi} data-out={bi} style={{ opacity: 0 }}>
            <Tile faces={L.tileShape} a1={a1} fill={url('accent')} />
          </g>
        ))}
      </g>
      <path d={L.gate} fill={INK.face} fillOpacity={0.85} stroke="#3A404C" strokeWidth={1} />
      <path d={L.gate} fill={url('accent')} data-gate-glow style={{ opacity: 0 }} />

      {/* beats */}
      {L.beats.map((b, bi) => (
        <g key={bi} data-beat={bi}>
          {b.hops.map((d, j) => (
            <path key={j} d={d} data-hop={j} fill="none" stroke="none" />
          ))}
          <path d={b.exitArc} data-exit-arc fill="none" stroke={url('accent')} strokeWidth={1.4} strokeLinecap="round" style={{ opacity: 0 }} />
          {b.tags.map((tg, j) => (
            <text key={j} data-tag={j} x={tg.pos.x} y={tg.pos.y} fontFamily={MONO} fontSize={11} fill={INK.text} style={{ opacity: 0 }}>
              {tg.text}
            </text>
          ))}
          <text data-outcome x={L.outcomePos.x} y={L.outcomePos.y} fontFamily={MONO} fontSize={12} fontWeight={500} fill={INK.text} style={{ opacity: 0 }}>
            → {b.outcome}
          </text>
          <Spark a1={a1} />
        </g>
      ))}

      {/* labels */}
      <g fontFamily={MONO} fontSize={11} fill={INK.label}>
        <text x={L.labels.input} y={L.labels.y}>{config.labels.input}</text>
        <image href={symbolSrc} x={L.labels.core} y={L.labels.y - 11} width={13} height={13} />
        <text x={L.labels.core + 18} y={L.labels.y}>{config.labels.core}</text>
        <text x={L.labels.floor + 40} y={L.labels.y}>{config.labels.floor}</text>
        <text x={L.labels.outcome} y={L.labels.y}>{config.labels.outcome}</text>
      </g>
    </svg>
  );
}
