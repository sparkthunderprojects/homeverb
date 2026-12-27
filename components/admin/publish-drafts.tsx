'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';

export function PublishDrafts({ drafts }: { drafts: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (drafts === 0 && !msg) return null;

  async function publish() {
    if (!window.confirm(`Publish all ${drafts} draft guides? They go live on /guides straight away.`)) return;
    setBusy(true); setMsg(null);
    const supabase = createSupabaseBrowserClient();
    const now = new Date().toISOString();
    const { data, error } = await supabase.from('articles').update({ status: 'published', published_at: now }).eq('status', 'draft').select('id');
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message });
    bumpPublicData();
    setMsg({ ok: true, text: `${data?.length || 0} guides published.` });
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3">
      {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
      {drafts > 0 && (
        <button type="button" onClick={publish} disabled={busy} className="inline-flex items-center gap-1.5 rounded-[3px] border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}Publish all {drafts} drafts
        </button>
      )}
    </div>
  );
}
