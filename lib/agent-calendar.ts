// Pure helpers and the data loader for the agent calendar. No React in here.

export type CalKind = 'viewing' | 'valuation' | 'meeting' | 'photos' | 'other';

export type CalItem = {
  id: string;
  src: 'viewing' | 'event';
  kind: CalKind;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  /** Viewings only: requested | booked | done | no_show */
  status: string | null;
  assignedTo: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  who: string | null;
  phone: string | null;
  notes: string | null;
  propertyId: string | null;
  enquiryId: string | null;
  valuationId: string | null;
};

export type CalTask = { id: string; title: string; due_date: string | null; assigned_to: string | null };
export type Profile = { id: string; name: string };

export const HOUR_PX = 54;

// ---------- dates (all in the browser's local time) ----------
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());
export const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const startOfWeek = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const p2 = (n: number) => String(n).padStart(2, '0');
export const dateKey = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const fmtTime = (d: Date) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const toLocalInput = (d: Date) => `${dateKey(d)}T${fmtTime(d)}`;
export const mins = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 60000);
export function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - y0.getTime()) / 86400000 + 1) / 7);
}

// England and Wales bank holidays, from gov.uk/bank-holidays (substitute days included).
export const BANK_HOLIDAYS: Record<string, string> = {
  '2026-12-25': 'Christmas Day', '2026-12-28': 'Boxing Day (substitute)',
  '2027-01-01': "New Year's Day", '2027-03-26': 'Good Friday', '2027-03-29': 'Easter Monday', '2027-05-03': 'Early May bank holiday',
  '2027-05-31': 'Spring bank holiday', '2027-08-30': 'Summer bank holiday', '2027-12-27': 'Christmas Day (substitute)', '2027-12-28': 'Boxing Day (substitute)',
  '2028-01-03': "New Year's Day (substitute)", '2028-04-14': 'Good Friday', '2028-04-17': 'Easter Monday', '2028-05-01': 'Early May bank holiday',
  '2028-05-29': 'Spring bank holiday', '2028-08-28': 'Summer bank holiday', '2028-12-25': 'Christmas Day', '2028-12-26': 'Boxing Day',
};

// ---------- layout ----------
/** Side-by-side lanes for items that overlap in time within one day. */
export function layoutLanes(items: CalItem[]): Map<string, { lane: number; lanes: number }> {
  const out = new Map<string, { lane: number; lanes: number }>();
  const sorted = [...items].sort((a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime());
  let cluster: CalItem[] = [];
  let clusterEnd = 0;
  const flush = () => {
    if (!cluster.length) return;
    const laneEnds: number[] = [];
    const assigned: [CalItem, number][] = [];
    for (const it of cluster) {
      let l = laneEnds.findIndex((e) => e <= it.start.getTime());
      if (l < 0) { l = laneEnds.length; laneEnds.push(0); }
      laneEnds[l] = it.end.getTime();
      assigned.push([it, l]);
    }
    for (const [it, l] of assigned) out.set(it.id, { lane: l, lanes: laneEnds.length });
    cluster = [];
  };
  for (const it of sorted) {
    if (cluster.length && it.start.getTime() >= clusterEnd) flush();
    cluster.push(it);
    clusterEnd = Math.max(clusterEnd, it.end.getTime());
  }
  flush();
  return out;
}

/** Items of the same person that overlap in time. */
export function findClashes(items: CalItem[]): Set<string> {
  const bad = new Set<string>();
  const by = new Map<string, CalItem[]>();
  for (const it of items) {
    if (it.allDay || !it.assignedTo || it.status === 'cancelled') continue;
    const k = it.assignedTo;
    (by.get(k) || by.set(k, []).get(k)!).push(it);
  }
  for (const list of Array.from(by.values())) {
    list.sort((a, b) => a.start.getTime() - b.start.getTime());
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length && list[j].start < list[i].end; j++) { bad.add(list[i].id); bad.add(list[j].id); }
    }
  }
  return bad;
}

const rad = (x: number) => (x * Math.PI) / 180;
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
/** A rough drive time: straight-line distance, a road factor and a town speed. An estimate only. */
export const estimateDriveMinutes = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.max(3, Math.round(((km(a, b) * 1.35) / 30) * 60));

export type TravelHop = { fromId: string; toId: string; minutes: number; gap: number };
/** Travel between back-to-back stops of the same person on the same day. */
export function travelHops(items: CalItem[]): TravelHop[] {
  const hops: TravelHop[] = [];
  const by = new Map<string, CalItem[]>();
  for (const it of items) {
    if (it.allDay || it.lat == null || it.lng == null) continue;
    const k = `${it.assignedTo || 'x'}|${dateKey(it.start)}`;
    (by.get(k) || by.set(k, []).get(k)!).push(it);
  }
  for (const list of Array.from(by.values())) {
    list.sort((a, b) => a.start.getTime() - b.start.getTime());
    for (let i = 0; i + 1 < list.length; i++) {
      const a = list[i], b = list[i + 1];
      const gap = mins(a.end, b.start);
      if (gap < 0 || gap > 120) continue;
      const m = estimateDriveMinutes({ lat: a.lat!, lng: a.lng! }, { lat: b.lat!, lng: b.lng! });
      hops.push({ fromId: a.id, toId: b.id, minutes: m, gap });
    }
  }
  return hops;
}

// ---------- data ----------
const label = (p: any) => [p?.address_line_1, p?.town].filter(Boolean).join(', ') || null;

/** One round of queries for a date range. Works with the server or the browser Supabase client. */
export async function loadCalendarRange(sb: any, agencyId: string, from: Date, to: Date, slotMinutes: number) {
  const f = from.toISOString(), t = to.toISOString();
  const [v, e, tk] = await Promise.all([
    sb.from('viewings').select('id, visitor_name, visitor_phone, starts_at, status, notes, property_id, enquiry_id, assigned_to, duration_minutes').eq('agency_id', agencyId).gte('starts_at', f).lt('starts_at', t).neq('status', 'cancelled').limit(1500),
    sb.from('agent_events').select('id, kind, title, starts_at, ends_at, all_day, address, notes, assigned_to, property_id, valuation_id').eq('agency_id', agencyId).lt('starts_at', t).gte('ends_at', f).limit(1500),
    sb.from('agent_tasks').select('id, title, due_date, assigned_to').eq('agency_id', agencyId).is('done_at', null).gte('due_date', dateKey(from)).lt('due_date', dateKey(to)).limit(1500),
  ]);
  const vs: any[] = v.data || [], es: any[] = e.data || [];
  const pids = Array.from(new Set([...vs.map((x) => x.property_id), ...es.map((x) => x.property_id)].filter(Boolean)));
  const { data: ps } = pids.length ? await sb.from('properties').select('id, address_line_1, town, postcode, latitude, longitude').in('id', pids) : { data: [] as any[] };
  const pm = new Map<string, any>((ps || []).map((p: any) => [p.id, p]));
  const items: CalItem[] = [];
  for (const x of vs) {
    const p = pm.get(x.property_id);
    const start = new Date(x.starts_at);
    items.push({
      id: `v:${x.id}`, src: 'viewing', kind: 'viewing', title: `Viewing · ${label(p) || 'no listing linked'}`,
      start, end: new Date(start.getTime() + (x.duration_minutes || slotMinutes || 30) * 60000), allDay: false, status: x.status,
      assignedTo: x.assigned_to, address: label(p), lat: p?.latitude ?? null, lng: p?.longitude ?? null, who: x.visitor_name || null,
      phone: x.visitor_phone || null, notes: x.notes || null, propertyId: x.property_id, enquiryId: x.enquiry_id, valuationId: null,
    });
  }
  for (const x of es) {
    const p = pm.get(x.property_id);
    items.push({
      id: `e:${x.id}`, src: 'event', kind: x.kind, title: x.title, start: new Date(x.starts_at), end: new Date(x.ends_at), allDay: !!x.all_day, status: null,
      assignedTo: x.assigned_to, address: x.address || label(p), lat: p?.latitude ?? null, lng: p?.longitude ?? null, who: null, phone: null,
      notes: x.notes || null, propertyId: x.property_id, enquiryId: null, valuationId: x.valuation_id,
    });
  }
  return { items, tasks: (tk.data || []) as CalTask[] };
}
