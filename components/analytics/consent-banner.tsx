'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { ANALYTICS_KEY, CONSENT_EVENT, CONSENT_KEY } from '@/lib/analytics';

/** Asks once, and only when an analytics ID is saved. Both answers are equally easy to give. */
export function ConsentBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem(CONSENT_KEY)) return; } catch { return; }
    createSupabaseBrowserClient().from('site_settings').select('value').eq('key', ANALYTICS_KEY).maybeSingle().then(({ data }) => { if (data?.value) setShow(true); });
  }, []);
  if (!show) return null;
  function choose(v: 'yes' | 'no') {
    try { localStorage.setItem(CONSENT_KEY, v); } catch { /* storage unavailable */ }
    setShow(false);
    window.dispatchEvent(new Event(CONSENT_EVENT));
  }
  return (
    <div role="dialog" aria-label="Analytics choice" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-[3px] border border-slate-300 bg-white p-4 shadow-lg">
      <p className="text-sm text-slate-800">Can we use Google Analytics to count visits and see which pages are used? It sets cookies on your device. Nothing else changes if you say no. <Link href="/cookies" className="font-semibold underline underline-offset-4">Cookies and device storage</Link></p>
      <div className="mt-3 flex gap-2">
        <button onClick={() => choose('yes')} className="rounded-[3px] bg-[#124E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">Allow analytics</button>
        <button onClick={() => choose('no')} className="rounded-[3px] border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">No thanks</button>
      </div>
    </div>
  );
}
