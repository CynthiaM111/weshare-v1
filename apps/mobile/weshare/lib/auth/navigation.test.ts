import {
  bookingConfirmAuthRedirect,
  normalizeAuthRedirect,
  parseAuthRedirectRoute,
} from './redirect';

describe('normalizeAuthRedirect', () => {
  it('falls back to home for missing or auth paths', () => {
    expect(normalizeAuthRedirect(undefined)).toBe('/');
    expect(normalizeAuthRedirect('/auth')).toBe('/');
    expect(normalizeAuthRedirect('/auth/otp')).toBe('/');
  });

  it('keeps safe in-app destinations', () => {
    expect(normalizeAuthRedirect('/bookings')).toBe('/bookings');
    expect(normalizeAuthRedirect(['/profile', '/other'])).toBe('/profile');
  });
});

describe('bookingConfirmAuthRedirect', () => {
  it('encodes the ride id into the confirm path', () => {
    expect(bookingConfirmAuthRedirect('ride-1')).toBe(
      '/bookings/confirm?rideId=ride-1'
    );
  });
});

describe('parseAuthRedirectRoute', () => {
  it('parses booking confirm with rideId', () => {
    expect(parseAuthRedirectRoute('/bookings/confirm?rideId=abc')).toEqual({
      pathname: '/bookings/confirm',
      params: { rideId: 'abc' },
    });
  });

  it('returns the raw path when there is no special query', () => {
    expect(parseAuthRedirectRoute('/my-rides')).toEqual({
      pathname: '/my-rides',
    });
  });
});
