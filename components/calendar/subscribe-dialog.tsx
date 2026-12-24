'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const token = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');

export function SubscribeDialog({ agencyId, initial, onClose }: { agencyId: string; initial: string | null; onClose: () => void }) {
  const [t, setT] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const url = t ? `${typeof window !== 'undefined' ? window.location.origin : ''}/api/calendar/${t}` : '';

  const make = async () => {
    if (t && !confirm('Make a new link? The old one will stop working in any calendar that uses it.')) return;
    setBusy(true); setErr('');
    const next = token();
    const { error } = await createSupabaseBrowserClient().from('agents').update({ calendar_token: next }).eq('id', agencyId);
    setBusy(false);
    if (error) return setErr('Could not make the link. Please try again.');
    setT(next);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setErr('Copy failed. Select the link and copy it.'); } };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-label="Subscribe in your calendar app" onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-[var(--ag-rule)] bg-[var(--ag-field)] p-5 text-[var(--ag-ink)] shadow-2xl">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Subscribe in your calendar app</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-[var(--ag-muted)] hover:bg-[var(--ag-wash)]"><X className="h-4 w-4" /></button>
        </div>
        <p className="text-sm text-[var(--ag-muted)]">Add this link to Google Calendar, Outlook or Apple Calendar and your viewings and events appear there too. It is read-only, and your calendar app refreshes it every few hours.</p>
        {t ? (
          <>
            <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Calendar link" className="mt-3 w-full rounded-md border border-[var(--ag-rule)] bg-[var(--ag-paper)] px-2.5 py-2 text-xs" />
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={copy} className="rounded-md bg-[var(--ag-action)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ag-on-action)]">{copied ? 'Copied' : 'Copy link'}</button>
              <a href={url.replace(/^https?:/, 'webcal:')} className="rounded-md border border-[var(--ag-rule)] px-3 py-1.5 text-[13px] font-semibold hover:bg-[var(--ag-wash)]">Open in my calendar app</a>
              <button type="button" onClick={make} disabled={busy} className="rounded-md border border-[var(--ag-rule)] px-3 py-1.5 text-[13px] font-semibold hover:bg-[var(--ag-wash)]">Make a new link</button>
            </div>
          </>
        ) : (
          <button type="button" onClick={make} disabled={busy} className="mt-3 rounded-md bg-[var(--ag-action)] px-3 py-2 text-sm font-semibold text-[var(--ag-on-action)] disabled:opacity-50">{busy ? 'Making…' : 'Make my link'}</button>
        )}
        <p className="mt-3 rounded-md bg-[var(--ag-wash)] p-2.5 text-xs text-[var(--ag-muted)]">Anyone who has this link can see your agency&apos;s diary: times, addresses and the first name of each visitor. Keep it private. If it leaks, make a new link.</p>
        {err && <p className="mt-2 text-xs font-semibold text-[var(--ag-alert)]" role="alert">{err}</p>}
      </div>
    </div>
  );
}
