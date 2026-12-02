import { boxFaces, projector, type BoxFaces, type Pt } from '../iso';
import { rng } from '../random';
import type { SceneConfig } from '../types';

/**
 * ONE DESK: a single front desk, close up.
 * Today: paper piling up, a register, files, a ringing phone, sheets in the air.
 * Then a screen with Akeera on it drops onto the desk, the paper folds into it,
 * and the rest of the clutter goes with it: a clear desk.
 */
export const DESK_VIEW = { x0: 0, y0: 130, w: 1200, h: 400 };

const OX = 470;
const OY = 498;
/** The desk is drawn in its own units and scaled up as one: a close-up. */
const S = 1.45;
const base = projector(OX, OY);
const pr = (x: number, y: number, z: number) => base(x * S, y * S, z * S);
const W = 330;
const D = 150;
const TZ = 78; // desk top

const ptStr = (p: Pt) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;

/** A piece of clutter: its faces, and the screen point at the middle of its top (where it flies from). */
export type Piece = { faces: BoxFaces[]; at: Pt; y: number; x: number; kind: 'sheet' | 'thing' };

export function buildDesk(cfg: SceneConfig) {
  const rand = rng(cfg.seed + 1307);
  const floor = boxFaces(pr, -36, -30, -4, W + 72, D + 66, 4);
  // a lip under the top, so the desk reads as a desk and not a crate
  const top = boxFaces(pr, -6, -6, TZ - 8, W + 12, D + 12, 8);
  const body = boxFaces(pr, 10, 10, 0, W - 20, D - 10, TZ - 8);

  const box = (x: number, y: number, z: number, w: number, d: number, h: number) => boxFaces(pr, x, y, z, w, d, h);
  const mid = (x: number, y: number, z: number, w: number, d: number) => pr(x + w / 2, y + d / 2, z);

  /* ---------------- today: clutter ---------------- */
  const pieces: Piece[] = [];
  // paper stacks, every sheet its own piece so they can fly one by one
  const stacks = [
    { x: 16, y: 98, w: 48, d: 36, n: 12 },
    { x: 92, y: 106, w: 48, d: 34, n: 9 },
    { x: 172, y: 96, w: 44, d: 34, n: 14 },
    { x: 54, y: 30, w: 46, d: 34, n: 7 },
  ];
  stacks.forEach((s) => {
    for (let k = 0; k < s.n; k++) {
      const jx = (rand() - 0.5) * 3;
      const jy = (rand() - 0.5) * 2.4;
      const z = TZ + k * 1.8;
      pieces.push({ faces: [box(s.x + jx, s.y + jy, z, s.w, s.d, 1.2)], at: mid(s.x, s.y, z, s.w, s.d), y: s.y, x: s.x, kind: 'sheet' });
    }
  });
  // loose sheets, one hanging over the front edge
  [
    [120, 64],
    [236, 66],
    [12, 50],
    [196, -8],
    [292, 40],
  ].forEach(([x, y]) => pieces.push({ faces: [box(x, y, TZ, 36, 26, 0.8)], at: mid(x, y, TZ, 36, 26), y, x, kind: 'sheet' }));
  // the register
  pieces.push({
    faces: [box(128, 14, TZ, 66, 44, 10), box(130, 16, TZ + 10, 31, 40, 1.2), box(163, 16, TZ + 10, 29, 40, 1.2)],
    at: mid(128, 14, TZ + 10, 66, 44),
    y: 14,
    x: 128,
    kind: 'thing',
  });
  // files
  pieces.push({ faces: [box(234, 22, TZ, 62, 40, 4), box(238, 25, TZ + 4, 60, 38, 4), box(232, 27, TZ + 8, 62, 40, 4)], at: mid(234, 22, TZ + 12, 62, 40), y: 22, x: 234, kind: 'thing' });
  // pen cup
  pieces.push({ faces: [box(302, 118, TZ, 14, 14, 24)], at: mid(302, 118, TZ + 24, 14, 14), y: 118, x: 302, kind: 'thing' });
  // far to near, left to right: a nearer piece covers a farther one
  pieces.sort((a, b) => (a.y === b.y ? a.x - b.x : b.y - a.y));

  // the phone stays separate: it rings
  const phone = { base: box(248, 98, TZ, 46, 32, 9), handset: box(250, 112, TZ + 9, 42, 11, 7), at: mid(248, 98, TZ + 12, 46, 32) };
  const hs = pr(250, 117, TZ + 14);
  const rings = [10, 17].map((r) => `M${ptStr({ x: hs.x - r * 0.5, y: hs.y - r })}Q${ptStr({ x: hs.x - r * 1.1, y: hs.y })} ${ptStr({ x: hs.x - r * 0.5, y: hs.y + r * 0.7 })}`);

  // sheets in the air, looping over the desk
  const loops = [0, 1, 2, 3].map((i) => {
    const c = pr(50 + i * 80, 70 + (i % 2) * 30, TZ + 70 + (i % 2) * 26);
    const rx = 40 + rand() * 30;
    const ry = 14 + rand() * 10;
    return `M${c.x - rx},${c.y}a${rx},${ry} 0 1,${i % 2} ${rx * 2},0a${rx},${ry} 0 1,${i % 2} ${-rx * 2},0`;
  });

  /* ---------------- with Akeera OS: one screen ---------------- */
  const M = { x: 102, w: 136, y: 108, z0: TZ + 14, h: 74 };
  const monitor = {
    plate: box(142, 98, TZ, 56, 22, 2),
    stand: box(162, 106, TZ + 2, 16, 8, 14),
    screen: box(M.x, M.y, M.z0, M.w, 6, M.h),
  };
  const faceL = pr(M.x, M.y, 0).x;
  const faceR = pr(M.x + M.w, M.y, 0).x;
  const faceTop = pr(M.x, M.y, M.z0 + M.h).y;
  const faceBot = pr(M.x, M.y, M.z0).y;
  const inset = 6;
  const glass = { x: faceL + inset, y: faceTop + inset, w: faceR - faceL - 2 * inset, h: faceBot - faceTop - 2 * inset };
  const target = { x: glass.x + glass.w / 2, y: glass.y + glass.h / 2 };
  const keyboard = box(104, 34, TZ, 126, 34, 3);

  // where Akeera OS lands, and the glow on the desk top
  const land = pr(170, 70, TZ);
  const deskTop = top.top;

  // live features around the screen (the first seven tags of the scene), popping left, right, left…
  const tags = [...new Set(cfg.beats.flatMap((b) => b.steps.map((s) => s.tag)))].slice(0, 7);
  const chipSpots = [
    { x: faceL - 30, y: faceTop - 6, side: 'l' as const },
    { x: faceR + 30, y: faceTop - 2, side: 'r' as const },
    { x: faceL - 48, y: faceTop + 28, side: 'l' as const },
    { x: faceR + 48, y: faceTop + 40, side: 'r' as const },
    { x: faceL - 48, y: faceTop + 62, side: 'l' as const },
    { x: faceR + 30, y: faceTop + 82, side: 'r' as const },
    { x: faceL - 30, y: faceTop + 96, side: 'l' as const },
  ];
  const chips = tags.map((text, i) => {
    const s = chipSpots[i];
    // the wire leaves the screen's edge level with the pill, kept on the glass
    const edge = { x: s.side === 'l' ? glass.x : glass.x + glass.w, y: Math.min(Math.max(s.y, glass.y + 4), glass.y + glass.h - 4) };
    return { text, ...s, wire: `M${ptStr(edge)}L${ptStr({ x: s.x, y: s.y })}` };
  });

  return {
    view: DESK_VIEW,
    floor,
    top,
    body,
    deskTop,
    pieces,
    phone,
    rings,
    loops,
    monitor,
    glass,
    target,
    keyboard,
    land,
    chips,
    floorRange: { x1: pr(0, 0, 0).x, x2: pr(W, D, 0).x },
  };
}
