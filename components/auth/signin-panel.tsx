'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { SIGNIN_EVENT } from '@/lib/signin-panel';

const input = 'w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2.5 text-[15px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#124E50] focus:ring-2 focus:ring-[#124E50]/25';

/** Sign-in slide-over. Mounted once in the public header; opened by openSignIn(). Creating an account goes to the full /signup page. */
export function SignInPanel() {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const redirectRef = useRef<string | undefined>(undefined);
  const emailRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<Element | null>(null);

  const close = useCallback(() => {
    setShown(false);
    setTimeout(() => { setOpen(false); setError(''); (openerRef.current as HTMLElement | null)?.focus?.(); }, 200);
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      redirectRef.current = (e as CustomEvent).detail?.redirect;
      openerRef.current = document.activeElement;
      setOpen(true);
      requestAnimationFrame(() => requestAnimationFrame(() => { setShown(true); emailRef.current?.focus(); }));
    };
    window.addEventListener(SIGNIN_EVENT, onOpen);
    return () => window.removeEventListener(SIGNIN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, close]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/auth/login', { method: 'POST', body: new FormData(e.currentTarget), headers: { Accept: 'application/json' }, credentials: 'same-origin' });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.ok) {
        const to = redirectRef.current;
        if (to && to.startsWith('/') && !to.startsWith('//')) window.location.assign(to); else window.location.reload();
        return;
      }
      setError(out.error || 'Something went wrong. Please try again.');
    } catch {
      setError('Could not reach the site. Check your connection and try again.');
    }
    setBusy(false);
  }

  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <button type="button" aria-label="Close sign in" tabIndex={-1} onClick={close}
        className={`absolute inset-0 h-full w-full cursor-default bg-slate-900/55 transition-opacity duration-200 motion-reduce:transition-none ${shown ? 'opacity-100' : 'opacity-0'}`} />
      <aside role="dialog" aria-modal="true" aria-labelledby="signin-title"
        className={`absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto bg-white px-6 py-7 sm:shadow-2xl transition-transform duration-200 motion-reduce:transition-none sm:max-w-[420px] sm:px-8 ${shown ? 'translate-x-0' : 'translate-x-full'}`}>
        <button type="button" onClick={close} aria-label="Close" className="absolute right-4 top-4 rounded-[3px] p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#124E50]">
          <X className="h-5 w-5" />
        </button>
        <h2 id="signin-title" className="mt-2 text-[22px] font-bold text-slate-900">Sign in to your account</h2>
        <p className="mb-7 mt-1 text-sm text-slate-600">Welcome back to Homeverb.</p>
        {error && <div role="alert" className="mb-5 rounded-[3px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</div>}
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="signin-email" className="mb-1.5 block text-sm font-medium text-slate-800">Email</label>
            <input ref={emailRef} id="signin-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={input} />
          </div>
          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <label htmlFor="signin-password" className="text-sm font-medium text-slate-800">Password</label>
              <a href="/forgot-password" className="text-sm text-slate-600 underline underline-offset-4 hover:text-slate-900">Forgot password?</a>
            </div>
            <input id="signin-password" name="password" type="password" required autoComplete="current-password" className={input} />
          </div>
          <button type="submit" disabled={busy} className="w-full rounded-[3px] bg-[#124E50] px-4 py-3 text-[15px] font-semibold text-white hover:bg-[#0f4244] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#124E50] focus-visible:ring-offset-2 disabled:opacity-60">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="mt-auto shrink-0 border-t border-slate-200 pt-5 text-center text-sm text-slate-700">
          Don&apos;t have an account? <a href="/signup" className="font-semibold text-[#124E50] underline underline-offset-4">Create an account</a>
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/signin-cottage.webp" alt="" aria-hidden="true" width={900} height={638} loading="lazy" className="mx-auto mt-3 hidden h-auto max-h-[200px] w-full shrink-0 object-contain [@media(min-height:680px)]:block" />
      </aside>
    </div>,
    document.body,
  );
}
