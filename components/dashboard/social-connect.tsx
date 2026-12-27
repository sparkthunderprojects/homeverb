'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const FN = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/homeverb-social`;

export async function callSocial(action: 'connect' | 'run', extra = '') {
  const { data } = await createSupabaseBrowserClient().auth.getSession();
  const r = await fetch(`${FN}?a=${action}${extra}`, { method: 'POST', headers: { Authorization: `Bearer ${data.session?.access_token ?? ''}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! } });
  return r.json().catch(() => ({}));
}

export function ConnectButtons({ ready }: { ready: ('meta' | 'x' | 'pinterest')[] }) {
  const [msg, setMsg] = useState('');
  const go = async (app: string) => {
    setMsg('');
    const r = await callSocial('connect', `&platform=${app}`);
    if (r.url) window.location.href = r.url; else setMsg(r.error || 'Could not start the connection.');
  };
  const items: { app: 'meta' | 'x' | 'pinterest'; label: string }[] = [
    { app: 'meta', label: 'Connect Facebook and Instagram' }, { app: 'x', label: 'Connect X' }, { app: 'pinterest', label: 'Connect Pinterest' },
  ];
  const on = items.filter((i) => ready.includes(i.app));
  if (!on.length) return <p className="text-sm text-slate-600">Posting is not switched on yet. The Homeverb team needs to finish setting up the networks first.</p>;
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {on.map((i) => <button key={i.app} onClick={() => go(i.app)} className="bg-[#124E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90" style={{ borderRadius: 3 }}>{i.label}</button>)}
      </div>
      {msg && <p className="mt-2 text-sm text-red-700">{msg}</p>}
    </div>
  );
}

export function DisconnectButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  return <button disabled={busy} onClick={async () => { if (!confirm('Disconnect this account? Scheduled posts to it will not be sent.')) return; setBusy(true); await createSupabaseBrowserClient().rpc('social_disconnect', { p_account: id }); window.location.reload(); }} className="text-xs font-semibold text-slate-600 hover:underline">Disconnect</button>;
}
