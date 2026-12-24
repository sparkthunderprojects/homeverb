'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Bell, X, Check } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { FormNotice } from '@/components/ui/form-notice';

export function SaveSearchButton({ label }: { label: string }) {
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [state, setState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('saving');
    const { error } = await createSupabaseBrowserClient()
      .from('saved_searches')
      .insert({ email: email.trim(), frequency, label, params: sp.toString() });
    setState(error ? 'error' : 'done');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setState('idle');
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-teal-400 hover:bg-teal-50"
      >
        <Bell className="h-4 w-4" /> Save search
      </button>
      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="mb-3 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Create an email alert</h2>
                <p className="mt-0.5 text-sm text-slate-500">{label}</p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            {state === 'done' ? (
              <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                <Check className="mt-0.5 h-4 w-4 shrink-0" /> Search saved. We&apos;ll email {email} when new matching homes are listed.
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-3">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
                />
                <div className="flex gap-2">
                  {['instant', 'daily', 'weekly'].map((f) => (
                    <button
                      type="button"
                      key={f}
                      onClick={() => setFrequency(f)}
                      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium capitalize ${frequency === f ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 text-slate-700'}`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                {state === 'error' && <p className="text-sm text-red-600">Couldn&apos;t save that. Check the email and try again.</p>}
                <FormNotice kind="alert" />
                <button disabled={state === 'saving'} className="w-full rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                  {state === 'saving' ? 'Saving…' : 'Create alert'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
