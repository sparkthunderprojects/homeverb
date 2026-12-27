'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function OpenSignIn({ agencyId, propertyId, address, agencyName }: { agencyId: string; propertyId: string; address: string; agencyName: string }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', like: false });
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!f.name.trim()) return setErr('Please enter your name.');
    if (!f.email.trim() && !f.phone.trim()) return setErr('Please add an email or a phone number.');
    setBusy(true);
    const when = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const { error } = await createSupabaseBrowserClient().from('applicants').insert({
      agency_id: agencyId, kind: 'buyer', name: f.name.trim().slice(0, 120), email: f.email.trim().slice(0, 200) || null, phone: f.phone.trim().slice(0, 40) || null,
      notes: `Signed in at the open viewing at ${address} on ${when}. ${f.like ? 'Agreed to hear about similar homes.' : 'Did not ask to hear about other homes.'}`,
      status: f.like ? 'active' : 'paused',
    });
    setBusy(false);
    if (error) return setErr('Sorry, that did not save. Please tell the agent.');
    setDone(true);
    setTimeout(() => { setF({ name: '', email: '', phone: '', like: false }); setDone(false); }, 4000);
  };
  const inp = 'mt-1 block w-full border border-slate-300 px-3 py-3 text-lg';
  if (done) return <div className="mx-auto max-w-md p-8 text-center"><p className="text-2xl font-semibold text-slate-900">Thank you.</p><p className="mt-2 text-slate-600">Enjoy the viewing.</p></div>;
  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-4 p-6">
      <div><h1 className="text-2xl font-semibold text-slate-900">Welcome to {address}</h1><p className="text-slate-600">Please sign in so {agencyName} knows you came.</p></div>
      <label className="block text-sm">Name<input className={inp} style={{ borderRadius: 3 }} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="off" /></label>
      <label className="block text-sm">Email<input type="email" className={inp} style={{ borderRadius: 3 }} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="off" /></label>
      <label className="block text-sm">Phone (optional)<input type="tel" className={inp} style={{ borderRadius: 3 }} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="off" /></label>
      <label className="flex items-start gap-3 text-sm text-slate-700"><input type="checkbox" className="mt-1 h-5 w-5" checked={f.like} onChange={(e) => setF({ ...f, like: e.target.checked })} />Tell me about similar homes. {agencyName} will use these details only to contact me about property.</label>
      {err && <p className="text-sm text-red-700">{err}</p>}
      <button disabled={busy} className="w-full bg-[#124E50] px-4 py-3 text-lg font-semibold text-white" style={{ borderRadius: 3 }}>Sign in</button>
    </form>
  );
}
