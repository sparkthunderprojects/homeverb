// "How affordable are homes in <council>?" Published ONS figures, shown with their source and dates. Not a valuation and not advice.
export type AffordabilityData = {
  n: string; reg: string; cn: string; e: number | null; hp: number | null; r: number | null; rl: number | null; rr: number | null; cr: number | null; y: number;
  a: [string, string, number | null, number | null, number | null][];
};

const gbp = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`;
const x1 = (n: number) => `${n.toFixed(1)}x`;
const SHOWN = 10;

function Compare({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className="grid grid-cols-[88px_1fr_48px] items-center gap-3 text-sm sm:grid-cols-[110px_1fr_54px]">
      <span className="text-slate-700">{label}</span>
      <div className="relative h-3 rounded-[2px] bg-slate-100" aria-hidden="true">
        <i className="absolute inset-y-0 left-0 rounded-[2px]" style={{ width: `${Math.min(value / 10, 1) * 100}%`, background: strong ? '#124E50' : '#9bb7b8' }} />
        <b className="absolute -inset-y-1 w-0.5 bg-slate-900" style={{ left: '50%' }} />
      </div>
      <span className="text-right font-bold text-slate-900">{x1(value)}</span>
    </div>
  );
}

function Row({ r }: { r: AffordabilityData['a'][number] }) {
  const [name, , hp, ratio] = r;
  return (
    <li className="grid grid-cols-[1fr_auto_52px] items-center gap-x-3 gap-y-1.5 border-b border-slate-100 py-2.5 text-sm sm:grid-cols-[minmax(0,230px)_84px_1fr_52px] sm:gap-x-4">
      <span className="font-semibold text-slate-900">{name}</span>
      <span className="text-slate-600 sm:order-none">{hp != null ? gbp(hp) : 'No figure'}</span>
      {ratio != null ? (
        <div className="relative order-last col-span-3 h-2.5 rounded-[2px] bg-slate-100 sm:order-none sm:col-span-1" aria-hidden="true">
          <i className="absolute inset-y-0 left-0 rounded-[2px] bg-[#124E50]" style={{ width: `${Math.min(ratio / 18, 1) * 100}%` }} />
          <b className="absolute -inset-y-[3px] w-0.5 bg-slate-900" style={{ left: `${(5 / 18) * 100}%` }} />
        </div>
      ) : <span className="order-last col-span-3 sm:order-none sm:col-span-1" />}
      <span className="text-right font-bold text-slate-900">{ratio != null ? x1(ratio) : '–'}</span>
    </li>
  );
}

export function AffordabilityPanel({ d, place }: { d: AffordabilityData; place: string }) {
  const hasHead = d.r != null && d.hp != null && d.e != null;
  const showRegion = d.rr != null && d.reg && d.reg !== d.cn;
  if (!hasHead && !d.a.length) return null;
  const first = d.a.slice(0, SHOWN), rest = d.a.slice(SHOWN);
  return (
    <section id="affordability" className="scroll-mt-20 rounded-[3px] border border-slate-200 bg-white p-4 sm:p-6 md:col-span-2">
      <h2 className="text-lg font-bold text-[#124E50]">How affordable are homes in {d.n}?</h2>
      <p className="mb-5 mt-1 text-sm leading-relaxed text-slate-600">The Office for National Statistics compares the typical price of a home with the typical full-time pay of people who work in the area. {place !== d.n && <>This is the council area, not {place} alone.</>}</p>
      {hasHead && (
        <>
          <div className="mb-5 flex flex-wrap items-end gap-x-8 gap-y-2">
            <span className="text-5xl font-extrabold leading-none tracking-tight text-[#124E50]">{x1(d.r!)}</span>
            <p className="max-w-lg pb-1 text-sm leading-snug text-slate-700">The typical home sold in {d.n} for {gbp(d.hp!)}, which is {d.r!.toFixed(1)} times the typical full-time pay of {gbp(d.e!)} for people who work in {d.n}.</p>
          </div>
          <div className="space-y-2.5">
            <Compare label={d.n} value={d.r!} strong />
            {showRegion && <Compare label={d.reg} value={d.rr!} />}
            {d.cr != null && <Compare label={d.cn} value={d.cr} />}
          </div>
          <p className="mt-2 flex items-center gap-2 text-xs text-slate-500"><b className="inline-block h-3.5 w-0.5 bg-slate-900" aria-hidden="true" /> ONS treats up to 5 times earnings as affordable</p>
        </>
      )}
      {d.a.length > 0 && (
        <div className={hasHead ? 'mt-6 border-t border-slate-200 pt-5' : ''}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 className="text-base font-bold text-[#124E50]">Neighbourhoods in {d.n}</h3>
            <span className="text-xs text-slate-500">Typical sale price and ratio, A to Z</span>
          </div>
          <ul>{first.map((r) => <Row key={r[1]} r={r} />)}</ul>
          {rest.length > 0 && (
            <details className="group">
              <summary className="mt-3 cursor-pointer text-sm font-semibold text-teal-800 group-open:hidden">Show all {d.a.length} neighbourhoods</summary>
              <ul>{rest.map((r) => <Row key={r[1]} r={r} />)}</ul>
            </details>
          )}
        </div>
      )}
      <p className="mt-5 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500">
        Source: Office for National Statistics, <a href="https://www.ons.gov.uk/peoplepopulationandcommunity/housing/articles/howaffordablearehomesinyourneighbourhood/2026-03-26" rel="noopener noreferrer" className="underline">How affordable are homes in your neighbourhood?</a>, {d.y}. Prices are the median for sales in the year to September {d.y}; earnings are for March {d.y}. Earnings are for people who work in the council area, so every neighbourhood in {d.n} uses the same earnings figure, which may differ from what residents earn. Neighbourhoods are ONS areas of roughly 5,000 to 15,000 people and may not match local place names. Contains public sector information licensed under the Open Government Licence v3.0.
      </p>
    </section>
  );
}
