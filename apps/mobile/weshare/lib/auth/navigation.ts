import { getProfile } from './users';
import {
  normalizeAuthRedirect,
  parseAuthRedirectRoute,
  type PostLoginRoute,
} from './redirect';
import { loadSession } from './session';

export {
  bookingConfirmAuthRedirect,
  normalizeAuthRedirect,
  parseAuthRedirectRoute,
  type PostLoginRoute,
} from './redirect';

/** Where to send the user after OTP succeeds or when they already have a session. */
export async function resolvePostLoginRoute(
  redirect?: string | string[]
): Promise<PostLoginRoute> {
  const dest = normalizeAuthRedirect(redirect);
  const session = await loadSession();
  if (!session) {
    return { pathname: '/auth' };
  }

  const profile = await getProfile(session.userId);
  if (!profile?.fullName?.trim()) {
    return { pathname: '/auth/signup', params: { redirect: dest } };
  }

  return parseAuthRedirectRoute(dest);
}
