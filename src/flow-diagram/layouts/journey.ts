import { boxFaces, line, projector, type Pt } from '../iso';
import { rng } from '../random';
import { buildRoom, type Room } from '../shared/room';
import { AKEERA, mix } from '../theme';
import type { SceneConfig } from '../types';

/**
 * JOURNEY: the physical hospital below — a street of department rooms a patient
 * walks through — and Akeera OS floating above as the digital layer. Each room
 * beams up what happened; a record appears on the layer; the last one leaves as
 * the outcome.
 */
export const JOURNEY_VIEW = { w: 1400, h: 386, y0: 92 };

const pr = projector(150, 312);
const ST = { w: 138, d: 104, gap: 30 };
const SPAN = 1000;
const CORR_Y = -20;
const STREET = { x0: -110, x1: SPAN + 70, y0: -44, y1: 120 };
const ZP = 132;
const PLANE = { x0: -50, x1: SPAN + 40, y0: 0, y1: 96, h: 4 };
const CARD = { w: 26, d: 14, h: 4 };
const OUTBOX = { x: SPAN + 110, y: 48 };

const ptStr = (p: Pt) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
const pathOf = (pts: Pt[]) => 'M' + pts.map(ptStr).join('L');
const plen = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);

export type Station = { zone: string; label: string; room: Room; cx: number; beam: string };

export function buildJourney(cfg: SceneConfig) {
  const rand = rng(cfg.seed + 303);

  // stations = zones in order of first use
  const order: string[] = [];
  cfg.beats.forEach((b) => b.steps.forEach((s) => !order.includes(s.zone) && order.push(s.zone)));
  const n = order.length;
  const stride = ST.w + ST.gap;
  const x0 = (SPAN - (n * stride - ST.gap)) / 2;

  const stations: Station[] = order.map((zid, i) => {
    const z = cfg.zones.find((zz) => zz.id === zid);
    if (!z) throw new Error(`Scene "${cfg.id}": unknown zone "${zid}"`);
    const x = x0 + i * stride;
    const room = buildRoom(pr, { x, y: 0, w: ST.w, d: ST.d }, 'screen', rand, { labelOffset: 9 });
    const st = room.screenTop;
    return {
      zone: zid,
      label: z.label,
      room,
      cx: x + ST.w / 2,
      beam: pathOf([pr(st.x, st.y, st.z), pr(st.x, st.y, ZP - 1)]),
    };
  });
  const byZone = Object.fromEntries(stations.map((s) => [s.zone, s]));

  /* street, door, waiting people */
  const street = boxFaces(pr, STREET.x0, STREET.y0, -4, STREET.x1 - STREET.x0, STREET.y1 - STREET.y0, 4);
  const corridor = line(pr(STREET.x0 + 10, CORR_Y, 0), pr(STREET.x1 - 10, CORR_Y, 0));
  const door = [
    boxFaces(pr, -86, CORR_Y - 18, 0, 4, 4, 34),
    boxFaces(pr, -86, CORR_Y + 18, 0, 4, 4, 34),
    boxFaces(pr, -86, CORR_Y - 18, 34, 4, 40, 4),
  ];
  const waiting = [
    pr(-104, CORR_Y - 6, 0),
    pr(-98, CORR_Y + 12, 0),
    pr(-74, CORR_Y + 30, 0),
  ];
  const entry = { x: -96, y: CORR_Y };
  const exitPt = { x: SPAN + 64, y: CORR_Y };

  /* Akeera OS layer */
  const plane = boxFaces(pr, PLANE.x0, PLANE.y0, ZP, PLANE.x1 - PLANE.x0, PLANE.y1 - PLANE.y0, PLANE.h);
  const planeDots: { x: number; y: number; st: number; color: string; shade: number; core: boolean }[] = [];
  for (let px = PLANE.x0 + 10; px <= PLANE.x1 - 8; px += 15) {
    for (let py = PLANE.y0 + 8; py <= PLANE.y1 - 6; py += 12) {
      const p = pr(px, py, ZP + PLANE.h);
      let st = 0;
      let best = Infinity;
      stations.forEach((s, i) => {
        const dd = Math.abs(s.cx - px);
        if (dd < best) (best = dd), (st = i);
      });
      planeDots.push({
        x: p.x,
        y: p.y,
        st: best < stride * 0.6 ? st : -1,
        color: mix(AKEERA[0], AKEERA[1], (px - PLANE.x0) / (PLANE.x1 - PLANE.x0)),
        shade: 0.15 + rand() * 0.4,
        core: rand() < 0.1,
      });
    }
  }
  const planeLabel = pr(PLANE.x0, PLANE.y0, ZP + PLANE.h / 2);

  /* outbox on the right of the layer */
  const outboxStack = [0, 1, 2].map((k) => boxFaces(pr, OUTBOX.x - CARD.w / 2, OUTBOX.y - CARD.d / 2, ZP - 4 + k * 6, CARD.w, CARD.d, CARD.h));
  const outboxTop = pr(OUTBOX.x, OUTBOX.y, ZP + 18 + CARD.h / 2);

  /* beats: walker segments, beams, cards */
  const usage: Record<string, number> = {};
  const beats = cfg.beats.map((b) => {
    let cur = entry;
    let inRoom = false;
    const segs: { d: string; dur: number }[] = [];
    const cards: { zone: string; st: number; faces: ReturnType<typeof boxFaces>; center: Pt; tagPos: Pt; tag: string }[] = [];
    const walk = (to: { x: number; y: number }, into: boolean) => {
      const pts: Pt[] = [pr(cur.x, cur.y, 0)];
      if (inRoom) pts.push(pr(cur.x, CORR_Y, 0));
      pts.push(pr(to.x, CORR_Y, 0));
      if (into) pts.push(pr(to.x, to.y, 0));
      segs.push({ d: pathOf(pts), dur: Math.max(0.7, plen(pts) / 240) });
      cur = to;
      inRoom = into;
    };
    b.steps.forEach((s) => {
      const st = byZone[s.zone];
      walk(st.room.spot, true);
      const k = (usage[s.zone] = (usage[s.zone] ?? -1) + 1);
      const cz = ZP + 22 + (k % 2) * 20;
      const cy = 40;
      cards.push({
        zone: s.zone,
        st: stations.indexOf(st),
        faces: boxFaces(pr, st.cx - CARD.w / 2, cy - CARD.d / 2, cz, CARD.w, CARD.d, CARD.h),
        center: pr(st.cx, cy, cz + CARD.h / 2),
        tagPos: (() => {
          const a = pr(st.cx + CARD.w / 2, cy + CARD.d / 2, cz + CARD.h);
          return { x: a.x + 7, y: a.y + 4 };
        })(),
        tag: s.tag,
      });
    });
    walk(exitPt, false);
    const last = cards[cards.length - 1].center;
    return { segs, cards, outcome: b.outcome, outDelta: { x: last.x - outboxTop.x, y: last.y - outboxTop.y } };
  });

  return {
    view: JOURNEY_VIEW,
    stations,
    street,
    corridor,
    door,
    waiting,
    plane,
    planeDots,
    planeLabel,
    outboxStack,
    outboxTop,
    cardShape: boxFaces(projector(0, 0), -CARD.w / 2, -CARD.d / 2, 0, CARD.w, CARD.d, CARD.h),
    beats,
    floorRange: { x1: pr(x0, 0, 0).x, x2: pr(x0 + n * stride, ST.d, 0).x },
    outcomePos: { x: outboxTop.x, y: outboxTop.y - 26 },
    labels: { y: 376, input: pr(STREET.x0, 0, 0).x - 30, floor: pr(x0, 0, 0).x, outcome: outboxTop.x - 30 },
  };
}
