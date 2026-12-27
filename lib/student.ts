// Student accommodation helpers. The room helpers have no Homeverb-specific logic so Roomverb can reuse them.
import { haversineMiles } from '@/lib/property-utils';

export const STUDENT_MODES = [
  { value: 'whole', label: 'Whole homes' },
  { value: 'rooms', label: 'Rooms' },
  { value: 'pbsa', label: 'Student halls (PBSA)' },
] as const;
export type StudentMode = 'whole' | 'rooms' | 'pbsa';
export const modeLabel = (m: string | null | undefined) => STUDENT_MODES.find((x) => x.value === m)?.label ?? 'Student let';
export const modeTag = (m: string | null | undefined) => (m === 'rooms' ? 'Individual room' : m === 'pbsa' ? 'Student halls' : 'Whole property');

export const ROOM_TYPES = [
  { value: 'single', label: 'Single room' },
  { value: 'double', label: 'Double room' },
  { value: 'twin', label: 'Twin room' },
  { value: 'ensuite', label: 'En-suite room' },
  { value: 'studio', label: 'Studio' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'other', label: 'Other' },
] as const;
export const roomTypeLabel = (v: string) => ROOM_TYPES.find((r) => r.value === v)?.label ?? v;

export const WITHIN_OPTIONS = [
  { value: 'walk-10', label: '10 min walk', mode: 'walk', min: 10 },
  { value: 'walk-20', label: '20 min walk', mode: 'walk', min: 20 },
  { value: 'bike-15', label: '15 min by bike', mode: 'bike', min: 15 },
  { value: 'bike-25', label: '25 min by bike', mode: 'bike', min: 25 },
  { value: 'bike-40', label: '40 min by bike', mode: 'bike', min: 40 },
] as const;

// Straight-line distance with an allowance for the route: walking 3 mph, cycling 10 mph, routes 1.3x longer. These are estimates, not routed times.
const DETOUR = 1.3;
export const walkMins = (miles: number) => Math.max(1, Math.round((miles * DETOUR * 60) / 3));
export const bikeMins = (miles: number) => Math.max(1, Math.round((miles * DETOUR * 60) / 10));
export const withinToMiles = (value: string) => {
  const o = WITHIN_OPTIONS.find((x) => x.value === value);
  if (!o) return null;
  return (o.min * (o.mode === 'walk' ? 3 : 10)) / 60 / DETOUR;
};
export const milesBetween = haversineMiles;

export type Room = {
  id: string; label: string; room_type: string; rent_pw: number; units: number; units_available: number;
  size_sqm: number | null; ensuite: boolean; bills_included: boolean | null; available_from: string | null; tenancy_months: number | null; sort: number;
};

export type StudentRow = {
  id: string; status: string; price: number | null; title: string | null; address_line_1: string | null; town: string | null; postcode: string | null;
  bedrooms: number | null; latitude: number | null; longitude: number | null; available_from: string | null; created_at: string | null;
  student_mode: StudentMode | null; bills_included: boolean | null; guarantor_required: boolean | null; intl_students_ok: boolean | null;
  tenancy_months: number | null; sharers: number | null; furnished: string | null;
  property_images?: { url: string; position: number }[] | null;
  property_rooms?: Room[] | null;
  agents?: { name: string | null; pbsa?: boolean | null; logo_url?: string | null } | null;
};

export const STUDENT_COLS = `id, status, price, title, address_line_1, town, postcode, bedrooms, latitude, longitude, available_from, created_at, furnished,
  student_mode, bills_included, guarantor_required, intl_students_ok, tenancy_months, sharers,
  property_images (url, position),
  property_rooms (id, label, room_type, rent_pw, units, units_available, size_sqm, ensuite, bills_included, available_from, tenancy_months, sort),
  agents:agency_id!inner (name, pbsa, status, logo_url)`;

/** Weekly rent for one person. Rooms and halls: the cheapest room still free. Whole homes: the monthly rent split between the sharers. */
export function perPersonPw(p: StudentRow): number | null {
  const rooms = p.property_rooms || [];
  if (p.student_mode === 'rooms' || p.student_mode === 'pbsa') {
    if (!rooms.length) return null;
    const free = rooms.filter((r) => r.units_available > 0);
    const pool = free.length ? free : rooms;
    return Math.min(...pool.map((r) => r.rent_pw));
  }
  const n = p.sharers || p.bedrooms || 0;
  if (!p.price || !n) return null;
  return Math.round((p.price * 12) / 52 / n);
}
export const hasFreeRoom = (p: StudentRow) => (p.property_rooms || []).some((r) => r.units_available > 0);
export const earliestStart = (p: StudentRow): string | null => {
  const ds = [p.available_from, ...(p.property_rooms || []).filter((r) => r.units_available > 0).map((r) => r.available_from)].filter(Boolean) as string[];
  return ds.length ? ds.sort()[0] : null;
};
export const roomsBills = (p: StudentRow): boolean | null => {
  const rooms = p.property_rooms || [];
  if ((p.student_mode === 'rooms' || p.student_mode === 'pbsa') && rooms.length) {
    const v = rooms.map((r) => (r.bills_included ?? p.bills_included));
    return v.every((x) => x === true) ? true : v.every((x) => x === false) ? false : v.some((x) => x === true) ? null : p.bills_included;
  }
  return p.bills_included;
};
export const monthOptions = (count = 18) => {
  const out: { value: string; label: string }[] = [];
  const d = new Date(); d.setDate(1);
  for (let i = 0; i < count; i++) {
    out.push({ value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) });
    d.setMonth(d.getMonth() + 1);
  }
  return out;
};
export const gbp = (n: number) => `£${n.toLocaleString('en-GB')}`;
