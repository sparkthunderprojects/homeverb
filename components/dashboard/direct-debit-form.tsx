'use client';

import { useEffect, useRef, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { errorText } from '@/lib/agency-billing';

declare global { interface Window { Stripe?: (key: string) => any } }

const loadStripe = () => new Promise<void>((resolve, reject) => {
  if (window.Stripe) return resolve();
  const s = document.createElement('script');
  s.src = 'https://js.stripe.com/v3/'; s.async = true;
  s.onload = () => resolve(); s.onerror = () => reject(new Error('stripe_js'));
  document.head.appendChild(s);
});

/**
 * The Direct Debit form inside the Subscription page. The bank details are typed into Stripe's own secure form;
 * Homeverb never sees them. If the embedded form is not available (no publishable key yet), it opens Stripe's hosted page instead.
 */
export function DirectDebitForm({ agentId }: { agentId: string }) {
  const [state, setState] = useState<'idle' | 'loading' | 'open'>('idle');
  const [err, setErr] = useState('');
  const mount = useRef<HTMLDivElement>(null);
  const checkout = useRef<any>(null);

  useEffect(() => () => { try { checkout.current?.destroy(); } catch { /* ignore */ } }, []);

  const start = async () => {
    setState('loading'); setErr('');
    try {
      const { data, error } = await createSupabaseBrowserClient().functions.invoke('homeverb-agency-billing', { body: { agentId, embedded: true } });
      let code = (data as any)?.error as string | undefined;
      if (error && !code) { try { code = (await (error as any).context?.json?.())?.error; } catch { /* ignore */ } }
      if ((data as any)?.url) { window.location.href = (data as any).url; return; }
      const d = data as { client_secret?: string; publishable_key?: string } | null;
      if (!d?.client_secret || !d.publishable_key) { setErr(errorText(code)); setState('idle'); return; }
      await loadStripe();
      const stripe = window.Stripe!(d.publishable_key);
      checkout.current = await stripe.initEmbeddedCheckout({ fetchClientSecret: async () => d.client_secret });
      setState('open');
      setTimeout(() => checkout.current.mount(mount.current), 0);
    } catch {
      setErr('The Direct Debit form could not be loaded. Please try again.'); setState('idle');
    }
  };

  return (
    <div>
      {state !== 'open' && (
        <button type="button" disabled={state === 'loading'} onClick={start} className="rounded-[3px] bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {state === 'loading' ? 'Loading the form…' : 'Set up Direct Debit'}
        </button>
      )}
      {state === 'open' && <div ref={mount} className="mt-2" />}
      {err && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{err}</p>}
    </div>
  );
}
