'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { SITE_URL } from '@/lib/site';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type Art = { slug: string; title: string };
type Msg = { role: 'user' | 'assistant'; content: string; articles?: Art[] };
type Audience = 'agents' | 'brokers' | 'visitors';

const STARTERS: Record<Audience, string[]> = {
  agents: ['Where do I put my feed address?', 'How do I claim my branch?', 'Why have my listings not appeared?', 'What does the file need to contain?'],
  brokers: ['How do I get my firm listed?', 'How is my firm checked?', 'How do referrals from agents work?'],
  visitors: ['How does the BLM feed work?', 'Where do we send the file?', 'How do photos work?', 'What does a 401 mean?'],
};

const linkify = (t: string) => t.split(/(https?:\/\/[^\s)]+)/g).map((p, i) => (/^https?:\/\//.test(p) ? <a key={i} href={p} className="underline" target="_blank" rel="noreferrer">{p.replace(/^https?:\/\//, '')}</a> : <span key={i}>{p}</span>));

/** Help button and panel. Answers come from /api/support, which only uses the Homeverb support guide. */
export function SupportChat({ audience }: { audience: Audience }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [pageHelp, setPageHelp] = useState<Art[]>([]);
  const path = usePathname() || '';
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open || pageHelp.length) return;
    fetch(`/api/help/suggest?path=${encodeURIComponent(path)}`).then((r) => r.json()).then((j) => setPageHelp(Array.isArray(j?.articles) ? j.articles : [])).catch(() => {});
  }, [open, path, pageHelp.length]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, busy, handoff, sent]);

  async function ask(q: string) {
    const text = q.trim();
    if (!text || busy) return;
    const next: Msg[] = [...msgs, { role: 'user', content: text }];
    setMsgs(next); setInput(''); setBusy(true);
    try {
      const r = await fetch('/api/support', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: next.slice(-8), audience }) });
      const j = await r.json().catch(() => null);
      setMsgs([...next, { role: 'assistant', content: j?.answer || j?.error || 'Sorry, something went wrong.', articles: Array.isArray(j?.articles) ? j.articles : [] }]);
      if (j?.handoff) { setHandoff(true); setForm((f) => ({ ...f, message: f.message || next.filter((m) => m.role === 'user').map((m) => m.content).join('\n') })); }
    } catch {
      setMsgs([...next, { role: 'assistant', content: 'Sorry, I could not reach support just now.' }]);
      setHandoff(true);
    }
    setBusy(false);
  }

  async function sendRequest(e: React.FormEvent) {
    e.preventDefault();
    setFormErr('');
    const context = msgs.map((m) => `${m.role === 'user' ? 'Q' : 'A'}: ${m.content}`).join('\n').slice(0, 5000);
    const { error } = await createSupabaseBrowserClient().rpc('submit_support_request', { p_name: form.name, p_email: form.email, p_message: form.message, p_context: context, p_audience: audience });
    if (error) { setFormErr(error.message); return; }
    setSent(true);
  }

  const field = 'w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700';
  return (
    <>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-40 bg-[#124E50] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#0d3a3c]" style={{ borderRadius: 3 }} aria-label="Open Homeverb support">
          Help and support
        </button>
      )}
      {open && (
        <section role="dialog" aria-label="Homeverb support" className="fixed inset-x-3 bottom-3 z-50 flex max-h-[80vh] flex-col border border-slate-300 bg-white shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[390px]" style={{ borderRadius: 3 }}>
          <header className="flex items-center justify-between bg-[#124E50] px-4 py-3 text-white">
            <div><p className="text-sm font-semibold">Homeverb support</p><p className="text-xs text-teal-100">Answers come from our guide. It cannot change anything.</p></div>
            <button type="button" onClick={() => setOpen(false)} className="px-2 text-lg leading-none" aria-label="Close">×</button>
          </header>
          <div className="min-h-[220px] flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm text-slate-800">
            {msgs.length === 0 && (
              <div>
                <p className="text-slate-600">Ask about connecting your listings, claiming your agency or setting up. For example:</p>
                <ul className="mt-3 space-y-2">
                  {STARTERS[audience].map((s) => (
                    <li key={s}><button type="button" onClick={() => ask(s)} className="w-full border border-slate-300 bg-white px-3 py-2 text-left text-sm hover:bg-slate-50" style={{ borderRadius: 3 }}>{s}</button></li>
                  ))}
                </ul>
                {pageHelp.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-1 text-xs font-semibold text-slate-700">Help with this page</p>
                    {pageHelp.map((a) => <a key={a.slug} href={`${SITE_URL}/360/help/${a.slug}`} target="_blank" rel="noreferrer" className="block py-1 text-sm text-teal-800 underline">{a.title}</a>)}
                  </div>
                )}
                <a href={`${SITE_URL}/help`} target="_blank" rel="noreferrer" className="mt-3 block text-sm text-teal-800 underline">Browse all help articles</a>
                <p className="mt-4 text-xs text-slate-500">Do not type passwords or your private feed address here.</p>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'ml-8 bg-slate-100 px-3 py-2' : 'mr-4'} style={{ borderRadius: 3 }}>
                <div className="whitespace-pre-wrap">{m.role === 'assistant' ? linkify(m.content) : m.content}</div>
                {m.role === 'assistant' && m.articles && m.articles.length > 0 && (
                  <div className="mt-2 border-t border-slate-200 pt-2 text-[13px]">
                    <p className="mb-1 text-slate-500">Help articles that may answer this</p>
                    {m.articles.map((a) => <a key={a.slug} href={`${SITE_URL}/360/help/${a.slug}`} target="_blank" rel="noreferrer" className="block py-0.5 text-teal-800 underline">{a.title}</a>)}
                  </div>
                )}
              </div>
            ))}
            {busy && <p className="text-slate-500">Looking that up…</p>}
            {handoff && !sent && (
              <form onSubmit={sendRequest} className="space-y-2 border-t border-slate-200 pt-3">
                {(() => { const last = [...msgs].reverse().find((m) => m.role === 'assistant' && m.articles && m.articles.length); return last ? <p className="text-xs text-slate-600">Check the help articles above first. If they do not answer it, send it to the team.</p> : null; })()}
                <p className="font-medium text-slate-900">Send this to the Homeverb team</p>
                <input className={field} style={{ borderRadius: 3 }} placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <input className={field} style={{ borderRadius: 3 }} type="email" required placeholder="Your email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <textarea className={field} style={{ borderRadius: 3 }} rows={3} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} aria-label="Message" />
                {formErr && <p className="text-red-600">{formErr}</p>}
                <button className="bg-[#124E50] px-4 py-2 text-sm font-semibold text-white" style={{ borderRadius: 3 }}>Send to the team</button>
                <p className="text-xs text-slate-500">Your conversation above is sent with it so you do not need to repeat yourself.</p>
              </form>
            )}
            {sent && <p className="border-t border-slate-200 pt-3 font-medium text-emerald-700">Sent to the Homeverb team. They will reply to {form.email}.</p>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex gap-2 border-t border-slate-200 p-3">
            <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} placeholder="Type your question" aria-label="Your question" className={field} style={{ borderRadius: 3 }} />
            <button disabled={busy || input.trim().length < 2} className="bg-[#124E50] px-4 text-sm font-semibold text-white disabled:opacity-50" style={{ borderRadius: 3 }}>Ask</button>
          </form>
        </section>
      )}
    </>
  );
}
