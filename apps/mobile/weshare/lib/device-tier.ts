export type DeviceTier = 'budget_android' | 'mid_android' | 'ios' | 'unknown';

export type DeviceSnapshot = {
  os: string | null;
  osVersion: string | null;
  brand: string | null;
  model: string | null;
  totalMemoryBytes?: number | null;
  deviceYearClass?: number | null;
};

const BUDGET_BRANDS = ['tecno', 'infinix', 'itel', 'wiko', 'nokia', 'lava', 'symphony', 'ulefone'];
const BUDGET_MODEL_PATTERNS = [
  /\bsm-a0\d/i,
  /\bsm-a1\d/i,
  /\bsm-a2\d/i,
  /\bsm-m0\d/i,
  /\bsm-m1\d/i,
  /\bgalaxy\s+a0\d/i,
  /\bgalaxy\s+a1\d/i,
  /\bgalaxy\s+a2\d/i,
  /\bredmi\s+[a-z]?\d{1,2}[ac]\b/i,
  /\bredmi\s+go\b/i,
  /\bmoto\s+[eg]\d/i,
  /\bspark\b/i,
  /\bpop\s+\d/i,
  /\bhot\s+\d/i,
  /\bsmart\s+\d/i,
];

const THREE_GB = 3 * 1024 * 1024 * 1024;

/**
 * Classifies a device into a market tier so crash and latency reports can
 * separate budget African-market Android phones from mid-range Android and iOS.
 */
export function classifyDeviceTier(info: DeviceSnapshot): DeviceTier {
  const os = (info.os ?? '').trim().toLowerCase();
  if (os === 'ios' || os === 'ipados') return 'ios';
  if (os !== 'android') return 'unknown';

  const brand = (info.brand ?? '').trim().toLowerCase();
  const model = (info.model ?? '').trim();

  if (BUDGET_BRANDS.some(b => brand.includes(b))) return 'budget_android';
  if (BUDGET_MODEL_PATTERNS.some(re => re.test(model))) return 'budget_android';

  if (typeof info.totalMemoryBytes === 'number' && info.totalMemoryBytes > 0 && info.totalMemoryBytes <= THREE_GB) {
    return 'budget_android';
  }

  const majorOs = parseInt((info.osVersion ?? '').split('.')[0] ?? '', 10);
  if (!Number.isNaN(majorOs) && majorOs > 0 && majorOs <= 12) {
    return 'budget_android';
  }

  if (typeof info.deviceYearClass === 'number' && info.deviceYearClass > 0 && info.deviceYearClass <= 2020) {
    return 'budget_android';
  }

  return 'mid_android';
}
