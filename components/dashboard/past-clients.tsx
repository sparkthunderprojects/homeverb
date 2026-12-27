'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type PC = { id: string; kind: string; name: string; email: string | null; phone: string | null; created_at: string; last_checked_in_at: string | null };

export function PastClients({ rows: initial, agencyName }: { rows: PC[]; agencyName: string }) {
  const [rows, setRows] = useState(initial);
  const [err, setErr] = useState('');
  const done = async (c: PC) => {
    const { error } = await createSupabaseBrowserClient().from('agent_contacts').update({ last_checked_in_at: new Date().toISOString() }).eq('id', c.id);
    if (error) return setErr('Could not save that.');
    setRows((l) => l.filter((x) => x.id !== c.id));
  };
  const mail = (c: PC) => {
    const first = c.name.split(' ')[0];
    const subject = 'How are you getting on?';
    const body = `Hi ${first},\n\nIt is about a year since we worked together${c.kind === 'landlord' ? ' on your let' : ' on your move'}, so I wanted to check in and see how everything is going.\n\nIf you know anyone thinking of ${c.kind === 'landlord' ? 'letting' : 'selling'} or buying, I would be glad to help them too.\n\nKind regards,\n${agencyName}`;
    return `mailto:${c.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  if (!rows.length) return <p className="text-sm text-slate-500">Nobody is due a check-in right now.</p>;
  return (
    <div>
      {err && <p className="mb-2 text-sm text-red-700">{err}</p>}
      <table className="w-full bg-white text-left text-sm">
        <thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="p-3 font-medium">Client</th><th className="p-3 font-medium">Type</th><th className="p-3 font-medium">Added</th><th className="p-3 font-medium">Last checked in</th><th className="p-3"></th></tr></thead>
        <tbody>{rows.map((c) => (
          <tr key={c.id} className="border-t border-slate-100">
            <td className="p-3 font-medium text-slate-900">{c.name}{c.phone && <span className="block text-xs font-normal text-slate-500">{c.phone}</span>}</td>
            <td className="p-3 capitalize">{c.kind === 'vendor' ? 'Seller' : c.kind}</td>
            <td className="p-3 text-slate-600">{new Date(c.created_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</td>
            <td className="p-3 text-slate-600">{c.last_checked_in_at ? new Date(c.last_checked_in_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : 'Never'}</td>
            <td className="p-3 text-right whitespace-nowrap">
              {c.email && <a href={mail(c)} className="border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800" style={{ borderRadius: 3 }}>Email</a>}
              <button onClick={() => done(c)} className="ml-2 border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700" style={{ borderRadius: 3 }}>Done</button>
            </td>
          </tr>))}
        </tbody>
      </table>
    </div>
  );
}
