'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ListChecks, Check } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { getActive, rememberShortlist, getName } from '@/components/shortlist/store';

export function AddToShortlist({ propertyId }: { propertyId: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [token, setToken] = useState<string | null>(null);

  const add = async () => {
    setState('busy');
    const sb = createSupabaseBrowserClient();
    let t = getActive();
    if (!t) {
      const { data, error } = await sb.rpc('shortlist_create', { p_name: 'Our shortlist' });
      if (error || !data) return setState('error');
      t = data as string;
      rememberShortlist(t, 'Our shortlist');
    }
    const { error } = await sb.rpc('shortlist_add', { p_token: t, p_property: propertyId, p_by: getName() || 'Me' });
    if (error) return setState('error');
    setToken(t);
    setState('done');
  };

  if (state === 'done' && token) {
    return <Link href={`/shortlist/${token}`} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800"><Check className="h-4 w-4" /> Added · open shortlist</Link>;
  }
  return (
    <button type="button" onClick={add} disabled={state === 'busy'} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-teal-400 hover:text-teal-700 disabled:opacity-60">
      <ListChecks className="h-4 w-4" /> {state === 'error' ? 'Try again' : 'Add to shared shortlist'}
    </button>
  );
}
