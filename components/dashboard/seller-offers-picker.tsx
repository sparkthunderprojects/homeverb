'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type O = { id: string; created_at: string; amount: number; name: string; status: string; show_to_seller: boolean };

export function SellerOffersPicker({ offers }: { offers: O[] }) {
  const [shown, setShown] = useState<Record<string, boolean>>(Object.fromEntries(offers.map((o) => [o.id, o.show_to_seller])));
  const [err, setErr] = useState('');
  if (!offers.length) return null;
  const toggle = async (id: string, v: boolean) => {
    setShown({ ...shown, [id]: v }); setErr('');
    const { error } = await createSupabaseBrowserClient().rpc('set_offer_seller_visible', { p_offer: id, p_show: v });
    if (error) { setShown((s) => ({ ...s, [id]: !v })); setErr('Could not save that.'); }
  };
  return (
    <section className="mt-6 border border-slate-200 bg-white p-5 print:hidden" style={{ borderRadius: 3 }}>
      <h2 className="font-semibold text-slate-900">Offers the seller can see</h2>
      <p className="mt-1 text-sm text-slate-600">Tick an offer to show it on the seller&apos;s private link. The seller sees the date, amount, the buyer&apos;s position and the status, never a name or contact details. Nothing is shown unless you tick it.</p>
      <ul className="mt-3 divide-y divide-slate-100 text-sm">
        {offers.map((o) => (
          <li key={o.id} className="py-2"><label className="flex items-center gap-3"><input type="checkbox" checked={!!shown[o.id]} onChange={(e) => toggle(o.id, e.target.checked)} /><span className="text-slate-900">£{Number(o.amount).toLocaleString('en-GB')} from {o.name}</span><span className="text-slate-500">{new Date(o.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · {o.status}</span></label></li>
        ))}
      </ul>
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
    </section>
  );
}
