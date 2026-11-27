import { boxFaces, projector, type Pt } from '../iso';
import { rng } from '../random';
import { buildCore } from '../shared/core';
import { buildRoom, type Room } from '../shared/room';
import type { SceneConfig } from '../types';

/**
 * SPLIT: the same hospital twice. Left ("today"): paper on every desk and work
 * tangled between departments. Centre: Akeera OS. Right: every desk on a screen,
 * every department on one clean corridor; the story beats run here.
 */
export const SPLIT_VIEW = { w: 1400, h: 414, y0: 118 };

const prL = projector(24, 362);
const prR = projector(790, 362);
const ROOM_D = 80;
const CORR = 40;
const ptStr = (p: Pt) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
const pathOf = (pts: Pt[]) => 'M' + pts.map(ptStr).join('L');

type Placed = { zone: string; label: string; room: Room; row: 'back' | 'front'; cx: number };

function placeRooms(pr: typeof prL, cfg: SceneConfig, kind: 'screen' | 'paper', rand: () => number) {
  const n = cfg.zones.length;
  const cols = Math.ceil(n / 2);
  const gap = 18;
  const w = cols >= 3 ? 120 : 186;
  const width = cols * w + (cols - 1) * gap;
  const rooms: Placed[] = cfg.zones.map((z, i) => {
    const row: 'back' | 'front' = i < cols ? 'back' : 'front';
    const c = row === 'back' ? i : i - cols;
    const x = c * (w + gap);
    const y = row === 'back' ? ROOM_D + CORR : 0;
    return {
      zone: z.id,
      label: z.label,
      row,
      cx: x + w / 2,
      room: buildRoom(pr, { x, y, w, d: ROOM_D }, kind, rand, { backWall: row === 'back', labelOffset: row === 'back' ? 8 : 11 }),
    };
  });
  // draw order: back row first, then front row, each left → right
  rooms.sort((a, b) => (a.row === b.row ? a.cx - b.cx : a.row === 'back' ? -1 : 1));
  const depth = 2 * ROOM_D + CORR;
  const floor = boxFaces(pr, -16, -18, -4, width + 32, depth + 30, 4);
  return { rooms, floor, width, depth };
}

export function buildSplit(cfg: SceneConfig) {
  const rand = rng(cfg.seed + 404);
  const left = placeRooms(prL, cfg, 'paper', rand);
  const right = placeRooms(prR, cfg, 'screen', rand);
  const corrY = ROOM_D + CORR / 2;

  /* ---- left: tangle ---- */
  const lc = (r: Placed) => {
    const p = r.room.deskPoint;
    return prL(p.x, p.y, 26);
  };
  const tangles: string[] = [];
  const L = left.rooms;
  for (let k = 0; k < 14; k++) {
    const a = L[Math.floor(rand() * L.length)];
    let b = L[Math.floor(rand() * L.length)];
    if (b === a) b = L[(L.indexOf(a) + 1) % L.length];
    const pa = lc(a);
    const pb = lc(b);
    const c1 = { x: pa.x + (rand() - 0.3) * 260, y: pa.y - 40 - rand() * 120 };
    const c2 = { x: pb.x + (rand() - 0.7) * 260, y: pb.y - 20 - rand() * 130 };
    tangles.push(`M${ptStr(pa)}C${ptStr(c1)} ${ptStr(c2)} ${ptStr(pb)}`);
  }
  const tanglePackets = Array.from({ length: 16 }, (_, i) => ({ path: i % tangles.length, dur: 3 + rand() * 3, offset: rand() }));

  /* ---- centre: Akeera OS ---- */
  const CORE = { x: -182, y: corrY - 30, w: 64, d: 60, h: 180 };
  const core = buildCore(prR, { x: CORE.x, y: CORE.y, z: 0, w: CORE.w, d: CORE.d, h: CORE.h }, rand, { cols: 6, rows: 21 });
  const coreFront = prR(CORE.x, CORE.y, 0);
  // feeds from the tangle into the core
  const feeds: string[] = [];
  L.forEach((r, i) => {
    const pa = lc(r);
    const end = { x: coreFront.x, y: coreFront.y - 40 - i * 18 };
    feeds.push(`M${ptStr(pa)}C${ptStr({ x: pa.x + 120, y: pa.y - 70 })} ${ptStr({ x: end.x - 90, y: end.y })} ${ptStr(end)}`);
  });
  const feedPackets = Array.from({ length: 10 }, (_, i) => ({ path: i % feeds.length, dur: 3.5 + rand() * 2.5, offset: rand() }));

  /* ---- right: corridor bus + branches ---- */
  const busStart = prR(CORE.x + CORE.w, corrY, 2);
  const busEnd = prR(right.width + 16, corrY, 2);
  const bus = `M${ptStr(busStart)}L${ptStr({ x: SPLIT_VIEW.w + 20, y: busEnd.y })}`;
  // short branch from the corridor into each room
  const branches = right.rooms.map((r) => ({
    zone: r.zone,
    d: pathOf([prR(r.cx, corrY, 2), prR(r.cx, r.row === 'back' ? ROOM_D + CORR + 4 : ROOM_D - 4, 2)]),
  }));
  const byZone = Object.fromEntries(right.rooms.map((r) => [r.zone, r]));
  const deskTop = (r: Placed) => prR(r.room.deskPoint.x, r.room.deskPoint.y, r.room.deskPoint.z + 2);
  const onBus = (x: number) => prR(x, corrY, 2);

  const beats = cfg.beats.map((b) => {
    let prev: Placed | null = null;
    const hops: string[] = [];
    const tags: { zone: string; pos: Pt; text: string }[] = [];
    b.steps.forEach((s) => {
      const r = byZone[s.zone];
      if (!r) throw new Error(`Scene "${cfg.id}": unknown zone "${s.zone}"`);
      const pts: Pt[] = prev ? [deskTop(prev), onBus(prev.cx)] : [busStart];
      pts.push(onBus(r.cx), deskTop(r));
      hops.push(pathOf(pts));
      const la = r.room.labelAt;
      tags.push({ zone: s.zone, pos: { x: la.x + r.label.length * 6.4 + 4, y: la.y + 4 }, text: `· ${s.tag}` });
      prev = r;
    });
    const last = prev as unknown as Placed;
    const exitPath = pathOf([deskTop(last), onBus(last.cx), { x: SPLIT_VIEW.w + 30, y: busEnd.y }]);
    return { hops, tags, exitPath, outcome: b.outcome };
  });

  const TILE = { w: 22, d: 11, h: 3 };
  return {
    view: SPLIT_VIEW,
    left,
    right,
    tangles,
    tanglePackets,
    feeds,
    feedPackets,
    core,
    bus,
    busEnd,
    branches,
    beats,
    tileShape: boxFaces(projector(0, 0), -TILE.w / 2, -TILE.d / 2, 0, TILE.w, TILE.d, TILE.h),
    floorRange: { x1: prR(0, 0, 0).x, x2: prR(right.width, right.depth, 0).x },
    outcomePos: { x: SPLIT_VIEW.w - 6, y: busEnd.y - 30 },
    labels: { y: 404, left: prL(-16, 0, 0).x, core: coreFront.x - 6, right: prR(-16, 0, 0).x + 10, outcome: busEnd.x + 8 },
  };
}
