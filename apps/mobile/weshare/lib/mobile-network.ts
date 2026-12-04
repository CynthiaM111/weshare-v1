export type MobileNetwork = 'MTN_MOMO_RWA' | 'AIRTEL_RWA';

/**
 * Detects the mobile-money network from a Rwandan phone number.
 * Strips a +250 or 250 prefix, then inspects the first three digits.
 */
export function detectNetwork(phone: string): MobileNetwork {
  let local = phone.trim();
  if (local.startsWith('+250')) local = local.slice(4);
  else if (local.startsWith('250')) local = local.slice(3);

  // Local form is 07xxxxxxxx; E.164 after +250 is 7xxxxxxxx — normalize to 07…
  if (!local.startsWith('0')) local = `0${local}`;

  const prefix = local.slice(0, 3);
  if (prefix === '078' || prefix === '079') return 'MTN_MOMO_RWA';
  if (prefix === '073' || prefix === '072') return 'AIRTEL_RWA';
  return 'MTN_MOMO_RWA';
}
