import { arc, boxFaces, line, poly, projector, type BoxFaces, type Pt } from './iso';
import { rng } from './random';
import { AKEERA, mix } from './theme';
import type { SceneConfig, Zone } from './types';

export const VIEW = { w: 1400, h: 440 };

/* ---------- fixed composition (tuned against the reference) ---------- */
const SLAB = { ox: 318, oy: 344, w: 120, h: 220, d: 110 };
const FLOOR = { ox: 530, oy: 388 };
export const GRID = { cols: 10, rows: 5, cw: 35, cd: 31, bw: 31, bd: 26, layer: 5.5, gap: 2.2 };
const GATE = { ox: 1078, oy: 214, d: 46, h: 76 };
const RAIL_END = 1400;
const LABEL_Y = 426;
const N_CURVES = 16;
const N_PACKETS = 26;
const TILE = { w: 28, d: 14, h: 4 };

const prS = projector(SLAB.ox, SLAB.oy);
const prF = projector(FLOOR.ox, FLOOR.oy);
const prG = projector(GATE.ox, GATE.oy);

export type Packet = { curve: number; dur: number; offset: number; kind: 'doc' | 'person' | 'plain' };
export type Dot = { x: number; y: number; col: number; shade: number };
export type CellBox = { faces: BoxFaces; top: boolean; fade: number };
export type Cell = { key: string; zone: string | null; boxes: CellBox[] };
export type BeatTile = {
  zone: string;
  tag: string;
  faces: BoxFaces;
  center: Pt;
  tagPos: Pt;
  drop: { x: number; y1: number; y2: number };
};
export type BeatLayout = { tiles: BeatTile[]; arcs: string[]; outcome: string };

export type Layout = ReturnType<typeof buildLayout>;

export function buildLayout(cfg: SceneConfig) {
  const rand = rng(cfg.seed);

  /* ---------- inputs: converging curves + packets ---------- */
  const curves: string[] = [];
  for (let i = 0; i < N_CURVES; i++) {
    const t = i / (N_CURVES - 1);
    const y0 = 36 + t * 372 + (rand() - 0.5) * 18;
    const y1 = 148 + t * 176 + (rand() - 0.5) * 6;
    const bend = 120 + rand() * 60;
    curves.push(`M-20,${y0.toFixed(1)}C${bend.toFixed(1)},${y0.toFixed(1)} ${(SLAB.ox - 130).toFixed(1)},${y1.toFixed(1)} ${SLAB.ox},${y1.toFixed(1)}`);
  }
  const packets: Packet[] = Array.from({ length: N_PACKETS }, (_, i) => {
    const k = rand();
    return {
      curve: (i * 7) % N_CURVES,
      dur: 6.5 + rand() * 4,
      offset: rand(),
      kind: k < 0.3 ? 'person' : k < 0.75 ? 'doc' : 'plain',
    };
  });

  /* ---------- core: Akeera OS slab ---------- */
  const slab = boxFaces(prS, 0, 0, 0, SLAB.w, SLAB.d, SLAB.h);
  const slabLines: string[] = [];
  const SIDE_LINES = 34;
  for (let k = 1; k < SIDE_LINES; k++) {
    const t = k / SIDE_LINES;
    slabLines.push(line(prS(SLAB.w, t * SLAB.d, 0), prS(SLAB.w, t * SLAB.d, SLAB.h)));
  }
  const topLines: string[] = [];
  for (let k = 1; k < 12; k++) {
    const t = k / 12;
    topLines.push(line(prS(0, t * SLAB.d, SLAB.h), prS(SLAB.w, t * SLAB.d, SLAB.h)));
  }

  const COLS = 13;
  const ROWS = 25;
  const fx0 = SLAB.ox + 9;
  const fy0 = SLAB.oy - SLAB.h + 9;
  const sx = (SLAB.w - 18) / (COLS - 1);
  const sy = (SLAB.h - 18) / (ROWS - 1);
  const dots: Dot[] = [];
  const coreDots: (Dot & { color: string })[] = [];
  const sweepDots: (Dot & { color: string })[] = [];
  const cc = (COLS - 1) / 2;
  const cr = (ROWS - 1) / 2;
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const x = fx0 + c * sx;
      const y = fy0 + r * sy;
      // darker toward the centre, like the reference's dense core
      const dist = Math.hypot((c - cc) / cc, (r - cr) / cr);
      const shade = Math.min(1, 0.18 + rand() * 0.45 + (1 - dist) * 0.35);
      dots.push({ x, y, col: c, shade });
      const color = mix(AKEERA[0], AKEERA[1], r / (ROWS - 1));
      // persistent lit "plus": the core column band and a horizontal band
      const inPlus =
        (Math.abs(c - cc) <= 1 && r >= 4 && r <= ROWS - 5) ||
        (Math.abs(r - cr) <= 1 && c >= 2 && c <= COLS - 3);
      if (inPlus && rand() > 0.12) coreDots.push({ x, y, col: c, shade, color });
      if (rand() > 0.5) sweepDots.push({ x, y, col: c, shade, color });
    }
  }
  const sweepCols = Array.from({ length: COLS }, (_, c) => sweepDots.filter((d) => d.col === c));

  /* ---------- hospital floor ---------- */
  const fw = GRID.cols * GRID.cw;
  const fd = GRID.rows * GRID.cd;
  const floor = boxFaces(prF, -10, -8, -5, fw + 20, fd + 16, 5);
  const floorTicks: Pt[] = [];
  for (let x = -6; x <= fw + 6; x += 5) floorTicks.push(prF(x, -8, -2.5));

  const zoneOf = (c: number, r: number) =>
    cfg.zones.find((z) => c >= z.cols[0] && c <= z.cols[1] && r >= z.rows[0] && r <= z.rows[1]) ?? null;

  const heights: number[][] = [];
  for (let r = 0; r < GRID.rows; r++) {
    heights[r] = [];
    for (let c = 0; c < GRID.cols; c++) heights[r][c] = 2 + Math.floor(rand() * 5);
  }

  const cells: Cell[] = [];
  for (let r = GRID.rows - 1; r >= 0; r--) {
    for (let c = 0; c < GRID.cols; c++) {
      const n = heights[r][c];
      const x = c * GRID.cw + (GRID.cw - GRID.bw) / 2;
      const y = r * GRID.cd + (GRID.cd - GRID.bd) / 2;
      const boxes: CellBox[] = [];
      for (let l = 0; l < n; l++) {
        boxes.push({
          faces: boxFaces(prF, x, y, l * (GRID.layer + GRID.gap), GRID.bw, GRID.bd, GRID.layer),
          top: l === n - 1,
          fade: 1 - r * 0.07,
        });
      }
      cells.push({ key: `${c}-${r}`, zone: zoneOf(c, r)?.id ?? null, boxes });
    }
  }

  const zoneInfo = (z: Zone) => {
    let top = 0;
    for (let r = z.rows[0]; r <= z.rows[1]; r++)
      for (let c = z.cols[0]; c <= z.cols[1]; c++) top = Math.max(top, heights[r][c]);
    return {
      cx: ((z.cols[0] + z.cols[1] + 1) / 2) * GRID.cw,
      cy: ((z.rows[0] + z.rows[1] + 1) / 2) * GRID.cd,
      topZ: top * (GRID.layer + GRID.gap),
    };
  };

  /* ---------- gate + rail ---------- */
  const gate = poly([prG(0, 0, 0), prG(0, GATE.d, 0), prG(0, GATE.d, GATE.h), prG(0, 0, GATE.h)]);
  const gateCenter = prG(0, GATE.d / 2, GATE.h / 2);
  const rail = { x1: gateCenter.x - 30, x2: RAIL_END, y: gateCenter.y };
  const tileShape = boxFaces(projector(0, 0), -TILE.w / 2, -TILE.d / 2, 0, TILE.w, TILE.d, TILE.h);
  const railLen = RAIL_END - gateCenter.x + 20;

  /* ---------- beats ---------- */
  const slabExit = (i: number) => prS(SLAB.w, SLAB.d * 0.55, SLAB.h * (0.5 + ((i * 0.37) % 0.4)));
  const usage: Record<string, number> = {};
  const beats: BeatLayout[] = cfg.beats.map((beat, bi) => {
    const tiles: BeatTile[] = beat.steps.map((s) => {
      const z = cfg.zones.find((zz) => zz.id === s.zone);
      if (!z) throw new Error(`Scene "${cfg.id}": unknown zone "${s.zone}"`);
      const info = zoneInfo(z);
      const k = (usage[s.zone] = (usage[s.zone] ?? -1) + 1);
      const cx = info.cx + ((k % 3) - 1) * 36;
      const cy = info.cy;
      const tz = info.topZ + 88 + (k % 2) * 26 + (bi % 2) * 10;
      const faces = boxFaces(prF, cx - TILE.w / 2, cy - TILE.d / 2, tz, TILE.w, TILE.d, TILE.h);
      const center = prF(cx, cy, tz + TILE.h / 2);
      const tagAnchor = prF(cx + TILE.w / 2, cy + TILE.d / 2, tz + TILE.h);
      const bottom = prF(cx, cy, tz);
      const floorTop = prF(cx, cy, info.topZ + GRID.layer);
      return {
        zone: s.zone,
        tag: `${z.label} · ${s.tag}`,
        faces,
        center,
        tagPos: { x: tagAnchor.x + 8, y: tagAnchor.y + 4 },
        drop: { x: bottom.x, y1: bottom.y, y2: floorTop.y },
      };
    });
    const arcs: string[] = [];
    arcs.push(arc(slabExit(bi), tiles[0].center, 46 + (bi % 3) * 18));
    for (let j = 1; j < tiles.length; j++) arcs.push(arc(tiles[j - 1].center, tiles[j].center, 34));
    arcs.push(arc(tiles[tiles.length - 1].center, gateCenter, 22, 0.45, 0.85));
    return { tiles, arcs, outcome: beat.outcome };
  });

  return {
    curves,
    packets,
    slab,
    slabLines,
    topLines,
    dots,
    coreDots,
    sweepCols,
    floor,
    floorTicks,
    floorRange: { x1: prF(0, 0, 0).x, x2: prF(fw, fd, 0).x },
    cells,
    gate,
    gateCenter,
    rail,
    railLen,
    tileShape,
    beats,
    labels: {
      y: LABEL_Y,
      input: { x: 96 },
      core: { x: SLAB.ox },
      floor: { x: FLOOR.ox },
      outcome: { x: gateCenter.x - 14 },
    },
    outcomePos: { x: gateCenter.x + 30, y: gateCenter.y - 20 },
  };
}
