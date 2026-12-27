'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { callSocial } from '@/components/dashboard/social-connect';
import { NETWORK_INFO, draftCaption, trackedLink, type Brief, type Network } from '@/lib/social-posts';

type Acc = { id: string; platform: Network; name: string; status: string };
export type PostRow = { id: string; platform: Network; account: string; status: string; when: string; url: string | null; error: string | null; metrics: { reach?: number; likes?: number; comments?: number; shares?: number; clicks?: number } };

export function ShareBox({ brief, accounts, images, posts }: { brief: Brief; accounts: Acc[]; images: string[]; posts: PostRow[] }) {
  const router = useRouter();
  const active = accounts.filter((a) => a.status === 'active');
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState<Record<string, string>>({});
  const [image, setImage] = useState(images[0] || '');
  const [when, setWhen] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const chosen = active.filter((a) => picked.includes(a.id));
  const caption = (a: Acc) => text[a.id] ?? draftCaption(brief, a.platform);
  const problems = useMemo(() => chosen.flatMap((a) => {
    const i = NETWORK_INFO[a.platform], t = caption(a);
    return [...(t.length > i.limit ? [`${i.label}: too long (${t.length} of ${i.limit})`] : []), ...(i.needsPhoto && !image ? [`${i.label} needs a photo`] : [])];
  }), [chosen, text, image]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async () => {
    setBusy(true); setMsg('');
    const sb = createSupabaseBrowserClient();
    const at = when ? new Date(when).toISOString() : new Date().toISOString();
    for (const a of chosen) {
      const { error } = await sb.rpc('social_queue_post', { p_property: brief.id, p_account: a.id, p_text: caption(a), p_when: at, p_image: image || null, p_link: trackedLink(brief.id, a.platform) });
      if (error) { setBusy(false); setMsg(error.message); return; }
    }
    if (!when) await callSocial('run');
    setBusy(false); setPicked([]); setText({});
    setMsg(when ? 'Scheduled.' : 'Sent. Any that did not go out show the reason below.');
    router.refresh();
  };
  const cancel = async (id: string) => { await createSupabaseBrowserClient().rpc('social_cancel_post', { p_id: id }); router.refresh(); };

  return (
    <section className="border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}>
      <h2 className="font-semibold text-slate-900">Share this home</h2>
      {active.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">Connect Facebook, Instagram, X or Pinterest to post this home from here. <a href="/dashboard/social" className="font-semibold text-teal-700 hover:underline">Connect accounts</a></p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {active.map((a) => (
              <label key={a.id} className="flex items-center gap-2 text-sm text-slate-800">
                <input type="checkbox" checked={picked.includes(a.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, a.id] : picked.filter((x) => x !== a.id))} />
                {NETWORK_INFO[a.platform].label}: {a.name}
              </label>
            ))}
          </div>
          {chosen.map((a) => (
            <div key={a.id} className="mt-3">
              <p className="text-xs font-medium text-slate-600">{NETWORK_INFO[a.platform].label} post ({caption(a).length} of {NETWORK_INFO[a.platform].limit})</p>
              <textarea value={caption(a)} onChange={(e) => setText({ ...text, [a.id]: e.target.value })} rows={a.platform === 'x' ? 4 : 6} className="mt-1 w-full border border-slate-300 p-2 text-sm" style={{ borderRadius: 3 }} />
            </div>
          ))}
          {chosen.length > 0 && (
            <>
              {images.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium text-slate-600">Photo</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {images.slice(0, 6).map((u) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <button key={u} type="button" onClick={() => setImage(u)} className={`border-2 ${image === u ? 'border-[#124E50]' : 'border-transparent'}`} style={{ borderRadius: 3 }}><img src={u} alt="" className="h-14 w-20 object-cover" style={{ borderRadius: 2 }} /></button>
                    ))}
                    <button type="button" onClick={() => setImage('')} className={`border px-2 text-xs ${image === '' ? 'border-[#124E50] font-semibold' : 'border-slate-300'}`} style={{ borderRadius: 3 }}>No photo</button>
                  </div>
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="text-sm text-slate-700">When <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="ml-2 border border-slate-300 px-2 py-1 text-sm" style={{ borderRadius: 3 }} /></label>
                <span className="text-xs text-slate-500">Leave empty to post now.</span>
              </div>
              {problems.length > 0 && <p className="mt-2 text-sm text-red-700">{problems.join('. ')}.</p>}
              <button disabled={busy || problems.length > 0} onClick={send} className="mt-3 bg-[#124E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50" style={{ borderRadius: 3 }}>{busy ? 'Working…' : when ? 'Schedule' : 'Post now'}</button>
            </>
          )}
          {msg && <p className="mt-2 text-sm text-slate-700">{msg}</p>}
        </>
      )}
      {posts.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-3">
          <h3 className="text-sm font-semibold text-slate-900">Posts for this home</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {posts.map((p) => (
              <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-slate-800">{NETWORK_INFO[p.platform].label} {p.account} · {p.status === 'posted' ? 'Posted' : p.status === 'scheduled' ? 'Scheduled' : p.status === 'failed' ? 'Failed' : p.status === 'posting' ? 'Sending' : 'Cancelled'} {p.when}</span>
                <span className="text-slate-600">
                  {p.status === 'posted' && (<>Reach {p.metrics.reach ?? 0} · Likes {p.metrics.likes ?? 0} · Comments {p.metrics.comments ?? 0}{p.metrics.shares ? ` · Shares ${p.metrics.shares}` : ''}{p.metrics.clicks ? ` · Clicks ${p.metrics.clicks}` : ''} {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="ml-2 font-semibold text-teal-700 hover:underline">View</a>}</>)}
                  {p.status === 'failed' && <span className="text-red-700">{p.error}</span>}
                  {(p.status === 'scheduled' || p.status === 'failed') && <button onClick={() => cancel(p.id)} className="ml-3 text-xs font-semibold text-slate-600 hover:underline">Cancel</button>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
