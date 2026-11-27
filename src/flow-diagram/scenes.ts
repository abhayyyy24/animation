/**
 * Scene configs. Every tag and outcome must be a feature listed as LIVE in the
 * Akeera handbook (company/product/modules.md → Feature status). No numbers, no claims.
 */
import { AKEERA, CARE, LABS, PHARMACY } from './theme';
import type { SceneConfig, Zone } from './types';

const HOSPITAL: Zone[] = [
  { id: 'opd', label: 'opd', cols: [0, 3], rows: [2, 4] },
  { id: 'ipd', label: 'ipd', cols: [4, 6], rows: [2, 4] },
  { id: 'ot', label: 'ot', cols: [7, 9], rows: [2, 4] },
  { id: 'pharmacy', label: 'pharmacy', cols: [0, 3], rows: [0, 1] },
  { id: 'lab', label: 'lab', cols: [4, 6], rows: [0, 1] },
  { id: 'billing', label: 'billing', cols: [7, 9], rows: [0, 1] },
];

const PHARMACY_ZONES: Zone[] = [
  { id: 'counter', label: 'counter', cols: [0, 4], rows: [2, 4] },
  { id: 'store', label: 'store', cols: [5, 9], rows: [2, 4] },
  { id: 'purchase', label: 'purchase', cols: [0, 4], rows: [0, 1] },
  { id: 'accounts', label: 'accounts', cols: [5, 9], rows: [0, 1] },
];

const CORE = 'akeera os';

export const common: SceneConfig = {
  id: 'common',
  name: 'Akeera OS (all)',
  accent: AKEERA,
  seed: 11,
  labels: { input: 'patients · paper · queues', core: CORE, floor: 'your hospital', outcome: 'outcomes' },
  zones: HOSPITAL,
  beats: [
    { steps: [{ zone: 'opd', tag: 'token queue' }, { zone: 'pharmacy', tag: 'e-Rx' }], outcome: 'prescription ready' },
    { steps: [{ zone: 'lab', tag: 'abnormal flags' }], outcome: 'report on WhatsApp' },
    { steps: [{ zone: 'ipd', tag: 'nursing notes' }, { zone: 'billing', tag: 'cashless / TPA' }], outcome: 'discharge + bill' },
    { steps: [{ zone: 'ot', tag: 'scheduling' }, { zone: 'billing', tag: 'OT charges' }], outcome: 'owner MIS' },
    { steps: [{ zone: 'opd', tag: 'ABHA' }], outcome: 'ABHA-linked record' },
  ],
  description:
    'Patients and paperwork flow into Akeera OS, which routes them through OPD, IPD, OT, pharmacy, lab and billing, and out as prescriptions, reports, bills and records.',
};

export const opd: SceneConfig = {
  id: 'opd',
  name: 'OPD',
  accent: CARE,
  seed: 23,
  labels: { input: 'walk-ins · old files · queues', core: CORE, floor: 'your opd', outcome: 'outcomes' },
  zones: HOSPITAL,
  beats: [
    { steps: [{ zone: 'opd', tag: 'ABHA + token' }], outcome: 'ABHA-linked visit' },
    { steps: [{ zone: 'opd', tag: 'voice notes' }], outcome: 'AI summary for the doctor' },
    { steps: [{ zone: 'opd', tag: 'e-Rx' }, { zone: 'pharmacy', tag: 'dispense' }], outcome: 'prescription ready' },
    { steps: [{ zone: 'opd', tag: 'lab order' }, { zone: 'lab', tag: 'abnormal flags' }], outcome: 'report on WhatsApp' },
    { steps: [{ zone: 'billing', tag: 'OPD bill' }], outcome: 'bill done' },
  ],
  description:
    'OPD patients flow into Akeera OS: ABHA and token queue, voice notes, e-prescriptions, lab orders and billing, coming out as linked visits, AI summaries, prescriptions and WhatsApp reports.',
};

export const ipd: SceneConfig = {
  id: 'ipd',
  name: 'IPD',
  accent: CARE,
  seed: 37,
  labels: { input: 'admissions · orders · vitals', core: CORE, floor: 'your wards', outcome: 'outcomes' },
  zones: HOSPITAL,
  beats: [
    { steps: [{ zone: 'ipd', tag: 'admission' }, { zone: 'billing', tag: 'estimate' }], outcome: 'estimate & package' },
    { steps: [{ zone: 'ipd', tag: 'doctor + nursing notes' }], outcome: 'AI summary' },
    { steps: [{ zone: 'ipd', tag: 'med administration' }], outcome: 'medication chart' },
    { steps: [{ zone: 'ipd', tag: 'vitals monitors' }], outcome: 'vitals charted' },
    { steps: [{ zone: 'ipd', tag: 'discharge' }, { zone: 'billing', tag: 'final bill' }], outcome: 'discharge summary + bill' },
  ],
  description:
    'Admissions, orders and vitals flow into Akeera OS: estimates, doctor and nursing notes, medication administration and discharge, coming out as summaries, charts and the final bill.',
};

export const billing: SceneConfig = {
  id: 'billing',
  name: 'Billing',
  accent: CARE,
  seed: 41,
  labels: { input: 'services · packages · insurer forms', core: CORE, floor: 'your billing desk', outcome: 'outcomes' },
  zones: HOSPITAL,
  beats: [
    { steps: [{ zone: 'billing', tag: 'cashier' }], outcome: 'receipt' },
    { steps: [{ zone: 'billing', tag: 'estimates & packages' }], outcome: 'patient estimate' },
    { steps: [{ zone: 'ipd', tag: 'cashless / TPA' }, { zone: 'billing', tag: 'pre-auth' }], outcome: 'claim: pre-auth → settlement' },
    { steps: [{ zone: 'billing', tag: 'claim ageing' }], outcome: 'pending claims tracked' },
    { steps: [{ zone: 'ot', tag: 'OT charges' }, { zone: 'billing', tag: 'final bill' }], outcome: 'owner MIS' },
  ],
  description:
    'Services, packages and insurer forms flow into Akeera OS: cashier, estimates, cashless and TPA claims from pre-auth to settlement, and claim ageing, coming out as receipts, tracked claims and owner MIS.',
};

export const lab: SceneConfig = {
  id: 'lab',
  name: 'Lab',
  accent: LABS,
  seed: 53,
  labels: { input: 'samples · orders · results', core: CORE, floor: 'your hospital lab', outcome: 'outcomes' },
  zones: HOSPITAL,
  beats: [
    { steps: [{ zone: 'opd', tag: 'lab order' }, { zone: 'lab', tag: 'sample' }], outcome: 'order to lab' },
    { steps: [{ zone: 'lab', tag: 'abnormal / critical flags' }, { zone: 'opd', tag: 'doctor alerted' }], outcome: 'doctor decides' },
    { steps: [{ zone: 'lab', tag: 'report' }], outcome: 'report on WhatsApp' },
    { steps: [{ zone: 'ipd', tag: 'ward order' }, { zone: 'lab', tag: 'result' }], outcome: 'result in the patient file' },
  ],
  description:
    'Lab orders and samples flow into Akeera Labs: abnormal and critical values are flagged against the lab’s own reference ranges, the doctor is alerted, and reports go out on WhatsApp.',
};

export const pharmacy: SceneConfig = {
  id: 'pharmacy',
  name: 'Pharmacy',
  accent: PHARMACY,
  seed: 67,
  labels: { input: 'supplier invoices · Rx · stock', core: CORE, floor: 'your pharmacy', outcome: 'outcomes' },
  zones: PHARMACY_ZONES,
  beats: [
    { steps: [{ zone: 'purchase', tag: 'AI invoice reading' }, { zone: 'store', tag: 'stock in' }], outcome: 'stock updated' },
    { steps: [{ zone: 'store', tag: 'Smart PO' }, { zone: 'purchase', tag: 'order' }], outcome: 'purchase order ready' },
    { steps: [{ zone: 'counter', tag: 'barcode / QR' }, { zone: 'accounts', tag: 'GST' }], outcome: 'GST bill' },
    { steps: [{ zone: 'store', tag: 'dead stock' }], outcome: 'dead stock flagged' },
    { steps: [{ zone: 'counter', tag: 'H / H1' }], outcome: 'schedule H/H1 record' },
  ],
  description:
    'Supplier invoices, prescriptions and stock flow into Akeera Pharmacy: AI invoice reading, Smart PO, barcode billing with GST, dead-stock alerts and H/H1 records.',
};

export const SCENES = [common, opd, ipd, billing, lab, pharmacy];
