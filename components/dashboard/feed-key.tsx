'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Check, KeyRound, RefreshCw } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

/** The agency's private upload address. Shown only to that agency's signed-in users. */
export function FeedKeyCard({ feedId, token, siteUrl }: { feedId: string; token: string; siteUrl: string }) {
  const router = useRouter();
  const [current, setCurrent] = useState(token);
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const url = `${siteUrl}/api/feed/${current}`;
  const masked = `${siteUrl}/api/feed/${current.slice(0, 6)}${'•'.repeat(24)}${current.slice(-4)}`;

  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setShown(true); }
  }
  async function rotate() {
    if (!window.confirm('Make a new feed address? Your current address stops working straight away, so your software supplier will need the new one.')) return;
    setBusy(true); setErr('');
    const { data, error } = await createSupabaseBrowserClient().rpc('rotate_feed_token', { p_feed: feedId });
    setBusy(false);
    if (error || !data) { setErr('Could not make a new address. Try again.'); return; }
    setCurrent(data as string); setShown(true); router.refresh();
  }

  return (
    <div className="border-t border-slate-100 px-5 py-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><KeyRound className="h-4 w-4 text-teal-600" /> Your feed address</div>
      <p className="mt-1 text-sm text-slate-600">
        Give this address to your software supplier (or post your BLM file to it yourself). It is private to your agency, so do not share it publicly.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-[3px] border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">{shown ? url : masked}</code>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-[3px] border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy'}
        </button>
        <button type="button" onClick={() => setShown((s) => !s)} className="rounded-[3px] border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">{shown ? 'Hide' : 'Show'}</button>
        <button type="button" onClick={rotate} disabled={busy} className="inline-flex items-center gap-1.5 rounded-[3px] border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw className="h-4 w-4" /> New address
        </button>
      </div>
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
        <li>Send it as a <strong>.blm</strong> file, or a <strong>.zip</strong> with the .blm and your photos, using POST.</li>
        <li>Send the full file each time. Properties missing from it are taken off Homeverb. Sold and let ones stay.</li>
        <li>Photos can be web addresses in the file, or files inside the zip.</li>
      </ul>
      <FeedUploadNow token={current} />
    </div>
  );
}

type UploadResult = { ok: boolean; error?: string; created?: number; updated?: number; withdrawn?: number; images?: number; errors?: string[]; notes?: string[] };

/** Lets an agent send a file by hand, the same way their software would. */
function FeedUploadNow({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<UploadResult | null>(null);

  async function send(file: File | undefined) {
    if (!file) return;
    setBusy(true); setRes(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const r = await fetch(`/api/feed/${token}`, { method: 'POST', body: form });
      const j = (await r.json().catch(() => null)) as UploadResult | null;
      setRes(j || { ok: false, error: 'The upload failed. Try again.' });
      if (j?.ok) router.refresh();
    } catch {
      setRes({ ok: false, error: 'The upload could not be sent. Check your connection and try again.' });
    }
    setBusy(false);
  }

  return (
    <div className="mt-4 rounded-[3px] border border-slate-200 bg-slate-50 p-4">
      <div className="text-sm font-semibold text-slate-900">Send a file now</div>
      <p className="mt-1 text-sm text-slate-600">Choose a .blm file, or a .zip with the .blm and photos (up to 90 MB). It is processed the same way as a feed from your software, so properties missing from the file are taken off.</p>
      <label className={`mt-3 inline-flex cursor-pointer items-center rounded-[3px] bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 ${busy ? 'pointer-events-none opacity-50' : ''}`}>
        {busy ? 'Sending…' : 'Choose file'}
        <input type="file" accept=".blm,.zip,.txt" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; send(f); }} />
      </label>
      {res && !res.ok && <p className="mt-3 text-sm text-red-600">{res.error || 'The file could not be read.'}</p>}
      {res?.ok && (
        <div className="mt-3 text-sm text-slate-700">
          <p className="font-medium text-emerald-700">Done: {res.created ?? 0} added, {res.updated ?? 0} updated, {res.withdrawn ?? 0} taken off, {res.images ?? 0} photos stored.</p>
          {(res.errors?.length ?? 0) > 0 && <ul className="mt-1 list-disc pl-5 text-red-600">{res.errors!.map((e, i) => <li key={i}>{e}</li>)}</ul>}
          {(res.notes?.length ?? 0) > 0 && <ul className="mt-1 list-disc pl-5 text-slate-600">{res.notes!.map((n, i) => <li key={i}>{n}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}

/** Shown when the agency has no feed yet. */
export function SetUpFeed() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go() {
    setBusy(true); setErr('');
    const { data, error } = await createSupabaseBrowserClient().rpc('ensure_my_feed');
    setBusy(false);
    if (error || !data) { setErr('Could not set up your feed. Try again.'); return; }
    router.refresh();
  }
  return (
    <div>
      <button type="button" onClick={go} disabled={busy} className="mt-4 rounded-[3px] bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50">
        {busy ? 'Setting up…' : 'Set up my feed'}
      </button>
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
    </div>
  );
}
