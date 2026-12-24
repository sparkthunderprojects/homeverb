// Pure helpers and the data loader for the agent calendar. No React in here.

export type CalKind = 'viewing' | 'valuation' | 'meeting' | 'photos' | 'other' | 'deadline';
export type Recurrence = { freq: 'daily' | 'weekdays' | 'weekly' | 'fortnightly' | 'monthly'; until?: string | null };
export const REPEAT_LABEL: Record<Recurrence['freq'], string> = { daily: 'Every day', weekdays: 'Every weekday', weekly: 'Every week', fortnightly: 'Every two weeks', monthly: 'Every month' };

export type CalItem = {
  id: string;
  src: 'viewing' | 'event' | 'offer';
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
  /** Where to send an update about this viewing (the visitor's own address), if we have one. */
  email: string | null;
  /** Events that repeat: the row's own id and rule. Each occurrence has an id like e:<uuid>@2027-01-04. */
  seriesId: string | null;
  recurrence: Recurrence | null;
  /** Viewings: keys, second negotiator, and what the buyer told us when they enquired. */
  keyOutAt: Date | null;
  keyBackAt: Date | null;
  needsTwo: boolean;
  secondAssignedTo: string | null;
  valuationRequestId: string | null;
  buyer: { position: string | null; mortgage: string | null; timeframe: string | null } | null;
};
const NO_VIEWING = { keyOutAt: null, keyBackAt: null, needsTwo: false, secondAssignedTo: null, valuationRequestId: null, buyer: null };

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
    if (it.allDay || it.status === 'cancelled') continue;
    for (const k of [it.assignedTo, it.needsTwo ? it.secondAssignedTo : null]) {
      if (k) (by.get(k) || by.set(k, []).get(k)!).push(it);
    }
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

// ---------- repeating events ----------
function nextOccurrence(d: Date, freq: Recurrence['freq']): Date {
  const h = d.getHours(), m = d.getMinutes();
  let n: Date;
  if (freq === 'daily') n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, h, m);
  else if (freq === 'weekdays') { n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, h, m); while (n.getDay() === 0 || n.getDay() === 6) n = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, h, m); }
  else if (freq === 'weekly') n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7, h, m);
  else if (freq === 'fortnightly') n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 14, h, m);
  else n = new Date(d.getFullYear(), d.getMonth() + 1, d.getDate(), h, m);
  return n;
}
/** Every occurrence of a repeating event that starts between from and to. Stops at the end date, and after 800 steps. */
export function expandSeries(start: Date, end: Date, r: Recurrence, from: Date, to: Date): { start: Date; end: Date }[] {
  const out: { start: Date; end: Date }[] = [];
  const len = end.getTime() - start.getTime();
  const until = r.until ? new Date(`${r.until}T23:59:59`) : null;
  let cur = start;
  for (let i = 0; i < 800 && cur < to; i++) {
    if (until && cur > until) break;
    if (new Date(cur.getTime() + len) >= from) out.push({ start: cur, end: new Date(cur.getTime() + len) });
    cur = nextOccurrence(cur, r.freq);
  }
  return out;
}

// ---------- data ----------
const label = (p: any) => [p?.address_line_1, p?.town].filter(Boolean).join(', ') || null;
const OPEN_OFFER = ['new', 'passed_on', 'countered'];

/** One round of queries for a date range. Works with the server or the browser Supabase client. */
export async function loadCalendarRange(sb: any, agencyId: string, from: Date, to: Date, slotMinutes: number) {
  const f = from.toISOString(), t = to.toISOString();
  const [v, e, rec, tk, of] = await Promise.all([
    sb.from('viewings').select('id, visitor_name, visitor_phone, visitor_email, starts_at, status, notes, property_id, enquiry_id, assigned_to, duration_minutes, key_out_at, key_back_at, needs_two, second_assigned_to, valuation_request_id').eq('agency_id', agencyId).gte('starts_at', f).lt('starts_at', t).neq('status', 'cancelled').limit(1500),
    sb.from('agent_events').select('id, kind, title, starts_at, ends_at, all_day, address, notes, assigned_to, property_id, valuation_id, recurrence').eq('agency_id', agencyId).is('recurrence', null).lt('starts_at', t).gte('ends_at', f).limit(1500),
    sb.from('agent_events').select('id, kind, title, starts_at, ends_at, all_day, address, notes, assigned_to, property_id, valuation_id, recurrence').eq('agency_id', agencyId).not('recurrence', 'is', null).lt('starts_at', t).limit(300),
    sb.from('agent_tasks').select('id, title, due_date, assigned_to').eq('agency_id', agencyId).is('done_at', null).gte('due_date', dateKey(from)).lt('due_date', dateKey(to)).limit(1500),
    sb.from('offers').select('id, name, amount, status, property_id, response_deadline').eq('agency_id', agencyId).in('status', OPEN_OFFER).gte('response_deadline', f).lt('response_deadline', t).limit(500),
  ]);
  const vs: any[] = v.data || [], es: any[] = [...(e.data || []), ...(rec.data || [])], os: any[] = of.data || [];
  const pids = Array.from(new Set([...vs.map((x) => x.property_id), ...es.map((x) => x.property_id), ...os.map((x) => x.property_id)].filter(Boolean)));
  const eids = Array.from(new Set(vs.filter((x) => x.enquiry_id).map((x) => x.enquiry_id)));
  const [{ data: ps }, { data: enq }] = await Promise.all([
    pids.length ? sb.from('properties').select('id, address_line_1, town, postcode, latitude, longitude').in('id', pids) : { data: [] as any[] },
    eids.length ? sb.from('enquiries').select('id, email, buyer_position, mortgage_status, move_timeframe').in('id', eids) : { data: [] as any[] },
  ]);
  const pm = new Map<string, any>((ps || []).map((p: any) => [p.id, p]));
  const em = new Map<string, any>((enq || []).map((x: any) => [x.id, x]));
  const items: CalItem[] = [];
  for (const x of vs) {
    const p = pm.get(x.property_id);
    const start = new Date(x.starts_at);
    items.push({
      id: `v:${x.id}`, src: 'viewing', kind: 'viewing', title: `Viewing · ${label(p) || 'no listing linked'}`,
      start, end: new Date(start.getTime() + (x.duration_minutes || slotMinutes || 30) * 60000), allDay: false, status: x.status,
      assignedTo: x.assigned_to, address: label(p), lat: p?.latitude ?? null, lng: p?.longitude ?? null, who: x.visitor_name || null,
      phone: x.visitor_phone || null, notes: x.notes || null, propertyId: x.property_id, enquiryId: x.enquiry_id, valuationId: null,
      email: x.visitor_email || em.get(x.enquiry_id)?.email || null, seriesId: null, recurrence: null,
      keyOutAt: x.key_out_at ? new Date(x.key_out_at) : null, keyBackAt: x.key_back_at ? new Date(x.key_back_at) : null, needsTwo: !!x.needs_two,
      secondAssignedTo: x.second_assigned_to || null, valuationRequestId: x.valuation_request_id || null,
      buyer: em.get(x.enquiry_id) ? { position: em.get(x.enquiry_id).buyer_position || null, mortgage: em.get(x.enquiry_id).mortgage_status || null, timeframe: em.get(x.enquiry_id).move_timeframe || null } : null,
    });
  }
  for (const x of es) {
    const p = pm.get(x.property_id);
    const base = {
      src: 'event' as const, kind: x.kind as CalKind, title: x.title, allDay: !!x.all_day, status: null, assignedTo: x.assigned_to, address: x.address || label(p),
      lat: p?.latitude ?? null, lng: p?.longitude ?? null, who: null, phone: null, notes: x.notes || null, propertyId: x.property_id, enquiryId: null, valuationId: x.valuation_id, email: null, ...NO_VIEWING,
    };
    const s0 = new Date(x.starts_at), e0 = new Date(x.ends_at);
    if (x.recurrence) {
      for (const o of expandSeries(s0, e0, x.recurrence as Recurrence, from, to)) items.push({ ...base, id: `e:${x.id}@${dateKey(o.start)}`, start: o.start, end: o.end, seriesId: x.id, recurrence: x.recurrence });
    } else items.push({ ...base, id: `e:${x.id}`, start: s0, end: e0, seriesId: null, recurrence: null });
  }
  for (const x of os) {
    const p = pm.get(x.property_id);
    const start = new Date(x.response_deadline);
    items.push({
      id: `o:${x.id}`, src: 'offer', kind: 'deadline', title: `Reply due: £${Number(x.amount).toLocaleString('en-GB')} offer${label(p) ? ' · ' + label(p) : ''}`,
      start, end: new Date(start.getTime() + 15 * 60000), allDay: false, status: x.status, assignedTo: null, address: label(p), lat: null, lng: null,
      who: x.name || null, phone: null, notes: null, propertyId: x.property_id, enquiryId: null, valuationId: null, email: null, seriesId: null, recurrence: null, ...NO_VIEWING,
    });
  }
  return { items, tasks: (tk.data || []) as CalTask[] };
}

// ---------- changes ----------
export type Notice = { viewingId: string; action: 'confirmed' | 'moved' | 'cancelled'; name: string | null; email: string | null; phone?: string | null; when?: Date };

/** Save a new start and end for a viewing or an event. For a repeating event the whole series moves by the same amount. Returns true on success. */
export async function moveItem(sb: any, it: CalItem, ns: Date, ne: Date): Promise<boolean> {
  if (it.src === 'viewing') {
    const patch: Record<string, unknown> = { starts_at: ns.toISOString() };
    if (mins(ns, ne) !== mins(it.start, it.end)) patch.duration_minutes = Math.max(5, Math.min(480, mins(ns, ne)));
    const { error } = await sb.from('viewings').update(patch).eq('id', it.id.slice(2));
    return !error;
  }
  if (it.src === 'event') {
    const id = (it.seriesId || it.id.slice(2)).split('@')[0];
    if (it.seriesId) {
      const { data } = await sb.from('agent_events').select('starts_at').eq('id', id).maybeSingle();
      if (!data) return false;
      const shifted = new Date(new Date(data.starts_at).getTime() + (ns.getTime() - it.start.getTime()));
      const { error } = await sb.from('agent_events').update({ starts_at: shifted.toISOString(), ends_at: new Date(shifted.getTime() + (ne.getTime() - ns.getTime())).toISOString() }).eq('id', id);
      return !error;
    }
    const { error } = await sb.from('agent_events').update({ starts_at: ns.toISOString(), ends_at: ne.toISOString() }).eq('id', id);
    return !error;
  }
  return false;
}
