'use client';
import { useState } from 'react';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function ClaimFirmForm({ slug, firm, email }: { slug: string; firm: string; email: string }) {
  const [f, setF] = useState({ name: '', role: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const input = 'w-full border border-slate-300 bg-white px-3 py-2 text-sm';
  const label = 'block text-xs font-medium text-slate-600';
  const st = { borderRadius: 3 } as const;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setBusy(true);
    const { error } = await createSupabaseBrowserClient().rpc('conveyancer_claim', { p_slug: slug, p_name: f.name, p_role: f.role, p_note: f.note });
    if (error) setErr(error.message); else setDone(true);
    setBusy(false);
  }

  if (done) {
    return (
      <div className="border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900" style={st}>
        <p className="font-semibold">Thanks, your claim has been sent for review.</p>
        <p className="mt-1">We check that you work at {firm} before giving you access. Once it is approved, you can edit the page at <Link href="/conveyancers/manage" className="font-medium underline">Manage your firm</Link>.</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="grid gap-3 border border-slate-200 bg-white p-5" style={st}>
      {err && <p className="bg-red-50 px-3 py-2 text-sm text-red-700" style={st}>{err}</p>}
      <p className="text-sm text-slate-600">Signed in as {email}. We use this address to check you work at the firm, so a work email is best.</p>
      <label className={label}>Your name<input required className={input} style={st} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} /></label>
      <label className={label}>Your role at the firm<input required className={input} style={st} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} maxLength={120} placeholder="e.g. Partner, Practice manager" /></label>
      <label className={label}>Anything that helps us check (optional)<textarea rows={3} maxLength={600} className={input} style={st} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. my work email is on the firm's website" /></label>
      <button disabled={busy} className="justify-self-start bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" style={st}>{busy ? 'Sending…' : 'Send claim'}</button>
    </form>
  );
}
