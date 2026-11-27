import { useId, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { buildSplit } from './layouts/split';
import {
  all,
  ambientCore,
  ambientPackets,
  fadeIn,
  glowZone,
  one,
  scheduleBeats,
  settleZone,
  sweep,
  travel,
  useSceneAnimation,
} from './shared/anim';
import { CoreBlock, Defs, MONO, PacketCard, RoomView, Spark, Tile } from './shared/svg';
import { INK } from './theme';
import type { SceneConfig } from './types';

type Props = { config: SceneConfig; className?: string; reducedMotion?: boolean; symbolSrc?: string };

const HOP = 1.15;
const BEAT_GAP = 2.4;

export function SplitScene({ config, className, reducedMotion, symbolSrc = '/brand/akeera-symbol-colour.png' }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const L = useMemo(() => buildSplit(config), [config]);
  const ref = useRef<SVGSVGElement>(null);
  const a1 = config.accent[1];
  const url = (s: string) => `url(#${uid}-${s})`;

  useSceneAnimation(
    ref,
    (svg) => {
      const ambient: gsap.core.Animation[] = [...ambientPackets(svg, L.feedPackets), ambientCore(svg)];
      // paper going back and forth between departments
      all(svg, '[data-tpacket]').forEach((el, i) => {
        const p = L.tanglePackets[i];
        const path = one<SVGPathElement>(svg, `[data-tangle="${p.path}"]`);
        const tw = gsap.to(el, {
          motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true },
          duration: p.dur,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          repeatDelay: 0.4,
        });
        tw.progress(p.offset);
        ambient.push(tw);
      });
      ambient.push(gsap.to(all(svg, '[data-bus-flow]'), { strokeDashoffset: -18, duration: 1.1, ease: 'none', repeat: -1 }));

      const master = gsap.timeline({ repeat: -1, repeatDelay: 0.4 });
      const built: { tl: gsap.core.Timeline; exit: number }[] = [];
      L.beats.forEach((beat, bi) => {
        const root = one(svg, `[data-beat="${bi}"]`);
        const spark = one(root, '[data-spark]');
        const tl = gsap.timeline();
        let t = 0;
        beat.hops.forEach((_, j) => {
          const zone = beat.tags[j].zone;
          sweep(tl, svg, t);
          travel(tl, spark, one<SVGPathElement>(root, `[data-hop="${j}"]`), t, 0.85);
          const br = one(svg, `[data-branch-hi="${zone}"]`);
          tl.fromTo(br, { opacity: 0 }, { opacity: 1, duration: 0.25, immediateRender: false }, t + 0.5);
          tl.to(br, { opacity: 0, duration: 0.5 }, t + 1.3);
          glowZone(tl, svg, zone, t + 0.8);
          fadeIn(tl, one(root, `[data-tag="${j}"]`), t + 0.85, { x: -4 });
          t += HOP;
        });
        const exitPath = one<SVGPathElement>(root, '[data-exit]');
        travel(tl, spark, exitPath, t - 0.15, 0.5);
        tl.set(spark, { opacity: 0 }, t + 0.1);
        const out = one(svg, `[data-out="${bi}"]`);
        tl.set(out, { opacity: 1 }, t + 0.1);
        tl.to(out, { motionPath: { path: exitPath, align: exitPath, alignOrigin: [0.5, 0.5] }, duration: 3, ease: 'none' }, t + 0.1);
        tl.set(out, { opacity: 0 }, t + 3.1);
        const exit = t + 0.4;
        fadeIn(tl, one(root, '[data-outcome]'), exit);
        tl.to(one(root, '[data-outcome]'), { opacity: 0, duration: 0.3 }, exit + 1.7);
        tl.to(all(root, '[data-tag]'), { opacity: 0, duration: 0.5 }, exit);
        beat.tags.forEach((tg) => settleZone(tl, svg, tg.zone, exit));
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

  const floor = (f: typeof L.left.floor) => (
    <>
      <path d={f.top} fill={INK.face} stroke={INK.stroke} strokeWidth={0.8} />
      <path d={f.front} fill={INK.faceFront} stroke={INK.stroke} strokeWidth={0.8} />
      <path d={f.right} fill={INK.faceSide} stroke={INK.stroke} strokeWidth={0.8} />
    </>
  );
  const roomLabel = (r: (typeof L.left.rooms)[number]) => (
    <text key={`l-${r.zone}`} x={r.room.labelAt.x} y={r.room.labelAt.y + 4} fontFamily={MONO} fontSize={10} fill={INK.label}>
      {r.label}
    </text>
  );
  const rBack = L.right.rooms.filter((r) => r.row === 'back');
  const rFront = L.right.rooms.filter((r) => r.row === 'front');

  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`0 ${L.view.y0} ${L.view.w} ${L.view.h - L.view.y0}`}
      role="img"
      aria-label={`Today: paper and work tangled between departments. With Akeera OS: ${config.description}`}
      style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
    >
      <Defs uid={uid} accent={config.accent} floorRange={L.floorRange} fadeRight={{ x1: L.busEnd.x + 60, x2: L.view.w }} fadeLeft={{ x1: 0, x2: 1 }} view={L.view} />

      {/* ---------- left: today ---------- */}
      {floor(L.left.floor)}
      {L.left.rooms.map((r) => (
        <RoomView key={r.zone} room={r.room} glowFill={url('floor')} />
      ))}
      {L.left.rooms.map(roomLabel)}
      <g fill="none" stroke={INK.curve} strokeWidth={1}>
        {L.tangles.map((d, i) => (
          <path key={i} d={d} data-tangle={i} />
        ))}
        {L.feeds.map((d, i) => (
          <path key={i} d={d} data-packet-path={i} />
        ))}
      </g>
      {L.tanglePackets.map((_, i) => (
        <g key={i} data-tpacket={i}>
          <PacketCard kind="doc" />
        </g>
      ))}
      {L.feedPackets.map((_, i) => (
        <g key={i} data-packet={i} style={{ opacity: 0 }}>
          <PacketCard kind={i % 3 === 0 ? 'person' : 'doc'} />
        </g>
      ))}

      {/* ---------- centre: Akeera OS ---------- */}
      <CoreBlock core={L.core} />

      {/* ---------- right: with Akeera OS ---------- */}
      {floor(L.right.floor)}
      {rBack.map((r) => (
        <RoomView key={r.zone} room={r.room} zone={r.zone} glowFill={url('floor')} />
      ))}
      <g fill="none" strokeLinecap="round">
        <path d={L.bus} stroke={INK.strokeSoft} strokeWidth={3} mask={url('rmask')} />
        <path d={L.bus} stroke={INK.stroke} strokeWidth={1} strokeDasharray="2 7" data-bus-flow mask={url('rmask')} />
        {L.branches.map((b) => (
          <g key={b.zone}>
            <path d={b.d} stroke={INK.strokeSoft} strokeWidth={2} />
            <path d={b.d} stroke={url('accent')} strokeWidth={2} data-branch-hi={b.zone} style={{ opacity: 0 }} />
          </g>
        ))}
      </g>
      <g mask={url('rmask')}>
        {L.beats.map((_, bi) => (
          <g key={bi} data-out={bi} style={{ opacity: 0 }}>
            <Tile faces={L.tileShape} a1={a1} fill={url('accent')} />
          </g>
        ))}
      </g>
      {rFront.map((r) => (
        <RoomView key={r.zone} room={r.room} zone={r.zone} glowFill={url('floor')} />
      ))}
      {L.right.rooms.map(roomLabel)}

      {/* ---------- beats ---------- */}
      {L.beats.map((b, bi) => (
        <g key={bi} data-beat={bi}>
          {b.hops.map((d, j) => (
            <path key={j} d={d} data-hop={j} fill="none" stroke="none" />
          ))}
          <path d={b.exitPath} data-exit fill="none" stroke="none" />
          {b.tags.map((tg, j) => (
            <text key={j} data-tag={j} x={tg.pos.x} y={tg.pos.y} fontFamily={MONO} fontSize={10} fill={INK.text} style={{ opacity: 0 }}>
              {tg.text}
            </text>
          ))}
          <text data-outcome x={L.outcomePos.x} y={L.outcomePos.y} textAnchor="end" fontFamily={MONO} fontSize={12} fontWeight={500} fill={INK.text} style={{ opacity: 0 }}>
            → {b.outcome}
          </text>
          <Spark a1={a1} />
        </g>
      ))}

      {/* ---------- labels ---------- */}
      <g fontFamily={MONO} fontSize={11} fill={INK.label}>
        <text x={L.labels.left} y={L.labels.y}>today · {config.labels.input}</text>
        <image href={symbolSrc} x={L.labels.core} y={L.labels.y - 11} width={13} height={13} />
        <text x={L.labels.core + 18} y={L.labels.y}>{config.labels.core}</text>
        <text x={L.labels.right + 60} y={L.labels.y}>{config.labels.floor}, connected</text>
      </g>
    </svg>
  );
}
