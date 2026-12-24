'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { formatMoney, monthlyPayment } from '@/lib/property-utils';
import { RISK_WARNING } from '@/lib/broker-constants';
import type { BoeRates, LenderCriteria, LenderScenario, LtvBand } from '@/lib/mortgage-data';

const BANDS: LtvBand[] = [60, 75, 85, 90, 95];
const CONSENT = 'I agree that Homeverb may pass these details and this enquiry to an FCA-authorised mortgage broker, who may contact me about it.';

type Opt = { label: string; title: string };
type Pill = { key: string; label: string; titles?: string[]; options?: Opt[]; ask?: string };

// Each pill maps to scenario titles in the Mortgage Explained index. Pills with `options` ask a follow-up.
const INCOME: Pill[] = [
  { key: 'employed', label: 'Employed' },
  { key: 'se1', label: 'Self-employed (1 yr)', titles: ['Self-employed, 1 year of accounts'] },
  { key: 'se2', label: 'Self-employed (2+ yrs)', titles: ['Self-employed, 2 years of accounts'] },
  { key: 'sole', label: 'Sole trader', titles: ['Sole trader (net profit)'] },
  { key: 'contractor', label: 'Contractor', ask: 'What kind of contractor?', options: [
    { label: 'Day rate', title: 'Day-rate contractor' }, { label: 'Umbrella company', title: 'Umbrella company contractor' }, { label: 'CIS subcontractor', title: 'CIS subcontractor' }] },
  { key: 'director', label: 'Company director', ask: 'How do you pay yourself?', options: [
    { label: 'Salary plus dividends', title: 'Limited company director (salary plus dividends)' }, { label: 'Salary plus share of profit', title: 'Limited company director (salary plus share of net profit)' }] },
  { key: 'bonus', label: 'Bonus or commission', titles: ['Bonus, commission or overtime'] },
];
const OTHER: Pill[] = [
  { key: 'gifted', label: 'Gifted deposit', titles: ['Gifted deposit'] },
  { key: 'credit', label: 'Credit issues', ask: 'Which best fits?', options: [
    { label: 'Missed payments', title: 'Missed payments' }, { label: 'CCJ, paid off', title: 'CCJ, satisfied' }, { label: 'CCJ, unpaid', title: 'CCJ, unsatisfied' },
    { label: 'Default in last 12 months', title: 'Default, recent (within about 12 months)' }, { label: 'Default 3+ years ago, paid', title: 'Default, old (3 or more years, satisfied)' },
    { label: 'Debt management plan (ongoing)', title: 'Debt management plan (ongoing)' }, { label: 'Debt management plan (settled)', title: 'Debt management plan (settled)' },
    { label: 'IVA completed', title: 'IVA, completed' }, { label: 'Bankruptcy discharged', title: 'Bankruptcy, discharged' }] },
  { key: 'shared', label: 'Shared ownership', titles: ['Shared ownership'] },
  { key: 'rtb', label: 'Right to Buy', titles: ['Right to Buy'] },
  { key: 'newbuild', label: 'New build', titles: ['New build'] },
  { key: 'guarantor', label: 'Guarantor', titles: ['Guarantor'] },
  { key: 'foreign', label: 'Foreign income', titles: ['Foreign income'] },
];

const pillTone = (accepted: string) => (/^mainstream/i.test(accepted) ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-amber-50 text-amber-800 ring-amber-200');

type Props = { propertyId?: string; propertyPrice: number; propertyTitle?: string; postcode?: string; where?: string; boeRates: BoeRates; lenderCriteria: LenderCriteria };

export function MortgageCheck({ propertyId, propertyPrice, propertyTitle, postcode, where, boeRates, lenderCriteria }: Props) {
  const [depositPct, setDepositPct] = useState(10);
  const [depositText, setDepositText] = useState(String(Math.round(propertyPrice * 0.1)));
  const [years, setYears] = useState(25);
  const [fixed, setFixed] = useState<2 | 5>(2);
  const [rateEdit, setRateEdit] = useState(false);
  const [rateOverride, setRateOverride] = useState('');
  const [income, setIncome] = useState<string>('');
  const [incomeOpt, setIncomeOpt] = useState('');
  const [others, setOthers] = useState<string[]>([]);
  const [otherOpts, setOtherOpts] = useState<Record<string, string>>({});
  const [extra, setExtra] = useState<string[]>([]);
  const [browse, setBrowse] = useState(false);
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [f, setF] = useState({ name: '', email: '', phone: '', consent: false, website: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [err, setErr] = useState('');

  const deposit = Math.round((propertyPrice * depositPct) / 100);
  const loan = Math.max(0, propertyPrice - deposit);
  const ltv = 100 - depositPct;
  const band = (BANDS.find((b) => ltv <= b) ?? 95) as LtvBand;
  const avgRate = boeRates.rates[fixed][band];
  const ov = Number(rateOverride);
  const rate = rateOverride !== '' && Number.isFinite(ov) && ov >= 0 && ov <= 20 ? ov : avgRate;
  const monthly = Math.round(monthlyPayment(loan, rate, years));
  const approx = boeRates.approx[fixed].includes(band);

  const scenarios = lenderCriteria.scenarios;
  const byTitle = useMemo(() => new Map(scenarios.map((s) => [s.title.toLowerCase(), s])), [scenarios]);
  const hasData = scenarios.length > 0;

  // Work out which scenarios the pills point to, and the words to show a broker.
  const { matched, labels, pending } = useMemo(() => {
    const titles: string[] = [];
    const labels: string[] = [];
    let pending = '';
    const inc = INCOME.find((p) => p.key === income);
    if (inc) {
      if (inc.options) {
        const o = inc.options.find((x) => x.title === incomeOpt);
        if (o) { titles.push(o.title); labels.push(`${inc.label}: ${o.label}`); } else pending = inc.ask || '';
      } else { labels.push(inc.label); (inc.titles || []).forEach((t) => titles.push(t)); }
    }
    for (const k of others) {
      const p = OTHER.find((x) => x.key === k);
      if (!p) continue;
      if (p.options) {
        const o = p.options.find((x) => x.title === otherOpts[k]);
        if (o) { titles.push(o.title); labels.push(`${p.label}: ${o.label}`); } else pending = pending || p.ask || '';
      } else { labels.push(p.label); (p.titles || []).forEach((t) => titles.push(t)); }
    }
    if (depositPct <= 5.5) titles.push('95% LTV (5% deposit)');
    extra.forEach((t) => titles.push(t));
    const seen = new Set<string>();
    const matched: LenderScenario[] = [];
    for (const t of titles) {
      const s = byTitle.get(t.toLowerCase());
      if (s && !seen.has(s.id)) { seen.add(s.id); matched.push(s); }
    }
    extra.forEach((t) => labels.push(t));
    return { matched, labels, pending };
  }, [income, incomeOpt, others, otherOpts, extra, depositPct, byTitle]);

  const limiting = matched.filter((s) => s.maxLtv != null).sort((a, b) => (a.maxLtv as number) - (b.maxLtv as number))[0] || null;
  const minDeposit = limiting ? Math.ceil(100 - (limiting.maxLtv as number)) : null;
  const belowMax = minDeposit != null && depositPct < minDeposit;
  const situation = labels.length ? labels.join(' + ') : 'Standard employed';
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((s) => !extra.includes(s.title) && (!q || `${s.title} ${s.group}`.toLowerCase().includes(q)));
  }, [query, scenarios, extra]);

  function setPct(p: number) {
    const c = Math.min(60, Math.max(5, p));
    setDepositPct(c);
    setDepositText(String(Math.round((propertyPrice * c) / 100)));
  }
  function onAmount(v: string) {
    const d = v.replace(/[^0-9]/g, '');
    setDepositText(d);
    const n = Number(d);
    if (n > 0) setDepositPct(Math.min(60, Math.max(5, (n / propertyPrice) * 100)));
  }
  const toggleOther = (k: string) => setOthers((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]));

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
          scenario: labels.length ? { id: matched.map((m) => m.id).join(','), title: situation } : null,
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.success) { setErr(j.error || 'Sorry, that did not send. Please try again.'); setState('error'); return; }
      setState('done');
    } catch { setErr('Could not reach Homeverb. Please check your connection and try again.'); setState('error'); }
  }

  const pill = (on: boolean) => `rounded-full border-[1.5px] px-4 py-2 text-sm font-medium transition-colors ${on ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-teal-600'}`;
  const field = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600';
  const incomePill = INCOME.find((p) => p.key === income);

  return (
    <section id="mortgage-check" className="overflow-hidden rounded-2xl border border-slate-200 bg-white" aria-labelledby="mc-title">
      <div className="flex flex-col gap-3 bg-[#0d3a3c] px-5 py-6 text-white sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="mc-title" className="text-2xl font-semibold tracking-tight">Check your mortgage options</h2>
          <p className="mt-1 text-sm text-teal-200">30 seconds. No credit check. Nothing is sent to anyone until you choose.</p>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-teal-100">
          {['FCA-authorised brokers only', 'No credit search', 'You choose what to share'].map((t) => <li key={t}>✓ {t}</li>)}
        </ul>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-7 p-5 sm:p-8 xl:border-r xl:border-slate-200">
          {/* Step 1 */}
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2.5"><span className="grid h-6 w-6 place-items-center rounded-full bg-teal-700 text-xs font-bold text-white">1</span><h3 className="font-semibold">Your numbers</h3><span className="ml-auto text-xs text-slate-500">{formatMoney(propertyPrice)}{where ? ` · ${where}` : ''}</span></div>
            <div className="grid grid-cols-3 gap-3">
              <label className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-500">Deposit
                <input inputMode="numeric" className="block w-full bg-transparent text-lg font-semibold text-slate-900 outline-none" value={depositText} onChange={(e) => onAmount(e.target.value)} onBlur={() => setPct(depositPct)} aria-label="Deposit in pounds" />
              </label>
              <label className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-500">Deposit %
                <input type="number" min={5} max={60} step={0.5} className="block w-full bg-transparent text-lg font-semibold text-slate-900 outline-none" value={Number(depositPct.toFixed(1))} onChange={(e) => setPct(Number(e.target.value) || 5)} aria-label="Deposit percentage" />
              </label>
              <label className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-500">Term
                <select className="block w-full bg-transparent text-lg font-semibold text-slate-900 outline-none" value={years} onChange={(e) => setYears(Number(e.target.value))}>
                  {Array.from({ length: 36 }, (_, i) => i + 5).map((y) => <option key={y} value={y}>{y} years</option>)}
                </select>
              </label>
            </div>
            <input type="range" min={5} max={60} step={0.5} value={depositPct} onChange={(e) => setPct(Number(e.target.value))} className="mt-4 w-full accent-teal-700" aria-label="Deposit slider" />
            <div className="mt-3 flex gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="Fixed rate length">
              {([2, 5] as const).map((y) => <button key={y} type="button" aria-pressed={fixed === y} onClick={() => setFixed(y)} className={`flex-1 rounded-lg py-2 text-sm font-semibold ${fixed === y ? 'bg-teal-700 text-white' : 'text-slate-600'}`}>{y}-year fixed</button>)}
            </div>
          </div>

          {hasData ? (
            <>
              {/* Step 2 */}
              <div>
                <div className="mb-3 flex items-center gap-2.5"><span className="grid h-6 w-6 place-items-center rounded-full bg-teal-700 text-xs font-bold text-white">2</span><h3 className="font-semibold">How do you earn?</h3><span className="ml-auto text-xs text-slate-500">Pick one</span></div>
                <div className="flex flex-wrap gap-2.5" role="group" aria-label="How you earn">
                  {INCOME.map((p) => <button key={p.key} type="button" aria-pressed={income === p.key} className={pill(income === p.key)} onClick={() => { setIncome(income === p.key ? '' : p.key); setIncomeOpt(''); }}>{p.label}</button>)}
                </div>
                {incomePill?.options && (
                  <div className="mt-3 rounded-xl bg-slate-100 p-3"><p className="text-xs text-slate-600">{incomePill.ask}</p>
                    <div className="mt-2 flex flex-wrap gap-2">{incomePill.options.map((o) => <button key={o.title} type="button" aria-pressed={incomeOpt === o.title} className={`${pill(incomeOpt === o.title)} !px-3 !py-1.5 !text-[13px]`} onClick={() => setIncomeOpt(o.title)}>{o.label}</button>)}</div></div>
                )}
              </div>
              {/* Step 3 */}
              <div>
                <div className="mb-3 flex items-center gap-2.5"><span className="grid h-6 w-6 place-items-center rounded-full bg-teal-700 text-xs font-bold text-white">3</span><h3 className="font-semibold">Anything else apply?</h3><span className="ml-auto text-xs text-slate-500">Pick any</span></div>
                <div className="flex flex-wrap gap-2.5" role="group" aria-label="Anything else that applies">
                  {OTHER.map((p) => <button key={p.key} type="button" aria-pressed={others.includes(p.key)} className={pill(others.includes(p.key))} onClick={() => toggleOther(p.key)}>{p.label}</button>)}
                  <button type="button" className={pill(others.length === 0 && extra.length === 0)} onClick={() => { setOthers([]); setOtherOpts({}); setExtra([]); }}>None of these</button>
                </div>
                {OTHER.filter((p) => p.options && others.includes(p.key)).map((p) => (
                  <div key={p.key} className="mt-3 rounded-xl bg-slate-100 p-3"><p className="text-xs text-slate-600">{p.ask}</p>
                    <div className="mt-2 flex flex-wrap gap-2">{p.options!.map((o) => <button key={o.title} type="button" aria-pressed={otherOpts[p.key] === o.title} className={`${pill(otherOpts[p.key] === o.title)} !px-3 !py-1.5 !text-[13px]`} onClick={() => setOtherOpts({ ...otherOpts, [p.key]: o.title })}>{o.label}</button>)}</div></div>
                ))}
                <div className="mt-3 rounded-xl bg-slate-100 px-3 py-2.5 text-xs text-slate-600">
                  <button type="button" onClick={() => setBrowse((b) => !b)} className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline" aria-expanded={browse}>Not listed? Browse all {scenarios.length} situations <ChevronDown className={`h-3.5 w-3.5 transition-transform ${browse ? 'rotate-180' : ''}`} /></button>
                  {extra.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{extra.map((t) => <span key={t} className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-3 py-1 text-xs font-medium text-white">{t}<button type="button" onClick={() => setExtra(extra.filter((x) => x !== t))} aria-label={`Remove ${t}`}><X className="h-3 w-3" /></button></span>)}</div>}
                  {browse && (
                    <div className="mt-2">
                      <div className="relative"><Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input className={`${field} bg-white pl-9`} placeholder="Search, e.g. HMO, expat, guarantor" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search situations" /></div>
                      <ul className="mt-2 max-h-52 overflow-auto rounded-lg border border-slate-200 bg-white text-sm">
                        {filtered.map((s) => <li key={s.id}><button type="button" className="w-full px-3 py-2 text-left hover:bg-slate-50" onClick={() => { setExtra([...extra, s.title]); setQuery(''); }}>{s.title}<span className="block text-[11px] text-slate-500">{s.group}</span></button></li>)}
                        {filtered.length === 0 && <li className="px-3 py-2 text-slate-500">No match</li>}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Lender criteria are not available right now. A broker can tell you what lenders will accept for your situation.</p>
          )}
        </div>

        {/* Result */}
        <div className="bg-slate-50/70 p-5 sm:p-8">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-teal-700">Your mortgage picture</h3>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <p className="text-4xl font-bold tracking-tight">{formatMoney(monthly)}<span className="text-base font-medium text-slate-500">/mo</span></p>
              <p className="mt-0.5 text-xs text-slate-500">{formatMoney(loan)} loan · {rate.toFixed(2)}% {rateOverride !== '' && rate !== avgRate ? 'your rate' : 'UK average'}, {fixed}-yr fixed</p>
            </div>
            <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(${ltv > 85 ? '#d97706' : '#0f766e'} 0 ${ltv}%, #e2e8f0 0)` }} aria-label={`${ltv.toFixed(0)}% loan to value`}>
              <div className="grid h-[60px] w-[60px] place-items-center rounded-full bg-white text-center text-lg font-bold leading-none">{ltv.toFixed(0)}%<small className="block text-[10px] font-semibold text-slate-500">LTV</small></div>
            </div>
          </div>
          <dl className="mt-1 text-[13px] text-slate-600">
            <div className="flex items-center justify-between border-b border-slate-200 px-1 py-2"><dt>Rate source</dt><dd className="font-semibold text-slate-900">Bank of England, {boeRates.asOfDate}</dd></div>
            <div className="flex items-center justify-between px-1 py-2"><dt>Rate used (up to {band}% LTV)</dt><dd className="font-semibold text-slate-900">
              {rateEdit ? <input type="number" step="0.01" min={0} max={20} autoFocus className="w-20 rounded border border-slate-300 px-2 py-0.5 text-right text-xs" value={rateOverride} placeholder={avgRate.toFixed(2)} onChange={(e) => setRateOverride(e.target.value)} onBlur={() => setRateEdit(false)} aria-label="Interest rate override" />
                : <>{rate.toFixed(2)}% <button type="button" onClick={() => { setRateEdit(true); if (rateOverride === '') setRateOverride(String(avgRate)); }} className="ml-1 font-medium text-teal-700 underline">Edit</button></>}
            </dd></div>
          </dl>
          {approx && <p className="text-[11px] text-slate-500">The Bank publishes no {fixed}-year {band}% LTV average, so the {band + 5}% LTV figure is used.</p>}

          {belowMax && limiting && minDeposit != null && (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <span className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />For “{limiting.title}” the sampled lenders go up to {limiting.maxLtv}% LTV, so you would need at least {minDeposit}% deposit.</span>
              {minDeposit <= 60 && <button type="button" onClick={() => setPct(minDeposit)} className="shrink-0 rounded-lg bg-amber-800 px-3 py-2 font-semibold text-white">Adjust deposit to {minDeposit}%</button>}
            </div>
          )}

          {pending && <p className="mt-3 rounded-xl bg-white p-3 text-xs text-slate-600 ring-1 ring-slate-200">{pending} Pick one above to see the lender picture.</p>}

          {matched.length === 0 && !pending && (
            <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600">No special situation picked, so this is the standard picture. Pick how you earn or anything that applies, and we will show what lenders usually ask for. A broker can confirm what is available to you.</div>
          )}
          {matched.map((s) => (
            <div key={s.id} className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold">{s.title}</p><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${pillTone(s.acceptedBy)}`}>{s.acceptedBy}</span></div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{s.sample ? `Of the lenders sampled: ${s.sample}. ` : ''}Highest LTV a sampled lender publishes: {s.maxLtvText || 'not published'}.</p>
              {s.notes && <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.notes}</p>}
              {s.documents.length > 0 && (
                <details className="mt-2 text-xs text-slate-700"><summary className="cursor-pointer font-semibold text-teal-700">Paperwork lenders usually ask for</summary>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5">{s.documents.map((d, i) => <li key={i}>{d}</li>)}</ul></details>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Broker CTA */}
      <div className="grid gap-6 border-t border-slate-200 p-5 sm:p-8 md:grid-cols-2 md:gap-10">
        <div className="rounded-xl border-[1.5px] border-dashed border-slate-400 p-4">
          <h4 className="mb-2 text-[13px] font-semibold">What a broker will see (you can check this before sending)</h4>
          <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-[13px]">
            <dt className="text-slate-500">Home</dt><dd className="font-medium">{formatMoney(propertyPrice)}{where ? `, ${where}` : ''}</dd>
            <dt className="text-slate-500">Deposit</dt><dd className="font-medium">{formatMoney(deposit)} ({depositPct.toFixed(1)}%), {ltv.toFixed(0)}% LTV</dd>
            <dt className="text-slate-500">Product</dt><dd className="font-medium">{fixed}-year fixed, {years} years, {rate.toFixed(2)}%</dd>
            <dt className="text-slate-500">Situation</dt><dd className="font-medium">{situation}</dd>
          </dl>
        </div>
        <div>
          {state === 'done' ? (
            <div className="flex gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200" role="status"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /><p>Thanks. We have your details and your figures. A person at Homeverb will check your request before it goes to a broker.</p></div>
          ) : !formOpen ? (
            <>
              <button type="button" onClick={() => setFormOpen(true)} className="w-full rounded-xl bg-teal-700 px-5 py-4 text-base font-bold text-white hover:bg-teal-800">Talk to a broker about this</button>
              <p className="mt-2 text-center text-xs text-slate-500">Free. A person at Homeverb checks your request before it goes to a broker. Or <Link href="/mortgage-brokers" className="text-teal-700 underline">browse brokers yourself</Link>.</p>
              <ul className="mt-4 grid grid-cols-2 gap-2 text-[13px] text-slate-700">{['FCA-authorised brokers only', 'No credit check', 'Delete your details any time', 'Rates from the Bank of England'].map((t) => <li key={t}>✓ {t}</li>)}</ul>
            </>
          ) : (
            <form onSubmit={submit} className="space-y-2.5">
              <input className="hidden" tabIndex={-1} autoComplete="off" aria-hidden value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
              <input required className={field} placeholder="Full name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              <input required type="email" className={field} placeholder="Email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
              <input type="tel" className={field} placeholder="Phone (optional)" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
              <label className="flex gap-2 text-xs text-slate-600"><input type="checkbox" required checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-0.5 accent-teal-700" /><span>{CONSENT} See our <Link href="/privacy" className="underline">privacy notice</Link>.</span></label>
              {state === 'error' && <p className="text-xs font-medium text-red-700" role="alert">{err}</p>}
              <button disabled={state === 'sending'} className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60">{state === 'sending' && <Loader2 className="h-4 w-4 animate-spin" />}{state === 'sending' ? 'Sending' : 'Send my details'}</button>
              <p className="text-[11px] text-slate-500">{RISK_WARNING}</p>
            </form>
          )}
        </div>
      </div>

      <p className="bg-slate-100 px-5 py-3.5 text-[11.5px] leading-relaxed text-slate-500 sm:px-8">
        Illustrative estimate from Bank of England average quoted rates ({boeRates.asOfDate}{boeRates.live ? '' : ', last checked'}) and lender criteria{lenderCriteria.checked ? ` checked ${new Date(lenderCriteria.checked).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''} across ten lenders, via{' '}
        <a href="https://mortgageexplained.co.uk/" target="_blank" rel="noopener noreferrer" className="underline">Mortgage Explained</a> (CC BY 4.0). Averages are not an offer or a rate you will get. General information, not regulated mortgage advice. {RISK_WARNING}
      </p>
    </section>
  );
}
