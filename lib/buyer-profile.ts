/** Optional details a buyer can share once, so agents can reply to the people who are ready first. */
export const POSITIONS = [
  { v: 'first_time', l: 'First-time buyer' },
  { v: 'selling', l: 'I have a home to sell' },
  { v: 'chain_free', l: 'No property to sell' },
  { v: 'cash', l: 'Cash buyer' },
  { v: 'investor', l: 'Investor' },
  { v: 'renting', l: 'Currently renting' },
] as const;
export const MORTGAGES = [
  { v: 'aip', l: 'Mortgage agreed in principle' },
  { v: 'not_started', l: 'Not started yet' },
  { v: 'cash', l: 'Paying cash' },
  { v: 'not_needed', l: 'No mortgage needed' },
] as const;
export const TIMEFRAMES = [
  { v: 'asap', l: 'As soon as possible' },
  { v: '1_3', l: 'In 1 to 3 months' },
  { v: '3_6', l: 'In 3 to 6 months' },
  { v: '6_plus', l: 'In 6 months or more' },
  { v: 'looking', l: 'Just looking' },
] as const;

export type BuyerProfile = { name: string; email: string; phone: string; position: string; mortgage: string; timeframe: string };
const KEY = 'hv-buyer-profile';
const empty: BuyerProfile = { name: '', email: '', phone: '', position: '', mortgage: '', timeframe: '' };

export function readBuyerProfile(): BuyerProfile {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return empty; }
}
export function saveBuyerProfile(p: BuyerProfile) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: fine */ }
}

export const labelOf = (list: readonly { v: string; l: string }[], v?: string | null) => list.find((x) => x.v === v)?.l || null;
/** True for a buyer who says they can proceed soon: mortgage agreed or cash, moving within three months. */
export const readyToMove = (mortgage?: string | null, timeframe?: string | null) =>
  (mortgage === 'aip' || mortgage === 'cash' || mortgage === 'not_needed') && (timeframe === 'asap' || timeframe === '1_3');
