import { arc, boxFaces, projector, type BoxFaces, type Pt } from '../iso';
import { rng } from '../random';
import { buildCore } from '../shared/core';
import { buildRoom, type Room } from '../shared/room';
import type { SceneConfig } from '../types';

/**
 * SWITCH ON: one hospital, before and after, in the same place.
 * Today it is paper on every desk, work tangled between departments and a queue
 * in the corridor. Then Akeera OS rises out of the floor in the middle of the
 * corridor, a wave crosses the floor, and every room changes as the wave reaches it.
 */
export const SWITCH_VIEW = { x0: 0, y0: 168, w: 1200, h: 284 };

const OX = 350;
const OY = 410;
const pr = projector(OX, OY);
const ROOM_D = 80;
const CORR = 96;
const GAP = 18;
const CORE = { w: 56, d: 50, h: 104 };

const ptStr = (p: Pt) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
const pathOf = (pts: Pt[]) => {
  const keep = pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) > 0.5);
  return 'M' + keep.map(ptStr).join('L');
};

/** A circle on the floor (z = 0), projected: the oblique view turns it into a sheared ellipse. */
const floorCircle = (cx: number, cy: number, r: number) => {
  const pts: Pt[] = [];
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * Math.PI * 2;
    pts.push(pr(cx + r * Math.cos(a), cy + r * Math.sin(a), 0));
  }
  return 'M' + pts.map(ptStr).join('L') + 'Z';
};

export type SwitchRoom = {
  zone: string;
  label: string;
  row: 'back' | 'front';
  cx: number;
  room: Room;
  papers: BoxFaces[];
  /** 0 → 1: when the wave reaches this room */
  reach: number;
};

export function buildSwitch(cfg: SceneConfig) {
  const rand = rng(cfg.seed + 911);
  const n = cfg.zones.length;
  const cols = Math.ceil(n / 2);
  const w = cols >= 3 ? 124 : 190;
  const width = cols * w + (cols - 1) * GAP;
  const depth = 2 * ROOM_D + CORR;
  const corrY = ROOM_D + CORR / 2;
  const mid = width / 2;
  const R = Math.hypot(mid + 30, depth / 2 + 30);

  const rooms: SwitchRoom[] = cfg.zones.map((z, i) => {
    const row: 'back' | 'front' = i < cols ? 'back' : 'front';
    const c = row === 'back' ? i : i - cols;
    const x = c * (w + GAP);
    const y = row === 'back' ? ROOM_D + CORR : 0;
    const o = { x, y, w, d: ROOM_D };
    const opts = { backWall: row === 'back', labelOffset: row === 'back' ? 8 : 11 };
    const paper = buildRoom(pr, o, 'paper', rand, opts);
    const room = buildRoom(pr, o, 'screen', rand, opts);
    const reach = Math.hypot(x + w / 2 - mid, y + ROOM_D / 2 - corrY) / R;
    // every room's name sits in the same place: on its floor, at the front-right corner
    // (right-aligned), the one spot clear of desk, staff, chairs, queue and core in every room
    room.labelAt = pr(x + w - 6, y + 5, 2);
    return { zone: z.id, label: z.label, row, cx: x + w / 2, room, papers: paper.papers, reach };
  });
  rooms.sort((a, b) => (a.row === b.row ? a.cx - b.cx : a.row === 'back' ? -1 : 1));
  const byZone = Object.fromEntries(rooms.map((r) => [r.zone, r]));

  const floor = boxFaces(pr, -16, -18, -4, width + 32, depth + 30, 4);

  /* ---- Akeera OS, in the middle of the corridor ---- */
  const cx0 = mid - CORE.w / 2;
  const cy0 = corrY - CORE.d / 2;
  const core = buildCore(pr, { x: cx0, y: cy0, z: 0, w: CORE.w, d: CORE.d, h: CORE.h }, rand, { cols: 6, rows: 15 });
  const coreBase = pr(mid, corrY, 0);
  const coreFrontMid = pr(mid, cy0, CORE.h * 0.62);
  const baseGlow = floorCircle(mid, corrY, 62);

  /* ---- today: tangle between desks ---- */
  const lift = (r: SwitchRoom, z = 26) => pr(r.room.deskPoint.x, r.room.deskPoint.y, z);
  const tangles: string[] = [];
  for (let k = 0; k < 12; k++) {
    const a = rooms[Math.floor(rand() * rooms.length)];
    let b = rooms[Math.floor(rand() * rooms.length)];
    if (b === a) b = rooms[(rooms.indexOf(a) + 1) % rooms.length];
    const pa = lift(a);
    const pb = lift(b);
    const c1 = { x: pa.x + (rand() - 0.3) * 220, y: pa.y - 40 - rand() * 90 };
    const c2 = { x: pb.x + (rand() - 0.7) * 220, y: pb.y - 20 - rand() * 100 };
    tangles.push(`M${ptStr(pa)}C${ptStr(c1)} ${ptStr(c2)} ${ptStr(pb)}`);
  }
  const tanglePackets = Array.from({ length: 14 }, (_, i) => ({ path: i % tangles.length, dur: 2.6 + rand() * 2.4, offset: rand() }));

  /* ---- today: a queue in the corridor, left of where the core will rise ---- */
  const queue: Pt[] = [];
  for (let x = 10; x < cx0 - 14; x += 15) queue.push(pr(x, ROOM_D + 26 + (rand() - 0.5) * 6, 0));

  /* ---- switch: each room's paper is pulled into the core ---- */
  const absorb = rooms.map((r) =>
    [0, 1, 2].map((k) => arc(pr(r.room.deskPoint.x + (k - 1) * 12, r.room.deskPoint.y, 24), coreFrontMid, 40 + k * 22)),
  );

  /* ---- with Akeera OS: one corridor line, a branch into every room ---- */
  const onBus = (x: number) => pr(x, corrY, 2);
  const busL = pathOf([onBus(cx0), onBus(-14)]);
  const busR = pathOf([onBus(cx0 + CORE.w), onBus(width + 14)]);
  /** Where a room's branch leaves the corridor (beside the core for the middle column). */
  const branchFoot = (r: SwitchRoom) =>
    Math.abs(r.cx - mid) < CORE.w ? pr(r.cx, r.row === 'back' ? corrY + CORE.d / 2 : corrY - CORE.d / 2, 2) : onBus(r.cx);
  const coreExit = (r: SwitchRoom) =>
    Math.abs(r.cx - mid) < CORE.w ? branchFoot(r) : onBus(r.cx < mid ? cx0 : cx0 + CORE.w);
  const branches = rooms.map((r) => ({
    zone: r.zone,
    d: pathOf([branchFoot(r), pr(r.cx, r.row === 'back' ? ROOM_D + CORR + 4 : ROOM_D - 4, 2)]),
  }));
  const deskTop = (r: SwitchRoom) => pr(r.room.deskPoint.x, r.room.deskPoint.y, r.room.deskPoint.z + 2);

  /* ---- outcomes column ---- */
  const OUT = { x: 990, y: 232, step: 30 };

  const beats = cfg.beats.map((b, bi) => {
    let prev: SwitchRoom | null = null;
    const hops: string[] = [];
    const chips: { zone: string; at: Pt; text: string }[] = [];
    b.steps.forEach((s) => {
      const r = byZone[s.zone];
      if (!r) throw new Error(`Scene "${cfg.id}": unknown zone "${s.zone}"`);
      const pts: Pt[] = prev ? [deskTop(prev), branchFoot(prev), branchFoot(r)] : [coreExit(r), branchFoot(r)];
      pts.push(deskTop(r));
      hops.push(pathOf(pts));
      chips.push({ zone: s.zone, at: pr(r.room.deskPoint.x, r.room.deskPoint.y, r.room.deskPoint.z + 40), text: s.tag });
      prev = r;
    });
    const last = prev as unknown as SwitchRoom;
    const slot = { x: OUT.x, y: OUT.y + bi * OUT.step };
    return { hops, chips, fly: arc(deskTop(last), { x: slot.x - 4, y: slot.y - 4 }, 50), slot, outcome: b.outcome };
  });

  const TILE = { w: 20, d: 10, h: 3 };
  return {
    view: SWITCH_VIEW,
    rooms,
    floor,
    floorRange: { x1: pr(-16, 0, 0).x, x2: pr(width + 16, depth, 0).x },
    core,
    coreBase,
    coreTopY: pr(mid, cy0, CORE.h).y,
    baseGlow,
    tangles,
    tanglePackets,
    queue,
    absorb,
    busL,
    busR,
    branches,
    beats,
    out: OUT,
    tileShape: boxFaces(projector(0, 0), -TILE.w / 2, -TILE.d / 2, 0, TILE.w, TILE.d, TILE.h),
  };
}
