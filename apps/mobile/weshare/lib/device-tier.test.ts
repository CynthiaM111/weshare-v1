import { classifyDeviceTier } from './device-tier';

describe('classifyDeviceTier', () => {
  it('classifies iOS devices as ios', () => {
    expect(classifyDeviceTier({ os: 'iOS', osVersion: '17.4', brand: 'Apple', model: 'iPhone 13' })).toBe('ios');
  });

  it('classifies common African-market budget Android brands as budget_android', () => {
    expect(classifyDeviceTier({ os: 'Android', osVersion: '13', brand: 'TECNO', model: 'SPARK 10C' })).toBe('budget_android');
    expect(classifyDeviceTier({ os: 'Android', osVersion: '13', brand: 'Infinix', model: 'SMART 8' })).toBe('budget_android');
    expect(classifyDeviceTier({ os: 'Android', osVersion: '12', brand: 'itel', model: 'A60' })).toBe('budget_android');
  });

  it('classifies Samsung A0x/A1x/A2x and Redmi A/C series as budget_android', () => {
    expect(classifyDeviceTier({ os: 'Android', osVersion: '14', brand: 'samsung', model: 'SM-A145F' })).toBe('budget_android');
    expect(classifyDeviceTier({ os: 'Android', osVersion: '13', brand: 'Xiaomi', model: 'Redmi 12C' })).toBe('budget_android');
  });

  it('classifies Android <= 12 or <= 3GB RAM as budget_android', () => {
    expect(classifyDeviceTier({ os: 'Android', osVersion: '11', brand: 'samsung', model: 'SM-G991B' })).toBe('budget_android');
    expect(
      classifyDeviceTier({
        os: 'Android',
        osVersion: '14',
        brand: 'Generic',
        model: 'Phone X',
        totalMemoryBytes: 2 * 1024 * 1024 * 1024,
      })
    ).toBe('budget_android');
  });

  it('classifies newer mid/high-range Android devices as mid_android', () => {
    expect(
      classifyDeviceTier({
        os: 'Android',
        osVersion: '14',
        brand: 'samsung',
        model: 'SM-S918B',
        totalMemoryBytes: 8 * 1024 * 1024 * 1024,
      })
    ).toBe('mid_android');
  });

  it('returns unknown for non-mobile OS', () => {
    expect(classifyDeviceTier({ os: 'web', osVersion: null, brand: null, model: null })).toBe('unknown');
  });
});
