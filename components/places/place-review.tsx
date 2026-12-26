'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';
import { PLACE_SECTIONS, type PlaceProfile } from '@/lib/places-profile';

/** Read, fix, approve or send back one place profile. Approving re-runs the checks on the current text. */
export function PlaceReview({ place }: { place: PlaceProfile }) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const [summary, setSummary] = useState(place.summary || '');
  const [sections, setSections] = useState<Record<string, string>>(place.sections || {});
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const [problems, setProblems] = useState<string[]>(place.check_report?.problems || []);
  const [busy, setBusy] = useState(false);
  const live = place.status === 'approved';

  const save = async () => {
    setBusy(true); setMsg('Saving...');
    const { error } = await sb.from('place_profiles').update({ summary, sections }).eq('slug', place.slug);
    if (error) { setMsg('Could not save.'); setBusy(false); return false; }
    const { data } = await sb.rpc('place_profile_check', { p_slug: place.slug });
    bumpPublicData();
    setProblems((data as any)?.problems || []);
    setMsg((data as any)?.ok ? 'Saved. All checks pass.' : 'Saved. Some checks fail, see the list.');
    setBusy(false); return true;
  };
  const decide = async (action: string, withNote = false) => {
    setBusy(true); setMsg('');
    if (action === 'approve' && !(await save())) return;
    const { error } = await sb.rpc('admin_place_decide', { p_slug: place.slug, p_action: action, p_note: withNote ? note : null });
    setBusy(false);
    if (error) { setMsg(error.message.replace(/^Checks failed: /, 'Cannot approve yet: ')); return; }
    bumpPublicData();
    router.push('/admin/places'); router.refresh();
  };
  const area = 'w-full border border-slate-300 bg-white p-2 text-sm leading-relaxed';
  return (
    <div>
      {place.review_note && <p className="mb-4 border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Your note from last time: {place.review_note}</p>}
      <section className="mb-6 border border-slate-200 bg-white p-4">
        <h2 className="mb-1 text-base font-semibold text-slate-900">Automatic checks</h2>
        {problems.length === 0 ? <p className="text-sm text-emerald-700">All checks pass{place.word_count ? ` (${place.word_count.toLocaleString('en-GB')} words)` : ''}.</p> : <ul className="list-disc pl-5 text-sm text-red-700">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
        <p className="mt-2 text-xs text-slate-500">The checks cover length, sources for every section, a dated population figure and banned phrases. They cannot tell whether a fact is true. That is what your read is for, using the source links below.</p>
      </section>
      <section className="mb-6 border border-slate-200 bg-white p-4">
        <h2 className="mb-2 text-base font-semibold text-slate-900">The text</h2>
        <label className="mb-1 block text-xs font-semibold text-slate-600">Opening sentence (shown under the page title)</label>
        <textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className={area} />
        {PLACE_SECTIONS.map((s) => (
          <div key={s.key} className="mt-4">
            <label className="mb-1 block text-xs font-semibold text-slate-600">{s.label} <span className="font-normal text-slate-400">({(sections[s.key] || '').trim().split(/\s+/).filter(Boolean).length} words)</span></label>
            <textarea rows={Math.max(5, Math.ceil((sections[s.key] || '').length / 110))} value={sections[s.key] || ''} onChange={(e) => setSections({ ...sections, [s.key]: e.target.value })} className={area} />
          </div>
        ))}
        <p className="mt-2 text-xs text-slate-500">Leave a blank line between paragraphs.</p>
        <button type="button" disabled={busy} onClick={save} className="mt-3 border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">Save changes</button>
      </section>
      <section className="mb-6 border border-slate-200 bg-white p-4">
        <h2 className="mb-2 text-base font-semibold text-slate-900">Also on the page</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs font-semibold text-slate-600">At a glance</dt><dd>{place.facts.map((f) => `${f.label}: ${f.value}`).join(' · ') || 'None'}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-600">Population</dt><dd>{place.population?.figure ? `${place.population.figure} (${place.population.year}, ${place.population.geography})` : 'None'}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-600">Things to see</dt><dd>{(place.lists.things_to_see || []).map((i) => i.name).join(', ') || 'None'}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-600">Getting around</dt><dd>{(place.lists.getting_around || []).map((i) => `${i.mode}: ${i.text}`).join(' · ') || 'None'}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-600">Housing</dt><dd>{(place.lists.housing || []).map((i) => i.name).join(', ') || 'None'}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-600">Nearby places</dt><dd>{place.nearby.map((n) => n.name).join(', ') || 'None'}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs font-semibold text-slate-600">Search listing</dt><dd><span className="font-medium">{place.seo?.title}</span><br />{place.seo?.description}</dd></div>
        </dl>
      </section>
      <section className="mb-6 border border-slate-200 bg-white p-4">
        <h2 className="mb-2 text-base font-semibold text-slate-900">Sources</h2>
        <ul className="space-y-1 text-sm">{place.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-teal-800 hover:underline">{s.name}</a> <span className="text-xs text-slate-500">used for {(s.used_for || []).join(', ') || 'general'}</span></li>)}</ul>
      </section>
      <section className="border border-slate-200 bg-white p-4">
        <h2 className="mb-2 text-base font-semibold text-slate-900">Decision</h2>
        <div className="flex flex-wrap items-center gap-2">
          {!live && <button type="button" disabled={busy} onClick={() => decide('approve')} className="bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50">Approve and publish</button>}
          {live && <button type="button" disabled={busy} onClick={() => decide('unpublish')} className="border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">Take offline</button>}
          <button type="button" disabled={busy} onClick={() => decide('reject', true)} className="border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">Reject</button>
        </div>
        <label className="mt-4 block text-xs font-semibold text-slate-600">Send back to be rewritten (say what to change)</label>
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: the history is too short, and check the claim about the market charter." className={area} />
        <button type="button" disabled={busy || !note.trim()} onClick={() => decide('send_back', true)} className="mt-2 border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">Send back with this note</button>
        {msg && <p className="mt-3 text-sm text-slate-700">{msg}</p>}
        <p className="mt-2 text-xs text-slate-500">Approving checks the text again first. Sent-back places are rewritten at the next daily run, before anything else in the queue.</p>
      </section>
    </div>
  );
}
