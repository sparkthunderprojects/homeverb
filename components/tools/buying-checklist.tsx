'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';

const KEY = 'hv_checklist';
const GROUPS: { title: string; items: string[] }[] = [
  { title: 'Get ready', items: ['Work out your budget, including stamp duty and fees', 'Check your credit report and fix any errors', 'Save your deposit and a cash buffer', 'Get a mortgage agreement in principle', 'Choose a solicitor or conveyancer'] },
  { title: 'Find a home', items: ['Set up alerts and save the homes you like', 'Register with local agents', 'Book viewings and take notes and photos', 'Check sold prices and the area before you decide'] },
  { title: 'Make an offer', items: ['Decide your maximum price', 'Make an offer through the agent', 'Get the offer accepted in writing', 'Give your solicitor and the agent your details'] },
  { title: 'Legal and mortgage', items: ['Apply for your full mortgage', 'Book a survey', 'Solicitor carries out searches and checks the contract', 'Arrange buildings insurance', 'Sign the contract and agree a completion date'] },
  { title: 'Exchange and move', items: ['Exchange contracts and pay the deposit', 'Book removals and redirect your post', 'Complete, collect the keys and pay stamp duty'] },
];

export function BuyingChecklist() {
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {} }, []);
  const toggle = (k: string) => setDone((d) => { const n = { ...d, [k]: !d[k] }; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} return n; });
  const total = GROUPS.reduce((a, g) => a + g.items.length, 0);
  const count = Object.values(done).filter(Boolean).length;
  return (
    <div>
      <p className="mb-4 text-sm font-semibold text-slate-700">{count} of {total} done</p>
      <div className="mb-6 h-2 rounded bg-slate-200"><div className="h-2 rounded bg-teal-600 transition-all" style={{ width: `${(count / total) * 100}%` }} /></div>
      <div className="space-y-5">
        {GROUPS.map((g) => (
          <section key={g.title} className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-slate-900">{g.title}</h2>
            <ul className="mt-2 space-y-1">
              {g.items.map((it) => { const k = `${g.title}|${it}`; return (
                <li key={k}><button type="button" onClick={() => toggle(k)} aria-pressed={!!done[k]} className="flex w-full items-start gap-3 rounded-lg px-1 py-1.5 text-left text-sm hover:bg-slate-50">
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${done[k] ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300'}`}>{done[k] && <Check className="h-3.5 w-3.5" />}</span>
                  <span className={done[k] ? 'text-slate-400 line-through' : 'text-slate-800'}>{it}</span></button></li>); })}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">This follows the usual process in England and Wales. Scotland buys differently, and your solicitor or lender may add steps. Your ticks stay on this device.</p>
    </div>
  );
}
