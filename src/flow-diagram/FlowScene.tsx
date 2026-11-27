import { useId, useMemo, useRef } from 'react';
import { buildLayout, VIEW } from './layout';
import { AKEERA, INK } from './theme';
import type { SceneConfig } from './types';
import { useFlowTimeline } from './useFlowTimeline';

type Props = {
  config: SceneConfig;
  className?: string;
  /** Force a static frame (otherwise follows prefers-reduced-motion). */
  reducedMotion?: boolean;
  /** Path to the official Akeera symbol (akeera-symbol-colour.png). */
  symbolSrc?: string;
};

const MONO = 'var(--flow-font-mono, "Roboto Mono", ui-monospace, monospace)';

export function FlowScene({ config, className, reducedMotion, symbolSrc = '/brand/akeera-symbol-colour.png' }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const L = useMemo(() => buildLayout(config), [config]);
  const ref = useRef<SVGSVGElement>(null);
  useFlowTimeline(ref, L, config, reducedMotion);

  const [a0, a1] = config.accent;
  const id = (s: string) => `${uid}-${s}`;
  const url = (s: string) => `url(#${id(s)})`;

  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      role="img"
      aria-label={config.description}
      style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={id('accent')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={a0} />
          <stop offset="1" stopColor={a1} />
        </linearGradient>
        <linearGradient id={id('floor')} gradientUnits="userSpaceOnUse" x1={L.floorRange.x1} y1="0" x2={L.floorRange.x2} y2="0">
          <stop offset="0" stopColor={a0} />
          <stop offset="1" stopColor={a1} />
        </linearGradient>
        <linearGradient id={id('core')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={AKEERA[0]} />
          <stop offset="1" stopColor={AKEERA[1]} />
        </linearGradient>
        <linearGradient id={id('railfade')} gradientUnits="userSpaceOnUse" x1={L.rail.x1} y1="0" x2={L.rail.x2} y2="0">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.55" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={id('railmask')} maskUnits="userSpaceOnUse" x="0" y="0" width={VIEW.w} height={VIEW.h}>
          <rect x={L.rail.x1 + 26} y="0" width={L.rail.x2 - L.rail.x1} height={VIEW.h} fill={url('railfade')} />
        </mask>
        <linearGradient id={id('infade')} gradientUnits="userSpaceOnUse" x1="-20" y1="0" x2="140" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id={id('inmask')} maskUnits="userSpaceOnUse" x="-40" y="0" width={VIEW.w} height={VIEW.h}>
          <rect x="-40" y="0" width={VIEW.w} height={VIEW.h} fill={url('infade')} />
        </mask>
      </defs>

      {/* ---------- inputs ---------- */}
      <g mask={url('inmask')}>
        <g fill="none" stroke={INK.curve} strokeWidth={1}>
          {L.curves.map((d, i) => (
            <path key={i} d={d} data-curve-path={i} />
          ))}
        </g>
        <g>
          {L.packets.map((p, i) => (
            <g key={i} data-packet={i} style={{ opacity: 0 }}>
              <rect x={-7} y={-4} width={14} height={8} rx={1.2} fill={INK.face} stroke={INK.stroke} strokeWidth={0.8} />
              {p.kind === 'doc' && (
                <path d="M-4.5,-1.3H3.5M-4.5,1.3H1.5" stroke={INK.strokeSoft} strokeWidth={0.8} />
              )}
              {p.kind === 'person' && <circle cx={0} cy={0} r={1.8} fill={INK.stroke} />}
            </g>
          ))}
        </g>
      </g>

      {/* ---------- core: Akeera OS ---------- */}
      <g>
        <path d={L.slab.right} fill={INK.face} stroke={INK.stroke} strokeWidth={0.8} />
        <g stroke={INK.strokeSoft} strokeWidth={0.5}>
          {L.slabLines.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <path d={L.slab.top} fill="#ECEEF2" stroke={INK.stroke} strokeWidth={0.8} />
        <g stroke="#DADDE3" strokeWidth={0.5}>
          {L.topLines.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <path d={L.slab.front} fill={INK.face} stroke="#3A404C" strokeWidth={1} />
        <g fill={INK.dot}>
          {L.dots.map((d, i) => (
            <rect key={i} x={d.x - 1.3} y={d.y - 1.3} width={2.6} height={2.6} opacity={d.shade} />
          ))}
        </g>
        <g data-core-dots>
          {L.coreDots.map((d, i) => (
            <rect key={i} x={d.x - 1.5} y={d.y - 1.5} width={3} height={3} fill={d.color} data-core-dot />
          ))}
        </g>
        <g>
          {L.sweepCols.map((col, c) => (
            <g key={c} data-sweep-col={c} style={{ opacity: 0 }}>
              {col.map((d, i) => (
                <rect key={i} x={d.x - 1.5} y={d.y - 1.5} width={3} height={3} fill={d.color} />
              ))}
            </g>
          ))}
        </g>
      </g>

      {/* ---------- hospital floor ---------- */}
      <g>
        <path d={L.floor.top} fill={INK.face} stroke={INK.stroke} strokeWidth={0.8} />
        <path d={L.floor.front} fill={INK.faceFront} stroke={INK.stroke} strokeWidth={0.8} />
        <path d={L.floor.right} fill={INK.faceSide} stroke={INK.stroke} strokeWidth={0.8} />
        <g fill={INK.stroke}>
          {L.floorTicks.map((p, i) => (
            <rect key={i} x={p.x - 0.5} y={p.y - 0.5} width={1} height={1} />
          ))}
        </g>
        {L.cells.map((cell) => (
          <g key={cell.key}>
            {cell.boxes.map((b, i) => {
              const faces = (
                <>
                  <path d={b.faces.front} fill={INK.faceFront} />
                  <path d={b.faces.right} fill={INK.faceSide} />
                  <path d={b.faces.top} fill={INK.face} />
                  {b.top && cell.zone && (
                    <path d={b.faces.top} fill={url('floor')} data-zone-glow={cell.zone} style={{ opacity: 0 }} />
                  )}
                  <path
                    d={`${b.faces.front}${b.faces.right}${b.faces.top}`}
                    fill="none"
                    stroke={INK.stroke}
                    strokeWidth={0.6}
                    strokeLinejoin="round"
                  />
                </>
              );
              return b.top && cell.zone ? (
                <g key={i} data-zone-top={cell.zone} opacity={b.fade}>
                  {faces}
                </g>
              ) : (
                <g key={i} opacity={b.fade}>
                  {faces}
                </g>
              );
            })}
          </g>
        ))}
      </g>

      {/* ---------- gate + outcome rail ---------- */}
      <g>
        <line x1={L.rail.x1} y1={L.rail.y} x2={L.rail.x2} y2={L.rail.y} stroke={INK.strokeSoft} strokeWidth={1} mask={url('railmask')} />
        <g mask={url('railmask')}>
          {Array.from({ length: 7 }, (_, i) => (
            <g key={i} data-rail-tile={i} transform={`translate(${L.gateCenter.x},${L.rail.y})`}>
              <g>
                <path d={L.tileShape.front} fill={INK.faceFront} />
                <path d={L.tileShape.right} fill={INK.faceSide} />
                <path d={L.tileShape.top} fill={INK.face} />
                <path d={`${L.tileShape.front}${L.tileShape.right}${L.tileShape.top}`} fill="none" stroke={INK.stroke} strokeWidth={0.7} />
              </g>
            </g>
          ))}
          {L.beats.map((_, bi) => (
            <g key={bi} data-out-tile={bi} transform={`translate(${L.gateCenter.x},${L.rail.y})`}>
              <g style={{ opacity: 0 }}>
                <path d={L.tileShape.front} fill={a1} />
                <path d={L.tileShape.right} fill={a1} opacity={0.8} />
                <path d={L.tileShape.top} fill={url('accent')} />
              </g>
            </g>
          ))}
        </g>
        <path d={L.gate} fill={INK.face} fillOpacity={0.85} stroke="#3A404C" strokeWidth={1} />
        <path d={L.gate} fill={url('accent')} data-gate-glow style={{ opacity: 0 }} />
      </g>

      {/* ---------- beats: arcs, tiles, tags ---------- */}
      {L.beats.map((b, bi) => (
        <g key={bi} data-beat={bi}>
          {b.arcs.map((d, j) => (
            <path key={j} d={d} data-arc={j} fill="none" stroke={url('accent')} strokeWidth={1.4} strokeLinecap="round" style={{ opacity: 0 }} />
          ))}
          {b.tiles.map((t, j) => (
            <line
              key={j}
              data-drop={j}
              x1={t.drop.x}
              y1={t.drop.y1}
              x2={t.drop.x}
              y2={t.drop.y1}
              stroke={a0}
              strokeWidth={1}
              strokeDasharray="2 3"
              style={{ opacity: 0 }}
            />
          ))}
          {b.tiles.map((t, j) => (
            <g key={j} data-tile={j} style={{ opacity: 0 }}>
              <path d={t.faces.front} fill={a1} />
              <path d={t.faces.right} fill={a1} opacity={0.75} />
              <path d={t.faces.top} fill={url('accent')} />
            </g>
          ))}
          {b.tiles.map((t, j) => (
            <text
              key={j}
              data-tag={j}
              x={t.tagPos.x}
              y={t.tagPos.y}
              fontFamily={MONO}
              fontSize={11}
              fill={INK.text}
              style={{ opacity: 0 }}
            >
              {t.tag}
            </text>
          ))}
          {b.arcs.map((_, j) => (
            <circle key={j} data-spark={j} r={3} fill="#fff" stroke={a1} strokeWidth={1.6} style={{ opacity: 0 }} />
          ))}
          <text
            data-outcome
            x={L.outcomePos.x}
            y={L.outcomePos.y}
            fontFamily={MONO}
            fontSize={12}
            fontWeight={500}
            fill={INK.text}
            style={{ opacity: 0 }}
          >
            → {b.outcome}
          </text>
        </g>
      ))}

      {/* ---------- labels ---------- */}
      <g fontFamily={MONO} fontSize={11} fill={INK.label}>
        <text x={L.labels.input.x} y={L.labels.y}>{config.labels.input}</text>
        <image href={symbolSrc} x={L.labels.core.x} y={L.labels.y - 11} width={13} height={13} />
        <text x={L.labels.core.x + 18} y={L.labels.y}>{config.labels.core}</text>
        <text x={L.labels.floor.x} y={L.labels.y}>{config.labels.floor}</text>
        <text x={L.labels.outcome.x} y={L.labels.y}>{config.labels.outcome}</text>
      </g>
    </svg>
  );
}
