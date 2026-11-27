import type { Gradient } from './theme';

/** A department on the hospital floor; cols/rows are inclusive grid ranges (grid is 10 × 5, row 0 = front). */
export type Zone = { id: string; label: string; cols: [number, number]; rows: [number, number] };

/** One hop: data lands on a department and is tagged with what Akeera did there. */
export type Step = { zone: string; tag: string };

/** One story: input → Akeera OS → one or more departments → an outcome leaving the hospital. */
export type Beat = { steps: Step[]; outcome: string };

export type SceneConfig = {
  id: string;
  name: string;
  /** Product gradient used on the hospital side and outcomes. The core (Akeera OS) is always the Akeera gradient. */
  accent: Gradient;
  labels: { input: string; core: string; floor: string; outcome: string };
  zones: Zone[];
  beats: Beat[];
  seed: number;
  /** Accessible description of what the animation shows. */
  description: string;
};
