import type { BoxFaces, Pt } from '../iso';
import type { Room } from './room';
import { INK } from '../theme';
import type { CoreGeom } from './core';

export const MONO = 'var(--flow-font-mono, "Roboto Mono", ui-monospace, monospace)';

/** Akeera OS block. Exposes data-core-dot / data-sweep-col for the shared animations. */
export function CoreBlock({ core }: { core: CoreGeom }) {
  return (
    <g>
      <path d={core.faces.right} fill={INK.face} stroke={INK.stroke} strokeWidth={0.8} />
      <g stroke={INK.strokeSoft} strokeWidth={0.5}>
        {core.side.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <path d={core.faces.top} fill="#ECEEF2" stroke={INK.stroke} strokeWidth={0.8} />
      <g stroke="#DADDE3" strokeWidth={0.5}>
        {core.top.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <path d={core.faces.front} fill={INK.face} stroke="#3A404C" strokeWidth={1} />
      <g fill={INK.dot}>
        {core.dots.map((d, i) => (
          <rect key={i} x={d.x - 1.3} y={d.y - 1.3} width={2.6} height={2.6} opacity={d.shade} />
        ))}
      </g>
      <g>
        {core.coreDots.map((d, i) => (
          <rect key={i} x={d.x - 1.5} y={d.y - 1.5} width={3} height={3} fill={d.color} data-core-dot />
        ))}
      </g>
      <g>
        {core.sweepCols.map((col, c) => (
          <g key={c} data-sweep-col={c} style={{ opacity: 0 }}>
            {col.map((d, i) => (
              <rect key={i} x={d.x - 1.5} y={d.y - 1.5} width={3} height={3} fill={d.color} />
            ))}
          </g>
        ))}
      </g>
    </g>
  );
}

/** Neutral line-art box. */
export function Box({ faces, opacity = 1 }: { faces: BoxFaces; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <path d={faces.front} fill={INK.faceFront} />
      <path d={faces.right} fill={INK.faceSide} />
      <path d={faces.top} fill={INK.face} />
      <path d={`${faces.front}${faces.right}${faces.top}`} fill="none" stroke={INK.stroke} strokeWidth={0.6} strokeLinejoin="round" />
    </g>
  );
}

/** A department block whose top lights up (data-zone-glow) and lifts (data-zone-top). */
export function ZoneBox({ faces, zone, glowFill, opacity = 1 }: { faces: BoxFaces; zone: string; glowFill: string; opacity?: number }) {
  return (
    <g data-zone-top={zone} opacity={opacity}>
      <path d={faces.front} fill={INK.faceFront} />
      <path d={faces.right} fill={INK.faceSide} />
      <path d={faces.top} fill={INK.face} />
      <path d={faces.top} fill={glowFill} data-zone-glow={zone} style={{ opacity: 0 }} />
      <path d={`${faces.front}${faces.right}${faces.top}`} fill="none" stroke={INK.stroke} strokeWidth={0.6} strokeLinejoin="round" />
    </g>
  );
}

/** Flat coloured data tile (the "processed" token). */
export function Tile({ faces, a1, fill }: { faces: BoxFaces; a1: string; fill: string }) {
  return (
    <>
      <path d={faces.front} fill={a1} />
      <path d={faces.right} fill={a1} opacity={0.75} />
      <path d={faces.top} fill={fill} />
    </>
  );
}

/** Input packet (grey card) — doc / person / plain. */
export function PacketCard({ kind }: { kind: 'doc' | 'person' | 'plain' }) {
  return (
    <>
      <rect x={-7} y={-4} width={14} height={8} rx={1.2} fill={INK.face} stroke={INK.stroke} strokeWidth={0.8} />
      {kind === 'doc' && <path d="M-4.5,-1.3H3.5M-4.5,1.3H1.5" stroke={INK.strokeSoft} strokeWidth={0.8} />}
      {kind === 'person' && <circle cx={0} cy={0} r={1.8} fill={INK.stroke} />}
    </>
  );
}

/** Small person glyph, feet at (0,0). Parts tagged data-body so they can be recoloured. */
export function PersonGlyph({ fill = INK.face, stroke = INK.stroke }: { fill?: string; stroke?: string }) {
  return (
    <>
      <rect data-body x={-4} y={-14} width={8} height={14} rx={3.8} fill={fill} stroke={stroke} strokeWidth={0.9} />
      <circle data-body cx={0} cy={-18} r={3.4} fill={fill} stroke={stroke} strokeWidth={0.9} />
    </>
  );
}

export function Person({ p, fill, stroke }: { p: Pt; fill?: string; stroke?: string }) {
  return (
    <g transform={`translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`}>
      <PersonGlyph fill={fill} stroke={stroke} />
    </g>
  );
}

/** Detailed room (see shared/room.ts). Floor + desk tops glow with the zone. */
export function RoomView({ room, zone, glowFill }: { room: Room; zone?: string; glowFill: string }) {
  return (
    <g>
      <path d={room.floor.top} fill={INK.face} stroke={INK.stroke} strokeWidth={0.6} />
      <path d={room.floor.front} fill={INK.faceFront} stroke={INK.stroke} strokeWidth={0.6} />
      <path d={room.floor.right} fill={INK.faceSide} stroke={INK.stroke} strokeWidth={0.6} />
      {zone && <path d={room.floor.top} fill={glowFill} fillOpacity={0.22} data-zone-glow={zone} style={{ opacity: 0 }} />}
      {room.walls.map((w, i) => (
        <Box key={i} faces={w} />
      ))}
      <Person p={room.staff} />
      <g data-zone-top={zone}>
        <Box faces={room.desk} />
        {zone && <path d={room.desk.top} fill={glowFill} data-zone-glow={zone} style={{ opacity: 0 }} />}
        {room.screen && (
          <g>
            <path d={room.screen.front} fill="#3A404C" />
            <path d={room.screen.right} fill={INK.stroke} />
            <path d={room.screen.top} fill={INK.stroke} />
            {zone && <path d={room.screen.front} fill={glowFill} data-zone-glow={zone} style={{ opacity: 0 }} />}
          </g>
        )}
        {room.papers.map((p, i) => (
          <Box key={i} faces={p} />
        ))}
      </g>
      {room.chairs.map((c, i) => (
        <Box key={i} faces={c} />
      ))}
    </g>
  );
}

export function Spark({ a1 }: { a1: string }) {
  return <circle data-spark r={3} fill="#fff" stroke={a1} strokeWidth={1.6} style={{ opacity: 0 }} />;
}

/** Shared gradient + fade defs. Ids are prefixed with uid. */
export function Defs({
  uid,
  accent,
  floorRange,
  fadeRight,
  fadeLeft,
  view,
}: {
  uid: string;
  accent: readonly [string, string];
  floorRange: { x1: number; x2: number };
  fadeRight: { x1: number; x2: number };
  fadeLeft: { x1: number; x2: number };
  view: { w: number; h: number };
}) {
  const [a0, a1] = accent;
  return (
    <defs>
      <linearGradient id={`${uid}-accent`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={a0} />
        <stop offset="1" stopColor={a1} />
      </linearGradient>
      <linearGradient id={`${uid}-floor`} gradientUnits="userSpaceOnUse" x1={floorRange.x1} y1="0" x2={floorRange.x2} y2="0">
        <stop offset="0" stopColor={a0} />
        <stop offset="1" stopColor={a1} />
      </linearGradient>
      <linearGradient id={`${uid}-rfade`} gradientUnits="userSpaceOnUse" x1={fadeRight.x1} y1="0" x2={fadeRight.x2} y2="0">
        <stop offset="0" stopColor="#fff" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <mask id={`${uid}-rmask`} maskUnits="userSpaceOnUse" x="-50" y="-50" width={view.w + 100} height={view.h + 100}>
        <rect x="-50" y="-50" width={view.w + 100} height={view.h + 100} fill={`url(#${uid}-rfade)`} />
      </mask>
      <linearGradient id={`${uid}-lfade`} gradientUnits="userSpaceOnUse" x1={fadeLeft.x1} y1="0" x2={fadeLeft.x2} y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#fff" />
      </linearGradient>
      <mask id={`${uid}-lmask`} maskUnits="userSpaceOnUse" x="-50" y="-50" width={view.w + 100} height={view.h + 100}>
        <rect x="-50" y="-50" width={view.w + 100} height={view.h + 100} fill={`url(#${uid}-lfade)`} />
      </mask>
    </defs>
  );
}
