import { useId, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { buildJourney } from './layouts/journey';
import { all, ambientCore, drawStroke, fadeIn, glowZone, one, scheduleBeats, settleZone, travel, useSceneAnimation } from './shared/anim';
import { Box, Defs, MONO, Person, PersonGlyph, RoomView, Spark, Tile } from './shared/svg';
import { INK } from './theme';
import type { SceneConfig } from './types';

type Props = { config: SceneConfig; className?: string; reducedMotion?: boolean; symbolSrc?: string };

const DWELL = 1.0;
const BEAT_GAP = 3.0;

export function JourneyScene({ config, className, reducedMotion, symbolSrc = '/brand/akeera-symbol-colour.png' }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const L = useMemo(() => buildJourney(config), [config]);
  const ref = useRef<SVGSVGElement>(null);
  const [a0, a1] = config.accent;
  const url = (s: string) => `url(#${uid}-${s})`;

  useSceneAnimation(
    ref,
    (svg) => {
      const ambient: gsap.core.Animation[] = [ambientCore(svg)];
      const master = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
      const built: { tl: gsap.core.Timeline; exit: number }[] = [];

      L.beats.forEach((beat, bi) => {
        const root = one(svg, `[data-beat="${bi}"]`);
        const walker = one(root, '[data-walker]');
        const bodies = all(walker, '[data-body]');
        const spark = one(root, '[data-spark]');
        const tl = gsap.timeline();
        tl.set(bodies, { fill: INK.face, stroke: INK.stroke }, 0);
        tl.fromTo(walker, { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, 0);
        let t = 0;
        beat.cards.forEach((card, j) => {
          const seg = beat.segs[j];
          tl.to(walker, { motionPath: { path: one<SVGPathElement>(root, `[data-seg="${j}"]`), align: one<SVGPathElement>(root, `[data-seg="${j}"]`), alignOrigin: [0.5, 1] }, duration: seg.dur, ease: 'power1.inOut' }, t);
          t += seg.dur;
          if (j === 0) tl.to(bodies, { fill: a0, stroke: a1, duration: 0.3 }, t);
          glowZone(tl, svg, card.zone, t);
          const beam = one<SVGPathElement>(svg, `[data-beam-hi="${card.zone}"]`);
          drawStroke(tl, beam, t + 0.1, 0.45);
          travel(tl, spark, beam, t + 0.1, 0.45);
          tl.set(spark, { opacity: 0 }, t + 0.55);
          tl.to(beam, { opacity: 0, duration: 0.4 }, t + 0.9);
          const dots = all(svg, `[data-plane-st="${card.st}"]`);
          tl.fromTo(dots, { opacity: 0 }, { opacity: 1, duration: 0.25, stagger: { each: 0.004, from: 'center' }, immediateRender: false }, t + 0.5);
          tl.to(dots, { opacity: 0, duration: 0.6, stagger: { each: 0.004, from: 'edges' } }, t + 1.1);
          tl.fromTo(one(root, `[data-card="${j}"]`), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2)', immediateRender: false }, t + 0.55);
          fadeIn(tl, one(root, `[data-tag="${j}"]`), t + 0.65, { x: -4 });
          t += DWELL;
        });
        // walk out; the record files itself in the outbox
        const lastSeg = beat.segs[beat.segs.length - 1];
        const exitSeg = one<SVGPathElement>(root, `[data-seg="${beat.segs.length - 1}"]`);
        tl.to(walker, { motionPath: { path: exitSeg, align: exitSeg, alignOrigin: [0.5, 1] }, duration: lastSeg.dur, ease: 'power1.in' }, t);
        tl.to(walker, { opacity: 0, duration: 0.3 }, t + lastSeg.dur - 0.3);
        const out = one(root, '[data-outcard]');
        tl.fromTo(out, { opacity: 1, x: beat.outDelta.x, y: beat.outDelta.y }, { x: 0, y: 0, duration: 0.8, ease: 'power2.inOut', immediateRender: false }, t);
        tl.to(out, { opacity: 0, duration: 0.4 }, t + 2.2);
        const exit = t + 0.8;
        fadeIn(tl, one(root, '[data-outcome]'), exit);
        tl.to(one(root, '[data-outcome]'), { opacity: 0, duration: 0.3 }, exit + 1.7);
        tl.to(all(root, '[data-card],[data-tag]'), { opacity: 0, duration: 0.5 }, t);
        beat.cards.forEach((c) => settleZone(tl, svg, c.zone, t));
        built.push({ tl, exit });
      });
      const starts = scheduleBeats(built.map((b) => b.exit), BEAT_GAP, 2.1);
      built.forEach((b, i) => master.add(b.tl, starts[i]));
      return { ambient, master };
    },
    [L, config],
    reducedMotion,
    0.08,
  );

  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`0 ${L.view.y0} ${L.view.w} ${L.view.h - L.view.y0}`}
      role="img"
      aria-label={config.description}
      style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
    >
      <Defs uid={uid} accent={config.accent} floorRange={L.floorRange} fadeRight={{ x1: 1300, x2: 1400 }} fadeLeft={{ x1: 0, x2: 60 }} view={L.view} />

      {/* street */}
      <path d={L.street.top} fill={INK.face} stroke={INK.stroke} strokeWidth={0.8} />
      <path d={L.street.front} fill={INK.faceFront} stroke={INK.stroke} strokeWidth={0.8} />
      <path d={L.street.right} fill={INK.faceSide} stroke={INK.stroke} strokeWidth={0.8} />
      <path d={L.corridor} stroke={INK.strokeSoft} strokeWidth={1} strokeDasharray="3 5" />

      {/* rooms, left → right */}
      {L.stations.map((s) => (
        <RoomView key={s.zone} room={s.room} zone={s.zone} glowFill={url('floor')} />
      ))}
      <g fontFamily={MONO} fontSize={10.5} fill={INK.label}>
        {L.stations.map((s) => (
          <text key={s.zone} x={s.room.labelAt.x} y={s.room.labelAt.y + 4}>
            {s.label}
          </text>
        ))}
      </g>

      {/* entrance + waiting patients */}
      {L.door.map((d, i) => (
        <Box key={i} faces={d} />
      ))}
      {L.waiting.map((p, i) => (
        <Person key={i} p={p} />
      ))}

      {/* beams up to the layer */}
      <g fill="none">
        {L.stations.map((s) => (
          <g key={s.zone}>
            <path d={s.beam} stroke={INK.strokeSoft} strokeWidth={1} strokeDasharray="2 4" />
            <path d={s.beam} stroke={url('accent')} strokeWidth={1.6} data-beam-hi={s.zone} style={{ opacity: 0 }} />
          </g>
        ))}
      </g>

      {/* Akeera OS layer */}
      <path d={L.plane.top} fill="#F3F4F7" stroke="#3A404C" strokeWidth={1} />
      <path d={L.plane.front} fill={INK.face} stroke="#3A404C" strokeWidth={1} />
      <path d={L.plane.right} fill={INK.faceSide} stroke="#3A404C" strokeWidth={1} />
      <g>
        {L.planeDots.map((d, i) => (
          <rect key={i} x={d.x - 1.2} y={d.y - 0.8} width={2.4} height={1.6} fill={INK.dot} opacity={d.shade} />
        ))}
        {L.planeDots.map((d, i) =>
          d.core ? <rect key={`c${i}`} x={d.x - 1.3} y={d.y - 0.9} width={2.6} height={1.8} fill={d.color} data-core-dot /> : null,
        )}
        {L.planeDots.map((d, i) =>
          d.st >= 0 ? (
            <rect key={`s${i}`} x={d.x - 1.4} y={d.y - 1} width={2.8} height={2} fill={d.color} data-plane-st={d.st} style={{ opacity: 0 }} />
          ) : null,
        )}
      </g>
      <g fontFamily={MONO} fontSize={11} fill={INK.label} textAnchor="end">
        <image href={symbolSrc} x={L.planeLabel.x - 92} y={L.planeLabel.y - 10} width={13} height={13} />
        <text x={L.planeLabel.x - 10} y={L.planeLabel.y + 1}>
          {config.labels.core}
        </text>
      </g>

      {/* outbox */}
      {L.outboxStack.map((f, i) => (
        <Box key={i} faces={f} />
      ))}

      {/* beats */}
      {L.beats.map((b, bi) => (
        <g key={bi} data-beat={bi}>
          {b.segs.map((s, j) => (
            <path key={j} d={s.d} data-seg={j} fill="none" stroke="none" />
          ))}
          {b.cards.map((c, j) => (
            <g key={j} data-card={j} style={{ opacity: 0 }}>
              <Tile faces={c.faces} a1={a1} fill={url('accent')} />
            </g>
          ))}
          {b.cards.map((c, j) => (
            <text key={j} data-tag={j} x={c.tagPos.x} y={c.tagPos.y} fontFamily={MONO} fontSize={10.5} fill={INK.text} style={{ opacity: 0 }}>
              {c.tag}
            </text>
          ))}
          <g data-outcard style={{ opacity: 0 }}>
            <g transform={`translate(${L.outboxTop.x},${L.outboxTop.y})`}>
              <Tile faces={L.cardShape} a1={a1} fill={url('accent')} />
            </g>
          </g>
          <text data-outcome x={L.outcomePos.x} y={L.outcomePos.y} textAnchor="middle" fontFamily={MONO} fontSize={12} fontWeight={500} fill={INK.text} style={{ opacity: 0 }}>
            → {b.outcome}
          </text>
          <g data-walker style={{ opacity: 0 }}>
            <PersonGlyph />
          </g>
          <Spark a1={a1} />
        </g>
      ))}

      {/* labels */}
      <g fontFamily={MONO} fontSize={11} fill={INK.label}>
        <text x={Math.max(16, L.labels.input)} y={L.labels.y}>{config.labels.input}</text>
        <text x={L.labels.floor + 220} y={L.labels.y}>{config.labels.floor}</text>
        <text x={L.labels.outcome} y={L.labels.y}>{config.labels.outcome}</text>
      </g>
    </svg>
  );
}
