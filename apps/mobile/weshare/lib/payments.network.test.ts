import { haversineDistance } from './geo';
import { detectNetwork } from './mobile-network';

describe('detectNetwork', () => {
  it('maps MTN prefixes 078 and 079', () => {
    expect(detectNetwork('+250781234567')).toBe('MTN_MOMO_RWA');
    expect(detectNetwork('+250791234567')).toBe('MTN_MOMO_RWA');
    expect(detectNetwork('0781234567')).toBe('MTN_MOMO_RWA');
  });

  it('maps Airtel prefixes 072 and 073', () => {
    expect(detectNetwork('+250721234567')).toBe('AIRTEL_RWA');
    expect(detectNetwork('+250731234567')).toBe('AIRTEL_RWA');
  });

  it('defaults unknown prefixes to MTN', () => {
    expect(detectNetwork('+250701234567')).toBe('MTN_MOMO_RWA');
  });
});

describe('haversineDistance', () => {
  it('returns 0 for identical coordinates', () => {
    expect(haversineDistance(-1.9441, 30.0619, -1.9441, 30.0619)).toBe(0);
  });

  it('returns a small distance for nearby Kigali points', () => {
    const km = haversineDistance(-1.9441, 30.0619, -1.9536, 30.0606);
    expect(km).toBeGreaterThan(0.5);
    expect(km).toBeLessThan(2);
  });

  it('returns a larger distance across the city', () => {
    const km = haversineDistance(-1.9441, 30.0619, -1.9706, 30.1044);
    expect(km).toBeGreaterThan(4);
    expect(km).toBeLessThan(12);
  });
});
