import type { Pt } from '../iso';
import { rng } from '../random';
import { AKEERA, mix } from '../theme';
import type { SceneConfig } from '../types';

/**
 * METRO (2D): a transit map. Work arrives on grey feeder lines into the Akeera OS
 * interchange; each story leaves on its own coloured line, stops at the stations
 * (live features, by department) and terminates at its outcome.
 */
export const METRO_VIEW = { w: 1400, h: 440 };

const CY = 234;
const HUB = { x: 372, y: CY - 56, w: 136, h: 112, r: 14 };
const OUT_X = HUB.x + HUB.w;
const IN_X = HUB.x;
const TERM_X = 1150;
const BEND_X = OUT_X + 44;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Polyline with rounded corners (metro style). */
export function rounded(raw: Pt[], radius: number) {
  const pts = raw.filter((p, i) => i === 0 || Math.hypot(p.x - raw[i - 1].x, p.y - raw[i - 1].y) > 0.5);
  let d = `M${r1(pts[0].x)},${r1(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [p0, p1, p2] = [pts[i - 1], pts[i], pts[i + 1]];
    const l1 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const l2 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const rr = Math.min(radius, l1 / 2, l2 / 2);
    const a = { x: p1.x + ((p0.x - p1.x) / l1) * rr, y: p1.y + ((p0.y - p1.y) / l1) * rr };
    const b = { x: p1.x + ((p2.x - p1.x) / l2) * rr, y: p1.y + ((p2.y - p1.y) / l2) * rr };
    d += `L${r1(a.x)},${r1(a.y)}Q${r1(p1.x)},${r1(p1.y)} ${r1(b.x)},${r1(b.y)}`;
  }
  const last = pts[pts.length - 1];
  return d + `L${r1(last.x)},${r1(last.y)}`;
}

export type MetroStation = { x: number; y: number; tag: string; zone: string };
export type MetroRoute = {
  d: string;
  color: string;
  lane: number;
  stations: MetroStation[];
  terminal: Pt;
  outcome: string;
};

export function buildMetro(cfg: SceneConfig) {
  const rand = rng(cfg.seed + 505);
  const [a0, a1] = cfg.accent;
  const n = cfg.beats.length;
  const spacing = Math.min(80, 330 / Math.max(n - 1, 1));
  const zoneLabel = (id: string) => cfg.zones.find((z) => z.id === id)?.label ?? id;

  const routes: MetroRoute[] = cfg.beats.map((b, i) => {
    const off = i - (n - 1) / 2;
    const port = CY + off * 15;
    const lane = CY + off * spacing;
    const dy = Math.abs(lane - port);
    const pts: Pt[] = [
      { x: OUT_X, y: port },
      { x: BEND_X, y: port },
      { x: BEND_X + dy, y: lane },
      { x: TERM_X, y: lane },
    ];
    const k = b.steps.length;
    const xs = Math.max(BEND_X + dy + 70, 690);
    const xe = TERM_X - 110;
    const stations = b.steps.map((s, j) => ({
      x: k === 1 ? (xs + xe) / 2 : xs + (j * (xe - xs)) / (k - 1),
      y: lane,
      tag: s.tag,
      zone: zoneLabel(s.zone),
    }));
    return {
      d: rounded(pts, 18),
      color: n === 1 ? a0 : mix(a0, a1, i / (n - 1)),
      lane,
      stations,
      terminal: { x: TERM_X, y: lane },
      outcome: b.outcome,
    };
  });

  /* feeder lines from the left into the interchange */
  const feeders: string[] = [];
  const NF = 6;
  for (let j = 0; j < NF; j++) {
    const y0 = 76 + (j * 330) / (NF - 1) + (rand() - 0.5) * 10;
    const yIn = CY + (j - (NF - 1) / 2) * 14;
    const dy = Math.abs(yIn - y0);
    const a = IN_X - 70 - dy;
    feeders.push(rounded([{ x: -30, y: y0 }, { x: a, y: y0 }, { x: a + dy, y: yIn }, { x: IN_X, y: yIn }], 22));
  }
  const packets = Array.from({ length: 14 }, (_, i) => ({
    path: i % NF,
    dur: 4.5 + rand() * 3,
    offset: rand(),
  }));

  /* interchange dot grid */
  const COLS = 14;
  const ROWS = 6;
  const gx0 = HUB.x + 16;
  const gy0 = HUB.y + 16;
  const gsx = (HUB.w - 32) / (COLS - 1);
  const gsy = (HUB.h - 50) / (ROWS - 1);
  const dots: { x: number; y: number; col: number; shade: number; color: string; core: boolean; sweep: boolean }[] = [];
  for (let c = 0; c < COLS; c++)
    for (let r = 0; r < ROWS; r++)
      dots.push({
        x: gx0 + c * gsx,
        y: gy0 + r * gsy,
        col: c,
        shade: 0.2 + rand() * 0.45,
        color: mix(AKEERA[0], AKEERA[1], c / (COLS - 1)),
        core: (r === 2 || r === 3) && rand() > 0.25,
        sweep: rand() > 0.45,
      });
  const sweepCols = Array.from({ length: COLS }, (_, c) => dots.filter((d) => d.col === c && d.sweep));

  return {
    view: METRO_VIEW,
    hub: HUB,
    routes,
    feeders,
    packets,
    dots,
    sweepCols,
    ports: { in: feeders.map((_, j) => ({ x: IN_X, y: CY + (j - (NF - 1) / 2) * 14 })) },
    hubLabel: { x: HUB.x + HUB.w / 2, y: HUB.y + HUB.h - 13 },
    headers: { y: 24, input: 16, stations: 690, outcome: TERM_X - 8 },
  };
}
