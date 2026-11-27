/** Colours from the Akeera handbook (brand-guidelines.md). */
export type Gradient = readonly [string, string];

export const AKEERA: Gradient = ['#E54500', '#9C0B73'];
export const CARE: Gradient = ['#0062FF', '#0D9488'];
export const PHARMACY: Gradient = ['#FFAE00', '#03C5B4'];
export const LABS: Gradient = ['#8D5CF6', '#6A2CF0'];

/** Neutral line-art palette (reference style: white blocks, grey hairlines). */
export const INK = {
  curve: '#D3D7DE',
  stroke: '#9AA1AD',
  strokeSoft: '#C3C8D0',
  face: '#FFFFFF',
  faceFront: '#F7F8FA',
  faceSide: '#EDEFF3',
  dot: '#7D8593',
  label: '#7A818D',
  text: '#2A2F3A',
};

export function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (p: number, s: number) => (p >> s) & 255;
  const m = (s: number) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t);
  return '#' + ((m(16) << 16) | (m(8) << 8) | m(0)).toString(16).padStart(6, '0');
}
