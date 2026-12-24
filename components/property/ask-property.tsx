'use client';

import { useState } from 'react';
import { Sparkles, Send } from 'lucide-react';
import { FormNotice } from '@/components/ui/form-notice';

type Turn = { q: string; a: string; ok: boolean };

export function AskProperty({ propertyId, listingType, tenure }: { propertyId: string; listingType: string; tenure: string | null }) {
  const [q, setQ] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);

  const chips = listingType === 'rent'
    ? ['Is it furnished?', 'When is it available?', 'What fees are there?']
    : ['Is it freehold or leasehold?', 'Has the price changed?', 'How does the price compare with recent sales nearby?', 'When did it last sell?', ...(tenure === 'leasehold' ? ['What are the ground rent and service charge?'] : ['What is the EPC rating and council tax band?'])];

  const ask = async (text: string) => {
    const question = text.trim();
    if (question.length < 3 || busy) return;
    setBusy(true); setQ('');
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ propertyId, question }) });
      const j = await r.json();
      setTurns((t) => [...t, { q: question, a: j.answer || j.error || 'Sorry, something went wrong.', ok: Boolean(j.answered) }]);
    } catch {
      setTurns((t) => [...t, { q: question, a: 'Sorry, something went wrong. You can send your question to the agent.', ok: false }]);
    }
    setBusy(false);
  };

  const toAgent = (t: Turn) => {
    window.dispatchEvent(new CustomEvent('hv-prefill-enquiry', { detail: { message: t.q } }));
    document.getElementById('enquire')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500"><Sparkles className="h-4 w-4 text-teal-600" /> Ask about this home</h3>
      <p className="mt-1 text-xs text-slate-500">Answers come only from this listing and the sold-price data we hold. It can be wrong, so check anything important with the agent.</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {chips.map((c) => <button key={c} type="button" onClick={() => ask(c)} disabled={busy} className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50">{c}</button>)}
      </div>
      {turns.length > 0 && (
        <ul className="mt-4 space-y-3">
          {turns.map((t, i) => (
            <li key={i} className="text-sm">
              <p className="font-semibold text-slate-900">{t.q}</p>
              <p className="mt-0.5 whitespace-pre-line text-slate-700">{t.a}</p>
              <button type="button" onClick={() => toAgent(t)} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"><Send className="h-3 w-3" /> {t.ok ? 'Check this with the agent' : 'Send this to the agent'}</button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="mt-4 flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder="Ask a question about this property" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10" />
        <button disabled={busy || q.trim().length < 3} className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Thinking…' : 'Ask'}</button>
      </form>
      <FormNotice kind="ask" className="mt-2" />
    </section>
  );
}
