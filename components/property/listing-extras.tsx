import { CalendarPlus, TrendingDown, TrendingUp, Tag } from 'lucide-react';
import { formatMoney, shortDate } from '@/lib/property-utils';

type Hist = { kind: string; price: number | null; status: string | null; recorded_at: string };

export function PriceHistory({ history, listingType, price, achieved, achievedOn, ratio }: {
  history: Hist[]; listingType: string; price: number | null; achieved: number | null; achievedOn: string | null; ratio: { n: number; median_pct: number } | null;
}) {
  const events = history.filter((h) => h.kind !== 'status' || h.status);
  if (events.length < 2 && !achieved && !ratio) return null;
  const label = (h: Hist) =>
    h.kind === 'listed' ? 'Listed' : h.kind === 'reduced' ? 'Reduced' : h.kind === 'increased' ? 'Increased' : `Marked ${h.status}`;
  const diff = achieved && price ? ((achieved - price) / price) * 100 : null;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Price history</h3>
      {achieved != null && (
        <div className="mb-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-800">
          <Tag className="mr-1.5 inline h-4 w-4 text-teal-700" />
          Sold for <strong>{formatMoney(achieved)}</strong>{achievedOn ? ` on ${shortDate(achievedOn)}` : ''}
          {diff != null && Math.abs(diff) >= 0.1 && <>, {Math.abs(diff).toFixed(1)}% {diff < 0 ? 'below' : 'above'} the final asking price</>}
          {diff != null && Math.abs(diff) < 0.1 && <>, in line with the final asking price</>}.
          <span className="block text-xs text-slate-500">From HM Land Registry sold prices.</span>
        </div>
      )}
      {events.length >= 2 && (
        <ol className="space-y-2">
          {events.map((h, i) => {
            const prev = i > 0 ? events[i - 1].price : null;
            const delta = h.price != null && prev != null && h.price !== prev ? h.price - prev : null;
            return (
              <li key={i} className="flex items-center justify-between border-b border-slate-100 pb-2 text-sm">
                <span className="text-slate-600">{shortDate(h.recorded_at)} · {label(h)}</span>
                <span className="flex items-center gap-1.5 font-medium text-slate-900">
                  {h.price != null && formatMoney(h.price)}
                  {delta != null && (delta < 0
                    ? <span className="flex items-center text-xs font-semibold text-emerald-700"><TrendingDown className="mr-0.5 h-3.5 w-3.5" />{formatMoney(Math.abs(delta))}</span>
                    : <span className="flex items-center text-xs font-semibold text-red-600"><TrendingUp className="mr-0.5 h-3.5 w-3.5" />{formatMoney(delta)}</span>)}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {ratio && listingType === 'sale' && (
        <p className="mt-3 text-sm text-slate-700">
          Homes sold in this postcode area on Homeverb went for a median of <strong>{Math.abs(ratio.median_pct)}% {ratio.median_pct < 0 ? 'below' : 'above'}</strong> their final asking price ({ratio.n} sales).
        </p>
      )}
    </section>
  );
}

export function LeaseBox({ p }: { p: any }) {
  if (p.tenure !== 'leasehold' || (p.lease_years == null && p.ground_rent_pa == null && p.service_charge_pa == null)) return null;
  const warn = p.lease_years != null && p.lease_years < 90;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Leasehold costs</h3>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {p.lease_years != null && <div><dt className="text-xs text-slate-500">Years left</dt><dd className="text-lg font-bold text-slate-900">{p.lease_years}</dd></div>}
        {p.ground_rent_pa != null && <div><dt className="text-xs text-slate-500">Ground rent</dt><dd className="text-lg font-bold text-slate-900">{p.ground_rent_pa === 0 ? 'None' : `${formatMoney(p.ground_rent_pa)} a year`}</dd></div>}
        {p.service_charge_pa != null && <div><dt className="text-xs text-slate-500">Service charge</dt><dd className="text-lg font-bold text-slate-900">{formatMoney(p.service_charge_pa)} a year</dd></div>}
      </dl>
      {warn && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Under 90 years left can make the home harder to mortgage and more costly to extend. Ask a solicitor about extension costs before you offer.</p>}
    </section>
  );
}

export function OpenHouse({ p }: { p: any }) {
  if (!p.open_house_end || new Date(p.open_house_end).getTime() < Date.now()) return null;
  const start = new Date(p.open_house_start || p.open_house_end);
  const end = new Date(p.open_house_end);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Homeverb//EN', 'BEGIN:VEVENT', `UID:${p.id}-open@homeverb`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`,
    `SUMMARY:Open house: ${(p.address_line_1 || p.title || 'Property').replace(/[,;\n]/g, ' ')}`, `LOCATION:${[p.address_line_1, p.town, p.postcode].filter(Boolean).join(' ').replace(/[,;\n]/g, ' ')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString('en-GB', { timeZone: 'Europe/London', ...o });
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
      <div className="text-sm text-amber-900">
        <p className="font-semibold">Open house</p>
        <p>{fmt(start, { weekday: 'long', day: 'numeric', month: 'long' })}, {fmt(start, { hour: '2-digit', minute: '2-digit' })} to {fmt(end, { hour: '2-digit', minute: '2-digit' })}. Just turn up, no booking needed.</p>
      </div>
      <a download="open-house.ics" href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white hover:bg-amber-700">
        <CalendarPlus className="h-4 w-4" /> Add to calendar
      </a>
    </div>
  );
}

export function RentVsArea({ rent, beds, town, comps }: { rent: number; beds: number | null; town: string; comps: number[] }) {
  if (comps.length < 5) return null;
  const s = [...comps].sort((a, b) => a - b);
  const med = s[Math.floor(s.length / 2)];
  const pct = ((rent - med) / med) * 100;
  const verdict = Math.abs(pct) < 3 ? 'in line with' : pct < 0 ? 'below' : 'above';
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Rent compared with the area</h3>
      <p className="text-sm text-slate-700">
        At {formatMoney(rent)} a month this is <strong>{Math.abs(pct) < 3 ? '' : `${Math.abs(Math.round(pct))}% `}{verdict}</strong> the median of {formatMoney(med)} for {comps.length} similar{beds != null ? ` ${beds} bed` : ''} rentals listed in {town} on Homeverb.
      </p>
      <p className="mt-1 text-xs text-slate-500">Asking rents on this site only, not a valuation.</p>
    </section>
  );
}
