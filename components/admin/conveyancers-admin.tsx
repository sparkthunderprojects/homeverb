'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type AdminConveyancer = { id: string; created_at: string; name: string; slug: string; regulator: string; regulator_number: string | null; town: string | null; postcode: string | null; phone: string | null; website: string | null; email_public: string | null; status: string; verified: boolean; applicant_name: string | null; applicant_email: string | null; applicant_note: string | null };

export type AdminClaim = { id: string; created_at: string; claimant_name: string; claimant_email: string; role: string | null; note: string | null; conveyancers: { name: string; slug: string; town: string | null; website: string | null } | null };

export function ConveyancersAdmin({ initial, claims: initialClaims, approvedTotal }: { initial: AdminConveyancer[]; claims: AdminClaim[]; approvedTotal: number }) {
  const [rows, setRows] = useState(initial);
  const [claims, setClaims] = useState(initialClaims);
  async function decide(id: string, approve: boolean) {
    setErr('');
    const { error } = await createSupabaseBrowserClient().rpc('conveyancer_claim_decide', { p_claim: id, p_approve: approve });
    if (error) setErr(error.message); else setClaims((c) => c.filter((x) => x.id !== id));
  }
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
      <section>
        <h2 className="mb-2 font-semibold text-slate-900">Claims waiting for review ({claims.length})</h2>
        {!claims.length ? <p className="text-sm text-slate-500">None.</p> : (
          <ul className="divide-y divide-slate-200 border border-slate-200 bg-white">
            {claims.map((c) => (
              <li key={c.id} className="p-4 text-sm">
                <p className="font-semibold text-slate-900">{c.conveyancers?.name || 'Unknown firm'} <span className="font-normal text-slate-500">{c.conveyancers?.town || ''}</span></p>
                <p className="text-slate-700">{c.claimant_name}{c.role ? `, ${c.role}` : ''} · {c.claimant_email}</p>
                <p className="text-xs text-slate-500">Firm website: {c.conveyancers?.website || 'none listed'}. Check the email address is on the firm&apos;s own domain, or the person is named on the firm&apos;s site, before approving.{c.note ? ` Note: ${c.note}` : ''}</p>
                <div className="mt-2 flex gap-2">
                  <button className={btn} style={{ borderRadius: 3 }} onClick={() => decide(c.id, true)}>Approve</button>
                  <button className={btn} style={{ borderRadius: 3 }} onClick={() => decide(c.id, false)}>Reject</button>
                  {c.conveyancers && <a className="px-1 py-1 text-xs underline" href={`/conveyancers/${c.conveyancers.slug}`}>page</a>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {groups.map(([status, title]) => {
        const list = rows.filter((r) => r.status === status);
        return (
          <section key={status}>
            <h2 className="mb-2 font-semibold text-slate-900">{title} ({status === 'approved' ? approvedTotal : list.length})</h2>{status === 'approved' && approvedTotal > list.length && <p className="mb-2 text-xs text-slate-500">Showing firms that applied through the form. The rest came from the SRA register import.</p>}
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
