import { arc, boxFaces, line, projector, type BoxFaces, type Pt } from '../iso';
import { rng } from '../random';
import { buildCore } from '../shared/core';
import type { SceneConfig } from '../types';

/**
 * BUILDING: an exploded view of the hospital — one floor per department — with
 * Akeera OS as the spine running through every floor. Work enters the spine,
 * rides up to the right floor, lands in a room, and leaves through the gate.
 */
export const BUILDING_VIEW = { w: 1400, h: 570 };

const pr = projector(500, 520);
const PLATE = { w: 400, d: 124, h: 5 };
const ROOM = { n: 5, w: 60, gap: 15, x0: 22, y: 48, d: 56 };
const CORR_Y = 22;
const SPINE = { x: -92, y: 0, w: 44, d: 44 };
const SPINE_C = { x: SPINE.x + SPINE.w / 2, y: SPINE.y + SPINE.d / 2 };
const TILE = { w: 26, d: 13, h: 4 };

const ptStr = (p: Pt) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export type Floor = {
  zone: string;
  label: string;
  z: number;
  plate: BoxFaces;
  corridor: string;
  bridge: [string, string];
  rooms: { faces: BoxFaces; cx: number; cy: number; top: number }[];
  labelPos: Pt;
};

export function buildBuilding(cfg: SceneConfig) {
  const rand = rng(cfg.seed + 202);
  const n = cfg.zones.length;
  const S = n > 4 ? 64 : 84;
  const spineH = (n - 1) * S + 72;

  const floors: Floor[] = cfg.zones.map((zn, i) => {
    const z = i * S;
    const rooms = Array.from({ length: ROOM.n }, (_, r) => {
      const h = 10 + Math.round(rand() * 14);
      const x = ROOM.x0 + r * (ROOM.w + ROOM.gap);
      return {
        faces: boxFaces(pr, x, ROOM.y, z + PLATE.h, ROOM.w, ROOM.d, h),
        cx: x + ROOM.w / 2,
        cy: ROOM.y + ROOM.d / 2,
        top: z + PLATE.h + h,
      };
    });
    const label = pr(PLATE.w + 14, PLATE.d * 0.5, z);
    return {
      zone: zn.id,
      label: zn.label,
      z,
      plate: boxFaces(pr, 0, 0, z, PLATE.w, PLATE.d, PLATE.h),
      corridor: line(pr(8, CORR_Y, z + PLATE.h), pr(PLATE.w - 8, CORR_Y, z + PLATE.h)),
      bridge: [
        line(pr(SPINE.x + SPINE.w, CORR_Y - 5, z + PLATE.h), pr(0, CORR_Y - 5, z + PLATE.h)),
        line(pr(SPINE.x + SPINE.w, CORR_Y + 5, z + PLATE.h), pr(0, CORR_Y + 5, z + PLATE.h)),
      ],
      rooms,
      labelPos: { x: label.x, y: label.y + 4 },
    };
  });
  const byZone = Object.fromEntries(floors.map((f) => [f.zone, f]));

  const core = buildCore(pr, { x: SPINE.x, y: SPINE.y, z: 0, w: SPINE.w, d: SPINE.d, h: spineH }, rand, {
    cols: 5,
    rows: Math.round(spineH / 9.5),
    margin: 6,
  });

  /* gate + rail on the right, at mid height */
  const prG = projector(1188, 330);
  const g = (y: number, z: number) => prG(0, y, z);
  const gate = `M${ptStr(g(0, 0))}L${ptStr(g(46, 0))}L${ptStr(g(46, 76))}L${ptStr(g(0, 76))}Z`;
  const gateCenter = g(23, 38);
  const exitPath = `M${ptStr(gateCenter)}L${ptStr({ x: BUILDING_VIEW.w + 30, y: gateCenter.y })}`;

  /* hop paths: (room →) spine → floor → room */
  const sp = (z: number) => pr(SPINE_C.x, SPINE_C.y, z + PLATE.h);
  type Spot = { f: Floor; room: Floor['rooms'][number] };
  const hop = (from: Spot | null, to: Spot) => {
    const pts: Pt[] = [];
    if (from) {
      pts.push(
        pr(from.room.cx, from.room.cy, from.room.top),
        pr(from.room.cx, CORR_Y, from.f.z + PLATE.h),
        pr(0, CORR_Y, from.f.z + PLATE.h),
        sp(from.f.z),
      );
    } else {
      pts.push(sp(-12));
    }
    pts.push(sp(to.f.z), pr(0, CORR_Y, to.f.z + PLATE.h), pr(to.room.cx, CORR_Y, to.f.z + PLATE.h), pr(to.room.cx, to.room.cy, to.room.top));
    return 'M' + pts.map(ptStr).join('L');
  };

  const beats = cfg.beats.map((b, bi) => {
    let prev: Spot | null = null;
    const hops: string[] = [];
    const tags: { pos: Pt; text: string; zone: string }[] = [];
    b.steps.forEach((s) => {
      const f = byZone[s.zone];
      if (!f) throw new Error(`Scene "${cfg.id}": unknown zone "${s.zone}"`);
      const room = f.rooms[(hash(s.tag) + bi) % ROOM.n];
      const spot = { f, room };
      hops.push(hop(prev, spot));
      tags.push({ pos: { x: f.labelPos.x + f.label.length * 6.7 + 4, y: f.labelPos.y }, text: `· ${s.tag}`, zone: s.zone });
      prev = spot;
    });
    const last = prev as unknown as Spot;
    const exitArc = arc(pr(last.room.cx, last.room.cy, last.room.top), gateCenter, 30, 0.35, 0.8);
    return { hops, tags, exitArc, outcome: b.outcome };
  });

  /* inputs → spine */
  const spineFront = pr(SPINE.x, SPINE.y, 0);
  const N = 14;
  const paths: string[] = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const y0 = 70 + t * 470 + (rand() - 0.5) * 18;
    const y1 = spineFront.y - 150 + t * 130;
    const bend = 130 + rand() * 50;
    paths.push(`M-20,${y0.toFixed(1)}C${bend.toFixed(1)},${y0.toFixed(1)} ${(spineFront.x - 140).toFixed(1)},${y1.toFixed(1)} ${spineFront.x.toFixed(1)},${y1.toFixed(1)}`);
  }
  const packets = Array.from({ length: 22 }, (_, i) => {
    const k = rand();
    return {
      path: (i * 5) % N,
      dur: 6.5 + rand() * 4,
      offset: rand(),
      kind: (k < 0.3 ? 'person' : k < 0.75 ? 'doc' : 'plain') as 'doc' | 'person' | 'plain',
    };
  });

  const tileShape = boxFaces(projector(0, 0), -TILE.w / 2, -TILE.d / 2, 0, TILE.w, TILE.d, TILE.h);

  return {
    view: BUILDING_VIEW,
    floors,
    core,
    gate,
    gateCenter,
    exitPath,
    beats,
    paths,
    packets,
    tileShape,
    floorRange: { x1: pr(0, 0, 0).x, x2: pr(PLATE.w, PLATE.d, 0).x },
    outcomePos: { x: gateCenter.x + 30, y: gateCenter.y - 22 },
    labels: { y: 560, input: 80, core: spineFront.x - 8, floor: pr(0, 0, 0).x + 10, outcome: gateCenter.x - 14 },
  };
}
