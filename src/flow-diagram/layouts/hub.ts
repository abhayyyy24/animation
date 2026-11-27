import { boxFaces, projector, type BoxFaces, type Pt } from '../iso';
import { rng } from '../random';
import { buildCore } from '../shared/core';
import type { SceneConfig } from '../types';

/**
 * HUB: Akeera OS stands in the middle of the hospital floor; every department is
 * wired to it. Work arrives from the left, is routed hub → department (→ hub → next
 * department), and leaves on the right as an outcome.
 */
export const HUB_VIEW = { w: 1400, h: 400 };

const pr = projector(360, 340);
const FLOOR = { x0: -20, x1: 660, y0: -20, y1: 320 };
const CORE = { x: 268, y: 118, w: 64, d: 64, h: 176 };
const C = { x: CORE.x + CORE.w / 2, y: CORE.y + CORE.d / 2 };
const ROAD_Y = C.y;
const CL = { cols: 3, rows: 2, cw: 34, cd: 30, bw: 28, bd: 24, layer: 5, gap: 2.2 };
const TILE = { w: 26, d: 13, h: 4 };
const ROW_Y = { back: 262, front: 52 };
const XS: Record<'back' | 'front', Record<number, number[]>> = {
  back: { 1: [470], 2: [130, 520], 3: [110, 400, 575] },
  front: { 1: [120], 2: [110, 520], 3: [100, 330, 560] },
};

const ptStr = (p: Pt) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;

export type HubCluster = {
  zone: string;
  label: string;
  row: 'back' | 'front';
  boxes: { faces: BoxFaces; top: boolean; fade: number }[];
  road: string;
  pulse: string;
  pulseBack: string;
  labelPos: Pt;
  tagPos: Pt;
};

export function buildHub(cfg: SceneConfig) {
  const rand = rng(cfg.seed + 101);

  const floor = boxFaces(pr, FLOOR.x0, FLOOR.y0, -6, FLOOR.x1 - FLOOR.x0, FLOOR.y1 - FLOOR.y0, 6);
  const floorTicks: Pt[] = [];
  for (let x = FLOOR.x0 + 4; x <= FLOOR.x1 - 4; x += 6) floorTicks.push(pr(x, FLOOR.y0, -3));

  const core = buildCore(pr, { x: CORE.x, y: CORE.y, z: 0, ...{ w: CORE.w, d: CORE.d, h: CORE.h } }, rand, { cols: 6, rows: 20 });

  /* departments → clusters around the hub */
  const n = cfg.zones.length;
  const nBack = Math.ceil(n / 2);
  const clusters: HubCluster[] = cfg.zones.map((z, i) => {
    const row: 'back' | 'front' = i < nBack ? 'back' : 'front';
    const idx = row === 'back' ? i : i - nBack;
    const count = row === 'back' ? nBack : n - nBack;
    const cx = XS[row][count][idx];
    const cy = ROW_Y[row];
    const w = CL.cols * CL.cw;
    const d = CL.rows * CL.cd;
    let topZ = 0;
    const boxes: HubCluster['boxes'] = [];
    for (let r = CL.rows - 1; r >= 0; r--) {
      for (let c = 0; c < CL.cols; c++) {
        const layers = 2 + Math.floor(rand() * 5);
        const bx = cx - w / 2 + c * CL.cw + (CL.cw - CL.bw) / 2;
        const by = cy - d / 2 + r * CL.cd + (CL.cd - CL.bd) / 2;
        for (let l = 0; l < layers; l++) {
          boxes.push({
            faces: boxFaces(pr, bx, by, l * (CL.layer + CL.gap), CL.bw, CL.bd, CL.layer),
            top: l === layers - 1,
            fade: row === 'back' ? 0.85 : 1,
          });
        }
        topZ = Math.max(topZ, layers * (CL.layer + CL.gap));
      }
    }
    // road: hub centre → cluster centre (on the floor)
    const ux = cx - C.x;
    const uy = cy - C.y;
    const len = Math.hypot(ux, uy);
    const s = { x: C.x + (ux / len) * 46, y: C.y + (uy / len) * 46 };
    const e = { x: cx - (ux / len) * 30, y: cy - (uy / len) * 30 };
    const road = `M${ptStr(pr(C.x, C.y, 0))}L${ptStr(pr(cx, cy, 0))}`;
    const pulsePts = [pr(s.x, s.y, 0), pr(e.x, e.y, 0), pr(cx, cy, topZ + 2)];
    const pulse = 'M' + pulsePts.map(ptStr).join('L');
    const pulseBack = 'M' + [...pulsePts].reverse().map(ptStr).join('L');
    const labelAt = pr(cx - w / 2, cy - d / 2 - 14, 0);
    const tagAt = { x: labelAt.x + z.label.length * 6.4 + 4, y: labelAt.y };
    return {
      zone: z.id,
      label: z.label,
      row,
      boxes,
      road,
      pulse,
      pulseBack,
      labelPos: { x: labelAt.x, y: labelAt.y + 4 },
      tagPos: { x: tagAt.x, y: tagAt.y + 4 },
    };
  });

  /* inputs: curves from the left edge onto the entry road, then along it into the hub */
  const entry = pr(FLOOR.x0, ROAD_Y, 0);
  const coreIn = pr(CORE.x, ROAD_Y, 0);
  const N = 12;
  const paths: string[] = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const y0 = 40 + t * 330 + (rand() - 0.5) * 16;
    const bend = 140 + rand() * 60;
    paths.push(
      `M-20,${y0.toFixed(1)}C${bend.toFixed(1)},${y0.toFixed(1)} ${(entry.x - 150).toFixed(1)},${entry.y.toFixed(1)} ${ptStr(entry)}L${ptStr(coreIn)}`,
    );
  }
  const packets = Array.from({ length: 22 }, (_, i) => {
    const k = rand();
    return {
      path: (i * 5) % N,
      dur: 7 + rand() * 4,
      offset: rand(),
      kind: (k < 0.3 ? 'person' : k < 0.75 ? 'doc' : 'plain') as 'doc' | 'person' | 'plain',
    };
  });
  const entryRoad = `M${ptStr(entry)}L${ptStr(coreIn)}`;
  const entryPulse = `M${ptStr(pr(FLOOR.x0 + 140, ROAD_Y, 0))}L${ptStr(coreIn)}`;

  /* exit road + rail */
  const coreOut = pr(CORE.x + CORE.w, ROAD_Y, 0);
  const floorOut = pr(FLOOR.x1, ROAD_Y, 0);
  const exitPath = `M${ptStr(coreOut)}L${ptStr({ x: HUB_VIEW.w + 30, y: coreOut.y })}`;
  const gateX = FLOOR.x1 + 110;
  const g = (y: number, z: number) => pr(gateX, y, z);
  const gateScreenX = g(ROAD_Y, 0).x;
  const gateAt = (gateScreenX - coreOut.x) / (HUB_VIEW.w + 30 - coreOut.x);
  const gate = `M${ptStr(g(ROAD_Y - 26, 0))}L${ptStr(g(ROAD_Y + 26, 0))}L${ptStr(g(ROAD_Y + 26, 64))}L${ptStr(g(ROAD_Y - 26, 64))}Z`;
  const tileShape = boxFaces(projector(0, 0), -TILE.w / 2, -TILE.d / 2, 0, TILE.w, TILE.d, TILE.h);

  return {
    view: HUB_VIEW,
    floor,
    floorTicks,
    floorRange: { x1: pr(FLOOR.x0, 0, 0).x, x2: pr(FLOOR.x1, FLOOR.y1, 0).x },
    core,
    clusters,
    paths,
    packets,
    entryRoad,
    entryPulse,
    exitPath,
    railFrom: floorOut,
    gate,
    gateAt,
    tileShape,
    outcomePos: { x: gateScreenX + 34, y: floorOut.y - 34 },
    labels: { y: 388, input: 80, core: pr(CORE.x, CORE.y, 0).x - 6, floor: pr(FLOOR.x0, FLOOR.y0, 0).x + 10, outcome: gateScreenX + 4 },
  };
}
