/** Opens the sign-in panel from anywhere on the public site. `redirect` is where to go after signing in (default: stay on the same page). */
export const SIGNIN_EVENT = 'hv:open-signin';
export function openSignIn(redirect?: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SIGNIN_EVENT, { detail: { redirect } }));
}
