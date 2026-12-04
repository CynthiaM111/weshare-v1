import {
  isSupabaseAuthTestPhone,
  isValidE164,
  SUPABASE_AUTH_TEST_OTP,
  toE164,
} from './phone';

describe('toE164', () => {
  it('normalizes local Rwanda numbers with a leading 0', () => {
    expect(toE164('0781234567')).toBe('+250781234567');
  });

  it('keeps numbers that already include +', () => {
    expect(toE164('+250781234567')).toBe('+250781234567');
  });

  it('converts 00 international prefix', () => {
    expect(toE164('00250781234567')).toBe('+250781234567');
  });

  it('rejects empty or too-short input', () => {
    expect(toE164('')).toBeNull();
    expect(toE164('123')).toBeNull();
  });
});

describe('isValidE164', () => {
  it('accepts standard E.164 phones', () => {
    expect(isValidE164('+250781234567')).toBe(true);
  });

  it('rejects missing + or too-short numbers', () => {
    expect(isValidE164('250781234567')).toBe(false);
    expect(isValidE164('+25012')).toBe(false);
  });
});

describe('Supabase auth test phones', () => {
  it('recognizes +250780000001–006 and the fixed OTP', () => {
    expect(SUPABASE_AUTH_TEST_OTP).toBe('123456');
    expect(isSupabaseAuthTestPhone('+250780000001')).toBe(true);
    expect(isSupabaseAuthTestPhone('+250780000006')).toBe(true);
    expect(isSupabaseAuthTestPhone('+250780000007')).toBe(false);
    expect(isSupabaseAuthTestPhone('+250781234567')).toBe(false);
  });
});
