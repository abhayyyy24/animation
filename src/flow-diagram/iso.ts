/**
 * Oblique "cabinet" projection used by the whole scene (matches the reference art):
 *   x → right, y → depth (goes up-right on screen), z → up.
 */
export const DX = 0.62;
export const DY = -0.36;

export type Pt = { x: number; y: number };
export type Projector = (x: number, y: number, z: number) => Pt;

export const projector =
  (ox: number, oy: number): Projector =>
  (x, y, z) => ({ x: ox + x + y * DX, y: oy - z + y * DY });

const r = (n: number) => Math.round(n * 10) / 10;

export const poly = (pts: Pt[]) =>
  'M' + pts.map((p) => `${r(p.x)},${r(p.y)}`).join('L') + 'Z';

export const line = (a: Pt, b: Pt) => `M${r(a.x)},${r(a.y)}L${r(b.x)},${r(b.y)}`;

export type BoxFaces = { front: string; right: string; top: string };

/** Visible faces of an axis-aligned box. */
export function boxFaces(
  pr: Projector,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
): BoxFaces {
  const a = pr(x, y, z);
  const b = pr(x + w, y, z);
  const c = pr(x + w, y, z + h);
  const e = pr(x, y, z + h);
  const b2 = pr(x + w, y + d, z);
  const c2 = pr(x + w, y + d, z + h);
  const e2 = pr(x, y + d, z + h);
  return {
    front: poly([a, b, c, e]),
    right: poly([b, b2, c2, c]),
    top: poly([e, c, c2, e2]),
  };
}

/** Smooth arc from a to b that rises `lift` px above the higher endpoint. */
export function arc(a: Pt, b: Pt, lift: number, k1 = 0.3, k2 = 0.75) {
  const top = Math.min(a.y, b.y) - lift;
  const c1 = { x: a.x + (b.x - a.x) * k1, y: top };
  const c2 = { x: a.x + (b.x - a.x) * k2, y: top };
  return `M${r(a.x)},${r(a.y)}C${r(c1.x)},${r(c1.y)} ${r(c2.x)},${r(c2.y)} ${r(b.x)},${r(b.y)}`;
}
