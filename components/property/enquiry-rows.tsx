'use client';

import { useEffect, useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { SlideOut } from '@/components/agents/slide-out';
import { ReferToBroker } from '@/components/property/refer-to-broker';
import { STAGES } from '@/lib/completeness';
import { fillTemplate } from '@/lib/reply-templates';
import { MORTGAGES, POSITIONS, TIMEFRAMES, labelOf, readyToMove } from '@/lib/buyer-profile';

export type EnquiryRow = { id: string; property_id: string | null; name: string; email: string; phone: string | null; message: string; kind: string; status: string; created_at: string; responded_at: string | null; propertyLabel: string; agent_note?: string | null; contactName?: string | null; buyer_position?: string | null; mortgage_status?: string | null; move_timeframe?: string | null; assigned_to?: string | null };

const fmt = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const stageOf = (r: EnquiryRow) => (STAGES.some((s) => s.key === r.status) ? r.status : r.responded_at ? 'replied' : 'new');

export function EnquiryRows({ rows: initial, agencyId, agencyName, team = [], myProfileId = null }: { rows: EnquiryRow[]; agencyId: string; agencyName: string; team?: { id: string; name: string }[]; myProfileId?: string | null }) {
  const [look, setLook] = useState(false);
  const [selId, setSelId] = useState<string | null>(null);
  const [soOpen, setSoOpen] = useState(false);
  useEffect(() => {
    const read = () => { try { setLook(localStorage.getItem('hv_agent_look') === 'new'); } catch { setLook(false); } };
    read();
    window.addEventListener('hv-agent-look', read);
    return () => window.removeEventListener('hv-agent-look', read);
  }, []);
  const [who, setWho] = useState<'all' | 'mine' | 'none'>('all');
  const [rows, setRows] = useState(initial.map((r) => ({ ...r, status: stageOf(r) })));
  const [filter, setFilter] = useState<string>('all');
  const [err, setErr] = useState('');
  const sb = () => createSupabaseBrowserClient();
  const [templates, setTemplates] = useState<{ id: string; title: string; body: string }[] | null>(null);
  const [msg, setMsg] = useState('');
  const [drafting, setDrafting] = useState<string | null>(null);
  const draftReply = async (r: EnquiryRow) => {
    setDrafting(r.id); setErr('');
    try {
      const res = await fetch('/api/agent-draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ enquiryId: r.id }) });
      const j = await res.json();
      if (!res.ok || !j.draft) { setErr(j.error || 'Could not draft that.'); return; }
      window.location.href = `mailto:${r.email}?subject=${encodeURIComponent(`Re: ${r.propertyLabel}`)}&body=${encodeURIComponent(j.draft)}`;
    } catch { setErr('Could not draft that.'); } finally { setDrafting(null); }
  };
  const loadTemplates = async () => {
    if (templates) return;
    const { data } = await sb().from('reply_templates').select('id, title, body').eq('agency_id', agencyId).order('title').limit(100);
    setTemplates((data as any[]) || []);
  };
  const applyTemplate = (r: EnquiryRow, id: string) => {
    const t = (templates || []).find((x) => x.id === id);
    if (!t) return;
    const body = fillTemplate(t.body, { name: r.name, address: r.propertyLabel, agency: agencyName });
    window.location.href = `mailto:${r.email}?subject=${encodeURIComponent(`Re: ${r.propertyLabel}`)}&body=${encodeURIComponent(body)}`;
    if (r.status === 'new') setStage(r.id, 'replied');
  };
  const remind = async (r: EnquiryRow, days: number) => {
    setErr(''); setMsg('');
    const due = new Date(Date.now() + days * 86400000);
    const key = `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, '0')}-${String(due.getDate()).padStart(2, '0')}`;
    const { error } = await sb().from('agent_tasks').insert({ agency_id: agencyId, title: `Follow up with ${r.name}`.slice(0, 200), notes: r.propertyLabel.slice(0, 500), due_date: key, link_type: 'enquiry', link_id: r.id });
    if (error) return setErr('Could not set that reminder. Please try again.');
    setMsg(`Reminder set for ${due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}. You will find it under Tasks.`);
  };
  const saveContact = async (r: EnquiryRow) => {
    setErr(''); setMsg('');
    const { error } = await sb().from('agent_contacts').insert({ agency_id: agencyId, kind: 'buyer', name: r.name.slice(0, 120), email: r.email.slice(0, 200), phone: r.phone ? r.phone.slice(0, 40) : null, notes: `Enquired about ${r.propertyLabel}`.slice(0, 2000) });
    if (error) return setErr('Could not save that contact. Please try again.');
    setMsg(`${r.name} saved to Contacts.`);
  };

  const setStage = async (id: string, stage: string) => {
    setErr('');
    const row = rows.find((r) => r.id === id);
    if (!row) return;
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { status: stage, stage_updated_at: now };
    if (stage !== 'new' && !row.responded_at) patch.responded_at = now;
    const { error } = await sb().from('enquiries').update(patch).eq('id', id);
    if (error) return setErr('Could not update that enquiry. Please try again.');
    setRows((list) => list.map((x) => (x.id === id ? { ...x, status: stage, responded_at: (patch.responded_at as string) || x.responded_at } : x)));
  };
  const saveNote = async (id: string, note: string) => {
    const { error } = await sb().from('enquiries').update({ agent_note: note.trim() || null }).eq('id', id);
    if (error) setErr('Could not save that note.');
  };

  if (rows.length === 0) return <p className="rounded-[3px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">No enquiries yet. They will appear here as soon as someone contacts you about a listing.</p>;
  const byStage = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const shown = who === 'mine' ? byStage.filter((r) => r.assigned_to && r.assigned_to === myProfileId) : who === 'none' ? byStage.filter((r) => !r.assigned_to) : byStage;
  const assign = async (r: EnquiryRow, v: string) => {
    const prev = r.assigned_to ?? null;
    setRows((l) => l.map((x) => (x.id === r.id ? { ...x, assigned_to: v || null } : x)));
    const { error } = await sb().from('enquiries').update({ assigned_to: v || null }).eq('id', r.id);
    if (error) { setErr('Could not save who handles that.'); setRows((l) => l.map((x) => (x.id === r.id ? { ...x, assigned_to: prev } : x))); }
  };
  const count = (k: string) => rows.filter((r) => r.status === k).length;
  const selRow = shown.find((r) => r.id === selId) || shown[0] || null;
  const card = (r: EnquiryRow) => (
          <li key={r.id} className={`rounded-[3px] border bg-white p-4 ${r.status === 'new' ? 'border-teal-300' : 'border-slate-200'}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{r.name} <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{r.kind === 'viewing' ? 'Viewing request' : r.kind === 'valuation' ? 'Valuation' : 'Enquiry'}</span></p>
                <p className="text-xs text-slate-500">{fmt(r.created_at)} · {r.propertyLabel}{r.contactName ? ` · for ${r.contactName}` : ''}</p>
              </div>
              <select value={r.status} onChange={(e) => setStage(r.id, e.target.value)} aria-label="Stage" className="rounded-[3px] border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700">
                {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
            {(r.buyer_position || r.mortgage_status || r.move_timeframe) && (
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-600">
                {readyToMove(r.mortgage_status, r.move_timeframe) && <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-800">Ready to move</span>}
                {[labelOf(POSITIONS, r.buyer_position), labelOf(MORTGAGES, r.mortgage_status), labelOf(TIMEFRAMES, r.move_timeframe)].filter(Boolean).map((t) => <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5">{t}</span>)}
              </p>
            )}
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{r.message}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Re: ${r.propertyLabel}`)}`} onClick={() => r.status === 'new' && setStage(r.id, 'replied')} className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#124E50] px-3 py-1.5 font-semibold text-white"><Mail className="h-4 w-4" /> Reply</a>
              {r.phone && <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1.5 rounded-[3px] border border-slate-300 px-3 py-1.5 font-semibold text-slate-700"><Phone className="h-4 w-4" /> {r.phone}</a>}
              <button type="button" onClick={() => draftReply(r)} disabled={drafting === r.id} className="rounded-[3px] border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700">{drafting === r.id ? 'Drafting...' : 'Draft a reply'}</button>
              <ReferToBroker enquiryId={r.id} buyerName={r.name} />
              {team.length > 0 && (
                <select value={r.assigned_to || ''} onChange={(e) => assign(r, e.target.value)} aria-label="Handled by" className="rounded-[3px] border border-slate-300 px-2 py-1.5 text-sm text-slate-700">
                  <option value="">Unassigned</option>
                  {team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              )}
              <select value="" onFocus={loadTemplates} onMouseDown={loadTemplates} onChange={(e) => applyTemplate(r, e.target.value)} aria-label="Reply with a template" className="rounded-[3px] border border-slate-300 px-2 py-1.5 text-sm text-slate-700">
                <option value="">{templates && templates.length === 0 ? 'No templates yet' : 'Reply with a template'}</option>
                {(templates || []).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
              <select value="" onChange={(e) => e.target.value && remind(r, Number(e.target.value))} aria-label="Remind me to follow up" className="rounded-[3px] border border-slate-300 px-2 py-1.5 text-sm text-slate-700">
                <option value="">Remind me</option><option value="1">Tomorrow</option><option value="2">In 2 days</option><option value="7">In a week</option>
              </select>
              <button type="button" onClick={() => saveContact(r)} className="rounded-[3px] border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700">Save contact</button>
            </div>
            <textarea defaultValue={r.agent_note || ''} onBlur={(e) => saveNote(r.id, e.target.value)} rows={1} maxLength={500} placeholder="Private note (only your team sees this)" className="mt-3 w-full rounded-[3px] border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-teal-600" />
          </li>
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {[{ key: 'all', label: 'All' }, ...STAGES].map((s) => (
          <button key={s.key} onClick={() => setFilter(s.key)} aria-pressed={filter === s.key} className={`rounded-full border px-3 py-1 text-xs font-semibold ${filter === s.key ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
            {s.label} {s.key === 'all' ? rows.length : count(s.key)}
          </button>
        ))}
      </div>
      {team.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5 text-xs">
          {([['all', 'Everyone'], ['mine', 'Mine'], ['none', 'Unassigned']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setWho(k)} aria-pressed={who === k} disabled={k === 'mine' && !myProfileId} className={`rounded-[3px] border px-3 py-1 font-semibold disabled:opacity-40 ${who === k ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 text-slate-600'}`}>{l}</button>
          ))}
        </div>
      )}
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      {msg && <p className="mb-3 text-sm text-teal-800">{msg}</p>}
      {look ? (
        <div className="hv-mail hv-mail-so">
          <ul className="hv-mail-list" aria-label="Enquiries">
            {shown.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => { setSelId(r.id); setSoOpen(true); }} aria-haspopup="dialog" className={`hv-mail-row ${r.status === 'new' ? 'hv-mail-new' : ''}`}>
                  <span className="hv-mail-top"><b>{r.name}</b><small>{fmt(r.created_at)}</small></span>
                  <span className="hv-mail-prop">{r.propertyLabel}</span>
                  <span className="hv-mail-snip">{r.message}</span>
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="hv-muted" style={{ padding: 16 }}>Nothing in this view.</li>}
          </ul>
          <SlideOut open={soOpen && !!selRow} onClose={() => setSoOpen(false)} title={selRow?.name || ''} subtitle={selRow ? [selRow.email, selRow.phone].filter(Boolean).join(' · ') : ''}>
            <div className="hv-so-enq">{selRow && <ul>{card(selRow)}</ul>}</div>
          </SlideOut>
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map(card)}
        </ul>
      )}
    </div>
  );
}
