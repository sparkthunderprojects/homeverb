const SIDE = ['Overview', 'Enquiries', 'Viewings', 'Offers', 'Valuations', 'Listings', 'Agency page', 'Reviews', 'Team'];
const BADGE: Record<string, number> = { Enquiries: 4, Viewings: 2, Valuations: 1 };
const ROWS = [
  { t: 'Viewing request · 2 bed flat', s: 'Sample enquirer · waiting 12 min', tag: 'New', c: 'bg-amber-100 text-amber-800' },
  { t: 'Valuation request · Detached', s: 'Sample seller · waiting 1 hr', tag: 'Valuation', c: 'bg-sky-100 text-sky-800' },
  { t: 'Offer received · 3 bed terrace', s: 'Sample buyer · £15,000 under asking', tag: 'Offer', c: 'bg-emerald-100 text-emerald-800' },
  { t: 'Enquiry · Office suite to let', s: 'Sample business · waiting 3 hrs', tag: 'New', c: 'bg-amber-100 text-amber-800' },
];

/** A static picture of the agent workspace. Every figure is labelled as sample data. */
export function WorkspacePreview() {
  return (
    <div className="overflow-hidden rounded-2xl bg-slate-50 text-slate-900 shadow-2xl" role="img" aria-label="Sample picture of the Homeverb 360 agent workspace">
      <div className="flex items-center gap-1.5 border-b border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
        <span className="h-2.5 w-2.5 rounded-full bg-slate-200" /><span className="h-2.5 w-2.5 rounded-full bg-slate-200" /><span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
        <span className="ml-2">Your workspace · Sample data</span>
      </div>
      <div className="grid grid-cols-[130px_1fr]">
        <div className="bg-[#0d3a3c] p-3 text-[13px] text-teal-50/90">
          {SIDE.map((x, i) => (
            <div key={x} className={`mb-0.5 flex items-center justify-between rounded-md px-2.5 py-2 ${i === 0 ? 'bg-white/15 font-semibold text-white' : ''}`}>
              {x}{BADGE[x] ? <span className="rounded-full bg-teal-300 px-1.5 text-[11px] font-bold text-[#0d3a3c]">{BADGE[x]}</span> : null}
            </div>
          ))}
        </div>
        <div className="p-4">
          <div className="mb-3 grid grid-cols-4 gap-2">
            {[['Page views', '1,284'], ['Call taps', '96'], ['Enquiries', '41'], ['Waiting', '4']].map(([l, v]) => (
              <div key={l} className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] text-slate-500">{l}<b className="block text-xl text-slate-900">{v}</b></div>
            ))}
          </div>
          {ROWS.map((r) => (
            <div key={r.t} className="mb-2 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px]">
              <div>{r.t}<span className="mt-0.5 block text-xs text-slate-500">{r.s}</span></div>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${r.c}`}>{r.tag}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
