import { boxFaces, line, type Projector } from '../iso';
import { AKEERA, mix } from '../theme';

export type CoreDot = { x: number; y: number; col: number; shade: number; color: string };
export type CoreGeom = ReturnType<typeof buildCore>;

/** The Akeera OS block: line-art box with a dot-matrix front face. */
export function buildCore(
  pr: Projector,
  box: { x: number; y: number; z: number; w: number; d: number; h: number },
  rand: () => number,
  grid: { cols: number; rows: number; margin?: number },
) {
  const { x, y, z, w, d, h } = box;
  const faces = boxFaces(pr, x, y, z, w, d, h);

  const side: string[] = [];
  const n = Math.max(8, Math.round(d / 3.2));
  for (let k = 1; k < n; k++) {
    const t = k / n;
    side.push(line(pr(x + w, y + t * d, z), pr(x + w, y + t * d, z + h)));
  }
  const top: string[] = [];
  for (let k = 1; k < 8; k++) {
    const t = k / 8;
    top.push(line(pr(x, y + t * d, z + h), pr(x + w, y + t * d, z + h)));
  }

  const m = grid.margin ?? 7;
  const bl = pr(x, y, z);
  const fx0 = bl.x + m;
  const fy0 = bl.y - h + m;
  const sx = (w - 2 * m) / (grid.cols - 1);
  const sy = (h - 2 * m) / (grid.rows - 1);
  const cc = (grid.cols - 1) / 2;
  const cr = (grid.rows - 1) / 2;
  const band = grid.cols > 8 ? 1 : 0.5;

  const dots: CoreDot[] = [];
  const coreDots: CoreDot[] = [];
  const sweep: CoreDot[] = [];
  for (let c = 0; c < grid.cols; c++) {
    for (let r = 0; r < grid.rows; r++) {
      const px = fx0 + c * sx;
      const py = fy0 + r * sy;
      const dist = Math.hypot((c - cc) / Math.max(cc, 1), (r - cr) / Math.max(cr, 1));
      const shade = Math.min(1, 0.18 + rand() * 0.45 + (1 - dist) * 0.35);
      const color = mix(AKEERA[0], AKEERA[1], r / (grid.rows - 1));
      const dot = { x: px, y: py, col: c, shade, color };
      dots.push(dot);
      const inPlus =
        (Math.abs(c - cc) <= band && r >= 3 && r <= grid.rows - 4) ||
        (Math.abs(r - cr) <= 1 && c >= 1 && c <= grid.cols - 2);
      if (inPlus && rand() > 0.12) coreDots.push(dot);
      if (rand() > 0.5) sweep.push(dot);
    }
  }
  const sweepCols = Array.from({ length: grid.cols }, (_, c) => sweep.filter((dd) => dd.col === c));

  return { faces, side, top, dots, coreDots, sweepCols, frontLeft: bl.x, frontRight: bl.x + w };
}
