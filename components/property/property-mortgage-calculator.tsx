'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, ChevronDown, Loader2, Search } from 'lucide-react';
import { formatMoney, monthlyPayment } from '@/lib/property-utils';
import { RISK_WARNING } from '@/lib/broker-constants';
import type { BoeRates, LenderCriteria, LtvBand } from '@/lib/mortgage-data';

const BANDS: LtvBand[] = [60, 75, 85, 90, 95];
const CONSENT = 'I agree that Homeverb may pass these details and this enquiry to an FCA-authorised mortgage broker, who may contact me about it.';

type Props = {
  propertyId?: string;
  propertyPrice: number;
  propertyTitle?: string;
  postcode?: string;
  boeRates: BoeRates;
  lenderCriteria: LenderCriteria;
};

const pillTone = (accepted: string) =>
  /^mainstream/i.test(accepted) ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-amber-50 text-amber-800 ring-amber-200';

export function PropertyMortgageCalculator({ propertyId, propertyPrice, propertyTitle, postcode, boeRates, lenderCriteria }: Props) {
  const [depositPct, setDepositPct] = useState(10);
  const [depositText, setDepositText] = useState(String(Math.round(propertyPrice * 0.1)));
  const [years, setYears] = useState(25);
  const [fixed, setFixed] = useState<2 | 5>(2);
  const [rateEdit, setRateEdit] = useState(false);
  const [rateOverride, setRateOverride] = useState<string>('');
  const [checkOpen, setCheckOpen] = useState(false);
  const [scenarioId, setScenarioId] = useState('');
  const [query, setQuery] = useState('');
  const [listOpen, setListOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [f, setF] = useState({ name: '', email: '', phone: '', consent: false, website: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [err, setErr] = useState('');

  const deposit = Math.round((propertyPrice * depositPct) / 100);
  const loan = Math.max(0, propertyPrice - deposit);
  const ltv = 100 - depositPct;
  const band = (BANDS.find((b) => ltv <= b) ?? 95) as LtvBand;
  const avgRate = boeRates.rates[fixed][band];
  const overrideNum = Number(rateOverride);
  const rate = rateOverride !== '' && Number.isFinite(overrideNum) && overrideNum >= 0 && overrideNum <= 20 ? overrideNum : avgRate;
  const monthly = Math.round(monthlyPayment(loan, rate, years));
  const approx = boeRates.approx[fixed].includes(band);

  const scenarios = lenderCriteria.scenarios;
  const scenario = scenarios.find((s) => s.id === scenarioId) || null;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? scenarios.filter((s) => `${s.title} ${s.group}`.toLowerCase().includes(q)) : scenarios;
  }, [query, scenarios]);

  const minDeposit = scenario?.maxLtv != null ? Math.ceil(100 - scenario.maxLtv) : null;
  const belowMax = minDeposit != null && depositPct < minDeposit;

  function setPct(p: number) {
    const c = Math.min(60, Math.max(5, p));
    setDepositPct(c);
    setDepositText(String(Math.round((propertyPrice * c) / 100)));
  }
  function onAmount(v: string) {
    const digits = v.replace(/[^0-9]/g, '');
    setDepositText(digits);
    const n = Number(digits);
    if (n > 0) setDepositPct(Math.min(60, Math.max(5, (n / propertyPrice) * 100)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending'); setErr('');
    try {
      const res = await fetch('/api/broker-leads', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.name, email: f.email, phone: f.phone, website: f.website, consent: f.consent, consentText: CONSENT,
          propertyId, propertyTitle, postcode, propertyPrice, depositAmount: deposit, depositPercent: Number(depositPct.toFixed(2)),
          ltv: Number(ltv.toFixed(2)), termYears: years, fixedYears: fixed, estimatedRate: rate,
          scenario: scenario ? { id: scenario.id, title: scenario.title } : null,
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.success) { setErr(j.error || 'Sorry, that did not send. Please try again.'); setState('error'); return; }
      setState('done');
    } catch {
      setErr('Could not reach Homeverb. Please check your connection and try again.'); setState('error');
    }
  }

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600';
  const seg = (on: boolean) => `flex-1 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${on ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`;
  const ctaLabel = scenario && scenarioId ? `Talk to a broker about: ${scenario.title}` : `Get a quote from a mortgage broker (UK average ${avgRate.toFixed(2)}%)`;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-base font-semibold text-slate-900">Mortgage estimate</h3>

      <div className="mt-3 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-slate-600">Deposit (£)
            <input inputMode="numeric" className={input} value={depositText} onChange={(e) => onAmount(e.target.value)} onBlur={() => setPct(depositPct)} aria-label="Deposit in pounds" />
          </label>
          <label className="text-xs font-medium text-slate-600">Deposit (%)
            <input type="number" min={5} max={60} step={0.5} className={input} value={Number(depositPct.toFixed(1))} onChange={(e) => setPct(Number(e.target.value) || 5)} aria-label="Deposit percentage" />
          </label>
        </div>
        <input type="range" min={5} max={60} step={0.5} value={depositPct} onChange={(e) => setPct(Number(e.target.value))} className="w-full accent-teal-700" aria-label="Deposit slider" />

        <label className="block text-xs font-medium text-slate-600">Mortgage term
          <select className={input} value={years} onChange={(e) => setYears(Number(e.target.value))}>
            {Array.from({ length: 36 }, (_, i) => i + 5).map((y) => <option key={y} value={y}>{y} years</option>)}
          </select>
        </label>

        <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Fixed rate length">
          <button type="button" className={seg(fixed === 2)} onClick={() => setFixed(2)} aria-pressed={fixed === 2}>2-year fixed</button>
          <button type="button" className={seg(fixed === 5)} onClick={() => setFixed(5)} aria-pressed={fixed === 5}>5-year fixed</button>
        </div>
      </div>

      <div className="mt-4 rounded-lg bg-slate-50 p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs text-slate-500">Estimated monthly payment</p>
          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200">{ltv.toFixed(0)}% LTV</span>
        </div>
        <p className="text-3xl font-bold text-slate-900">{formatMoney(monthly)}<span className="text-sm font-medium text-slate-500">/mo</span></p>
        <dl className="mt-2 space-y-1 text-xs text-slate-600">
          <div className="flex justify-between"><dt>Loan amount</dt><dd className="font-medium">{formatMoney(loan)}</dd></div>
          <div className="flex items-center justify-between">
            <dt>Rate {rateOverride !== '' && rate !== avgRate ? '(your figure)' : `(UK average, up to ${band}% LTV)`}</dt>
            <dd className="font-medium">
              {rateEdit ? (
                <input type="number" step="0.01" min={0} max={20} autoFocus className="w-20 rounded border border-slate-300 px-2 py-0.5 text-right text-xs" value={rateOverride} placeholder={avgRate.toFixed(2)}
                  onChange={(e) => setRateOverride(e.target.value)} onBlur={() => setRateEdit(false)} aria-label="Interest rate override" />
              ) : (
                <>{rate.toFixed(2)}% <button type="button" onClick={() => { setRateEdit(true); if (rateOverride === '') setRateOverride(String(avgRate)); }} className="ml-1 text-teal-700 underline">Edit rate</button></>
              )}
            </dd>
          </div>
        </dl>
        {approx && <p className="mt-1 text-[11px] text-slate-500">The Bank publishes no {fixed}-year {band}% LTV average, so the {band + 5}% LTV figure is used.</p>}
      </div>

      <button type="button" onClick={() => setCheckOpen((o) => !o)} aria-expanded={checkOpen} className="mt-3 flex w-full items-start justify-between gap-2 text-left text-sm font-semibold text-teal-700 hover:underline">
        <span>Self-employed, contractor, gifted deposit, or credit blip? Check eligibility</span>
        <ChevronDown className={`mt-0.5 h-4 w-4 shrink-0 transition-transform ${checkOpen ? 'rotate-180' : ''}`} />
      </button>

      {checkOpen && (
        <div className="mt-2 space-y-3">
          {scenarios.length === 0 ? (
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">Lender criteria are not available right now. A broker can tell you what lenders will accept.</p>
          ) : (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  className={`${input} pl-9`} placeholder={scenario ? scenario.title : 'Standard employed (search 34 situations)'} value={query}
                  onFocus={() => setListOpen(true)} onChange={(e) => { setQuery(e.target.value); setListOpen(true); }}
                  role="combobox" aria-expanded={listOpen} aria-controls="scenario-list" aria-label="Search borrowing situations"
                />
                {listOpen && (
                  <ul id="scenario-list" role="listbox" className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg">
                    <li role="option" aria-selected={!scenarioId} className="cursor-pointer px-3 py-2 hover:bg-slate-50" onClick={() => { setScenarioId(''); setQuery(''); setListOpen(false); }}>Standard employed</li>
                    {filtered.map((s) => (
                      <li key={s.id} role="option" aria-selected={s.id === scenarioId} className="cursor-pointer px-3 py-2 hover:bg-slate-50" onClick={() => { setScenarioId(s.id); setQuery(''); setListOpen(false); }}>
                        {s.title}<span className="block text-[11px] text-slate-500">{s.group}</span>
                      </li>
                    ))}
                    {filtered.length === 0 && <li className="px-3 py-2 text-slate-500">No match</li>}
                  </ul>
                )}
              </div>

              {scenario && (
                <div className="space-y-3 rounded-lg border border-slate-200 p-3">
                  <p className="text-sm font-semibold text-slate-900">{scenario.title}</p>
                  <div>
                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${pillTone(scenario.acceptedBy)}`}>{scenario.acceptedBy}</span>
                    {scenario.sample && <p className="mt-1 text-[11px] text-slate-500">Of the lenders sampled: {scenario.sample}</p>}
                    <p className="mt-1 text-[11px] text-slate-500">Highest LTV a sampled lender publishes: {scenario.maxLtvText || 'not published'}</p>
                  </div>
                  {belowMax && minDeposit != null && (
                    <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p>The sampled lenders go up to {scenario.maxLtv}% LTV for this, which needs a deposit of at least {minDeposit}%.</p>
                        {minDeposit <= 60 && <button type="button" onClick={() => setPct(minDeposit)} className="mt-1 font-semibold underline">Adjust deposit to {minDeposit}%</button>}
                      </div>
                    </div>
                  )}
                  {scenario.documents.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-700">Paperwork lenders usually ask for</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-600">{scenario.documents.map((d, i) => <li key={i}>{d}</li>)}</ul>
                    </div>
                  )}
                  {scenario.notes && <p className="text-xs text-slate-600">{scenario.notes}</p>}
                </div>
              )}
            </>
          )}
        </div>
      )}

      <div className="mt-4">
        {state === 'done' ? (
          <div className="flex gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200" role="status">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <p>Thanks. We have your details and your figures. A person at Homeverb will check your request before it goes to a broker.</p>
          </div>
        ) : !formOpen ? (
          <>
            <button type="button" onClick={() => setFormOpen(true)} className="w-full rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800">{ctaLabel}</button>
            <p className="mt-1.5 text-center text-[11px] text-slate-500">Or <Link href="/mortgage-brokers" className="text-teal-700 underline">browse brokers yourself</Link>.</p>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-2.5 rounded-lg border border-slate-200 p-3">
            <p className="text-xs text-slate-600">Your figures are included: {formatMoney(propertyPrice)} home, {formatMoney(deposit)} deposit ({depositPct.toFixed(1)}%), {years} years, {fixed}-year fixed at {rate.toFixed(2)}%{scenario ? `, ${scenario.title}` : ''}.</p>
            <input className="hidden" tabIndex={-1} autoComplete="off" aria-hidden value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
            <input required className={input} placeholder="Full name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <input required type="email" className={input} placeholder="Email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
            <input type="tel" className={input} placeholder="Phone (optional)" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            <label className="flex gap-2 text-xs text-slate-600">
              <input type="checkbox" required checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-0.5 accent-teal-700" />
              <span>{CONSENT} See our <Link href="/privacy" className="underline">privacy notice</Link>.</span>
            </label>
            {state === 'error' && <p className="text-xs font-medium text-red-700" role="alert">{err}</p>}
            <button disabled={state === 'sending'} className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
              {state === 'sending' && <Loader2 className="h-4 w-4 animate-spin" />}{state === 'sending' ? 'Sending' : 'Send my details'}
            </button>
            <p className="text-[11px] text-slate-500">{RISK_WARNING}</p>
          </form>
        )}
      </div>

      <p className="mt-3 text-[11px] leading-snug text-slate-400">
        Illustrative estimate based on Bank of England average quoted rates ({boeRates.asOfDate}{boeRates.live ? '' : ', last checked'}) and lender criteria reference data via{' '}
        <a href="https://mortgageexplained.co.uk/" target="_blank" rel="noopener noreferrer" className="underline">Mortgage Explained</a> (CC BY 4.0). Averages are not an offer or a rate you will get. Figures are general information, not regulated mortgage advice.
      </p>
    </div>
  );
}
