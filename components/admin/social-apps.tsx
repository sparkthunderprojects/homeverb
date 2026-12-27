'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type Row = { platform: 'meta' | 'x' | 'pinterest'; label: string; help: string; client_id: string; has_secret: boolean };

function One({ r }: { r: Row }) {
  const [id, setId] = useState(r.client_id);
  const [secret, setSecret] = useState('');
  const [msg, setMsg] = useState('');
  const save = async () => {
    const { error } = await createSupabaseBrowserClient().rpc('admin_set_social_app', { p_platform: r.platform, p_client_id: id, p_secret: secret });
    setMsg(error ? error.message : 'Saved'); if (!error) setSecret('');
  };
  return (
    <div className="border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}>
      <h2 className="font-semibold text-slate-900">{r.label} {r.has_secret && r.client_id ? <span className="ml-2 text-xs font-semibold text-teal-800">Switched on</span> : <span className="ml-2 text-xs text-slate-500">Not set</span>}</h2>
      <p className="mt-1 text-sm text-slate-600">{r.help}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-slate-700">App ID or client ID<input value={id} onChange={(e) => setId(e.target.value)} className="mt-1 w-full border border-slate-300 px-2 py-1.5 text-sm" style={{ borderRadius: 3 }} /></label>
        <label className="text-sm text-slate-700">Secret {r.has_secret && <span className="text-xs text-slate-500">(saved, leave empty to keep)</span>}<input type="password" autoComplete="off" value={secret} onChange={(e) => setSecret(e.target.value)} className="mt-1 w-full border border-slate-300 px-2 py-1.5 text-sm" style={{ borderRadius: 3 }} /></label>
      </div>
      <button onClick={save} className="mt-3 bg-[#124E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90" style={{ borderRadius: 3 }}>Save</button>
      {msg && <span className="ml-3 text-sm text-slate-600">{msg}</span>}
    </div>
  );
}
export function SocialApps({ rows }: { rows: Row[] }) { return <div className="space-y-4">{rows.map((r) => <One key={r.platform} r={r} />)}</div>; }
