// Browser-side bookkeeping for shared shortlists: which ones this device knows about, the active one, and the person's name.
export type KnownList = { token: string; name: string };
const LISTS = 'hv_shortlists';
const ACTIVE = 'hv_shortlist_active';
const NAME = 'hv_name';

const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

export const getActive = () => get(ACTIVE);
export const getName = () => get(NAME) || '';
export const setName = (n: string) => set(NAME, n.trim().slice(0, 40));
export function knownLists(): KnownList[] {
  try { return JSON.parse(get(LISTS) || '[]'); } catch { return []; }
}
export function rememberShortlist(token: string, name: string) {
  const l = knownLists().filter((x) => x.token !== token);
  l.unshift({ token, name });
  set(LISTS, JSON.stringify(l.slice(0, 10)));
  set(ACTIVE, token);
}
export function setActive(token: string) { set(ACTIVE, token); }
