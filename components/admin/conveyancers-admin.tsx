'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type AdminConveyancer = { id: string; created_at: string; name: string; slug: string; regulator: string; regulator_number: string | null; town: string | null; postcode: string | null; phone: string | null; website: string | null; email_public: string | null; status: string; verified: boolean; applicant_name: string | null; applicant_email: string | null; applicant_note: string | null };

export function ConveyancersAdmin({ initial }: { initial: AdminConveyancer[] }) {
  const [rows, setRows] = useState(initial);
  const [err, setErr] = useState('');
  async function patch(id: string, p: Partial<AdminConveyancer> & Record<string, unknown>) {
    setErr('');
    const { error } = await createSupabaseBrowserClient().from('conveyancers').update(p).eq('id', id);
    if (error) setErr(error.message); else setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
  }
  const btn = 'border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50';
  const groups: [string, string][] = [['pending', 'Waiting for review'], ['approved', 'Listed'], ['rejected', 'Rejected']];
  return (
    <div className="space-y-8">
      {err && <p className="text-sm text-red-700">{err}</p>}
      {groups.map(([status, title]) => {
        const list = rows.filter((r) => r.status === status);
        return (
          <section key={status}>
            <h2 className="mb-2 font-semibold text-slate-900">{title} ({list.length})</h2>
            {!list.length ? <p className="text-sm text-slate-500">None.</p> : (
              <ul className="divide-y divide-slate-200 border border-slate-200 bg-white">
                {list.map((r) => (
                  <li key={r.id} className="p-4 text-sm">
                    <p className="font-semibold text-slate-900">{r.name} <span className="font-normal text-slate-500">{[r.town, r.postcode].filter(Boolean).join(', ')}</span></p>
                    <p className="text-slate-700">{r.regulator} number {r.regulator_number || 'none given'} · {r.phone || 'no phone'} · {r.email_public || 'no public email'} {r.website ? `· ${r.website}` : ''}</p>
                    <p className="text-xs text-slate-500">Applied {new Date(r.created_at).toLocaleDateString('en-GB')} by {r.applicant_name || 'unknown'} ({r.applicant_email || 'no email'}) · <a className="underline" href={`/conveyancers/${r.slug}`}>page</a></p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {status !== 'approved' && <button className={btn} style={{ borderRadius: 3 }} onClick={() => patch(r.id, { status: 'approved' })}>Approve</button>}
                      {status !== 'rejected' && <button className={btn} style={{ borderRadius: 3 }} onClick={() => patch(r.id, { status: 'rejected' })}>{status === 'approved' ? 'Remove from site' : 'Reject'}</button>}
                      <label className="flex items-center gap-1.5 text-xs text-slate-700"><input type="checkbox" checked={r.verified} onChange={(e) => patch(r.id, { verified: e.target.checked, verified_at: e.target.checked ? new Date().toISOString() : null })} />I checked the regulator number on the register</label>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
