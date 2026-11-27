import { boxFaces, type BoxFaces, type Projector, type Pt } from '../iso';

/**
 * A detailed department room: floor tile, low walls, desk with a screen (or paper
 * stacks), two chairs, a staff member behind the desk, and a spot for a visitor.
 * All coordinates are floor units in the projector's space.
 */
export type Room = {
  floor: BoxFaces;
  walls: BoxFaces[];
  desk: BoxFaces;
  screen: BoxFaces | null;
  papers: BoxFaces[];
  chairs: BoxFaces[];
  staff: Pt;
  /** floor-space point where a visitor stands */
  spot: { x: number; y: number };
  /** floor-space point on the desk (for beams / sparks) */
  deskPoint: { x: number; y: number; z: number };
  /** floor-space top of the screen (beam origin) */
  screenTop: { x: number; y: number; z: number };
  labelAt: Pt;
};

export const WALL_H = 22;

export function buildRoom(
  pr: Projector,
  o: { x: number; y: number; w: number; d: number },
  kind: 'screen' | 'paper',
  rand: () => number,
  opts: { backWall?: boolean; labelOffset?: number } = {},
): Room {
  const { x, y, w, d } = o;
  const walls: BoxFaces[] = [];
  if (opts.backWall !== false) walls.push(boxFaces(pr, x, y + d - 3, 2, w, 3, WALL_H));
  walls.push(boxFaces(pr, x, y, 2, 3, d - (opts.backWall !== false ? 3 : 0), WALL_H));

  const dw = Math.min(46, w * 0.42);
  const dx = x + w * 0.5 - dw / 2;
  const dy = y + d * 0.52;
  const desk = boxFaces(pr, dx, dy, 2, dw, 12, 11);

  const screen = kind === 'screen' ? boxFaces(pr, dx + dw * 0.32, dy + 6, 13, dw * 0.36, 2, 11) : null;

  const papers: BoxFaces[] = [];
  if (kind === 'paper') {
    const stacks = 3;
    for (let s = 0; s < stacks; s++) {
      const sx = dx + 3 + s * (dw / stacks);
      const sheets = 3 + Math.floor(rand() * 5);
      for (let k = 0; k < sheets; k++) {
        const jx = (rand() - 0.5) * 1.6;
        papers.push(boxFaces(pr, sx + jx, dy + 2 + (rand() - 0.5) * 1.5, 13 + k * 1.7, dw / stacks - 5, 8, 1.1));
      }
    }
    // a couple of loose sheets on the floor
    for (let k = 0; k < 2; k++) {
      papers.push(boxFaces(pr, x + 8 + rand() * (w - 26), y + 6 + rand() * 10, 2, 10, 7, 0.8));
    }
  }

  const chairs = [0, 1].map((i) => boxFaces(pr, dx + 4 + i * (dw - 16), dy - 13, 2, 8, 7, 6));
  const staffP = pr(x + w * 0.5, dy + 20, 2);

  return {
    floor: boxFaces(pr, x, y, 0, w, d, 2),
    walls,
    desk,
    screen,
    papers,
    chairs,
    staff: staffP,
    spot: { x: dx + dw + 9, y: dy - 7 },
    deskPoint: { x: x + w * 0.5, y: dy + 6, z: 13 },
    screenTop: { x: x + w * 0.5, y: dy + 7, z: 24 },
    labelAt: pr(x + 2, y - (opts.labelOffset ?? 11), 0),
  };
}
