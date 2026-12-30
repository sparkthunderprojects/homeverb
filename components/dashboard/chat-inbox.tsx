'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Paperclip } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { fillTemplate } from '@/lib/reply-templates';
import { IMAGES_URL } from '@/lib/images';
import { niceSize } from '@/components/chat/chat-widget';

type Sess = { id: string; agency_id: string; branch_id: string | null; property_id: string | null; visitor_name: string | null; visitor_contact: string | null; status: 'open' | 'closed'; assigned_to: string | null; assigned_label: string | null; booked: boolean; created_at: string; last_message_at: string; first_reply_at: string | null; closed_at: string | null; enquiry_id: string | null };
type Pres = { user_id: string; branch_id: string | null; label: string; online_until: string };
type AMsg = { id: number; sender: 'visitor' | 'agent' | 'system'; sender_label: string | null; body: string; file_url: string | null; file_name: string | null; file_size: number | null; created_at: string };
type PropInfo = { id: string; address: string; sub: string; img: string | null; floorplan: string | null };
export type ChatSettings = { enabled: boolean; hours_only: boolean; paused: boolean };
type Branch = { id: string; name: string };
type Tpl = { id: string; title: string; body: string };
type Tab = 'inbox' | 'all' | 'reports' | 'saved' | 'settings';

const SESS_COLS = 'id, agency_id, branch_id, property_id, visitor_name, visitor_contact, status, assigned_to, assigned_label, booked, created_at, last_message_at, first_reply_at, closed_at, enquiry_id';
const first = (l: string | null) => (l || '').split(',')[0] || 'A colleague';
const hm = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
const mins = (iso: string, now: number) => Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
const ago = (iso: string, now: number) => { const m = mins(iso, now); return m < 1 ? 'Just now' : m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }); };
const secsText = (s: number | null) => (s == null ? 'No replies yet' : s < 90 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`);
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

function ukParts(iso: string) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date(iso));
  return { day: p.find((x) => x.type === 'weekday')?.value || '', hour: Number(p.find((x) => x.type === 'hour')?.value) % 24 };
}

function report(all: Sess[], days: number, branchId?: string) {
  const cut = Date.now() - days * 86400_000;
  const list = all.filter((s) => new Date(s.created_at).getTime() >= cut && (!branchId || s.branch_id === branchId));
  const answered = list.filter((s) => s.first_reply_at);
  const missed = list.filter((s) => !s.first_reply_at && s.status === 'closed');
  const secs = answered.map((s) => (new Date(s.first_reply_at!).getTime() - new Date(s.created_at).getTime()) / 1000).sort((a, b) => a - b);
  const median = secs.length ? secs[Math.floor(secs.length / 2)] : null;
  let evenings = 0, saturdays = 0, daytime = 0, lateMissed = 0;
  for (const s of list) {
    const { day, hour } = ukParts(s.created_at);
    const weekday = !['Sat', 'Sun'].includes(day);
    if (weekday && hour >= 18 && hour < 22) evenings++;
    else if (day === 'Sat' && hour < 12) saturdays++;
    else if (weekday && hour >= 9 && hour < 18) daytime++;
  }
  for (const s of missed) if (ukParts(s.created_at).hour >= 18) lateMissed++;
  return { total: list.length, answered: answered.length, missed: missed.length, median, viewings: list.filter((s) => s.booked).length, contact: list.filter((s) => s.visitor_contact).length, evenings, saturdays, daytime, lateMissed };
}

const btn = 'rounded-[3px] border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-semibold text-[#124E50] hover:bg-slate-50 disabled:opacity-50';
const btnP = 'rounded-[3px] bg-[#124E50] px-3 py-1.5 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50';
const inputCls = 'w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';

function Toggle({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`relative h-[18px] w-[34px] shrink-0 rounded-full transition-colors disabled:opacity-50 ${on ? 'bg-[#124E50]' : 'bg-slate-300'}`}>
      <span className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white transition-all ${on ? 'left-[18px]' : 'left-[2px]'}`} />
    </button>
  );
}

export function ChatInbox({ userId, agencyId, agencyName, isManager, branches, settings: s0, templates, chatName }: { userId: string; agencyId: string; agencyName: string; isManager: boolean; branches: Branch[]; settings: ChatSettings; templates: Tpl[]; chatName: string }) {
  const [sb] = useState(() => createSupabaseBrowserClient());
  const [tab, setTab] = useState<Tab>('inbox');
  const [online, setOnline] = useState(false);
  const [sessions, setSessions] = useState<Sess[]>([]);
  const [pres, setPres] = useState<Pres[]>([]);
  const [props, setProps] = useState<Record<string, PropInfo>>({});
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<'open' | 'waiting' | 'closed'>('open');
  const [scope, setScope] = useState<'mine' | 'branch'>('mine');
  const [branchFilter, setBranchFilter] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<AMsg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [settings, setSettings] = useState(s0);
  const [name, setName] = useState(chatName);
  const [savedName, setSavedName] = useState(false);
  const [days, setDays] = useState<7 | 30>(7);
  const [now, setNow] = useState(Date.now());
  const [seen, setSeen] = useState<Record<string, string>>({});
  const [handOpen, setHandOpen] = useState(false);
  const [vwOpen, setVwOpen] = useState(false);
  const [vwWhen, setVwWhen] = useState('');
  const [vwMsg, setVwMsg] = useState('');
  const lastMsg = useRef(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const onlineRef = useRef(false);
  onlineRef.current = online;

  useEffect(() => {
    try { setOnline(localStorage.getItem('hv-chat-online') === '1'); setSeen(JSON.parse(localStorage.getItem('hv-chat-seen') || '{}')); } catch {}
  }, []);

  // say we are online (or not); presence runs out after about 75 seconds, so closing this page puts you offline
  useEffect(() => {
    const beat = () => { sb.rpc('chat_heartbeat', { p_online: onlineRef.current }).then(() => {}, () => {}); };
    beat();
    if (!online) return;
    const t = setInterval(beat, 30_000);
    return () => clearInterval(t);
  }, [online, sb]);
  useEffect(() => { const off = () => { sb.rpc('chat_heartbeat', { p_online: false }).then(() => {}, () => {}); }; window.addEventListener('pagehide', off); return () => { window.removeEventListener('pagehide', off); }; }, [sb]);

  const load = useCallback(async () => {
    if (document.hidden) return;
    const [{ data: s }, { data: p }] = await Promise.all([
      sb.from('chat_sessions').select(SESS_COLS).order('last_message_at', { ascending: false }).limit(300),
      sb.from('chat_presence').select('user_id, branch_id, label, online_until'),
    ]);
    setSessions((s || []) as Sess[]); setPres((p || []) as Pres[]); setNow(Date.now()); setLoaded(true);
  }, [sb]);
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);

  // details of the homes people are chatting about
  useEffect(() => {
    const ids = Array.from(new Set(sessions.map((x) => x.property_id).filter((x): x is string => !!x && !props[x])));
    if (!ids.length) return;
    sb.from('properties').select('id, address_line_1, town, bedrooms, property_type, floorplan_url, property_images (url, position)').in('id', ids.slice(0, 60)).then(({ data }) => {
      const add: Record<string, PropInfo> = {};
      for (const r of (data || []) as any[]) {
        const im = [...(r.property_images || [])].sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0))[0];
        add[r.id] = { id: r.id, address: [r.address_line_1, r.town].filter(Boolean).join(', ') || 'Listing', sub: [r.bedrooms ? `${r.bedrooms} bed` : '', String(r.property_type || '').replace(/_/g, ' ')].filter(Boolean).join(' '), img: im?.url || null, floorplan: r.floorplan_url || null };
      }
      setProps((p) => ({ ...p, ...add }));
    }, () => {});
  }, [sessions, props, sb]);

  const cur = sessions.find((x) => x.id === sel) || null;

  // messages of the chat that is open
  useEffect(() => {
    setMsgs([]); lastMsg.current = 0; setHandOpen(false); setVwOpen(false); setVwMsg('');
    if (!sel) return;
    let stop = false;
    const get = async () => {
      if (document.hidden) return;
      const { data } = await sb.from('chat_messages').select('id, sender, sender_label, body, file_url, file_name, file_size, created_at').eq('session_id', sel).gt('id', lastMsg.current).order('id').limit(200);
      if (stop || !data?.length) return;
      lastMsg.current = (data as AMsg[])[data.length - 1].id;
      setMsgs((m) => [...m, ...(data as AMsg[]).filter((x) => !m.some((y) => y.id === x.id))]);
    };
    get();
    const t = setInterval(get, 3000);
    return () => { stop = true; clearInterval(t); };
  }, [sel, sb]);
  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight }); }, [msgs.length, sel]);

  // chats you have looked at are no longer "new"
  useEffect(() => {
    if (!cur) return;
    if (seen[cur.id] === cur.last_message_at) return;
    const n = { ...seen, [cur.id]: cur.last_message_at };
    setSeen(n);
    try { localStorage.setItem('hv-chat-seen', JSON.stringify(n)); } catch {}
  }, [cur, seen]);

  const isNew = (x: Sess) => x.status === 'open' && seen[x.id] !== x.last_message_at && (x.assigned_to === userId || !x.assigned_to);
  const attention = sessions.filter((x) => x.status === 'open' && (!x.first_reply_at || isNew(x))).length;
  useEffect(() => { document.title = attention ? `(${attention}) Live chat` : 'Live chat'; }, [attention]);

  const onlineNow = useMemo(() => pres.filter((p) => new Date(p.online_until).getTime() > now), [pres, now]);
  const branchName = (id: string | null) => branches.find((b) => b.id === id)?.name || null;
  const label = (x: Sess) => x.visitor_name || 'Visitor';
  const where = (x: Sess) => (x.property_id && props[x.property_id]?.address) || 'the agency page';

  const mine = (x: Sess) => (scope === 'branch' ? x.branch_id === branchFilter : x.assigned_to === userId || !x.assigned_to);
  const base = sessions.filter(mine);
  const open = base.filter((x) => x.status === 'open');
  const waiting = open.filter((x) => !x.first_reply_at);
  const closed = base.filter((x) => x.status === 'closed');
  const list = filter === 'open' ? open : filter === 'waiting' ? waiting : closed;

  const refresh = async () => { await load(); };
  const act = async (fn: () => PromiseLike<{ error?: unknown; data?: unknown }>, fail: string) => {
    setErr(''); setBusy(true);
    const r = await fn(); setBusy(false);
    if (r.error || r.data === false) { setErr(fail); return false; }
    await refresh(); return true;
  };

  const sendNow = async (body: string, file?: { url: string; name: string; size: number }) => {
    if (!cur || (!body.trim() && !file)) return;
    const ok = await act(() => sb.rpc('chat_agent_send', { p_id: cur.id, p_body: body, p_file_url: file?.url ?? null, p_file_name: file?.name ?? null, p_file_size: file?.size ?? null }), 'That did not send. The chat may have ended.');
    if (ok) setText('');
  };
  const upload = async (f: File) => {
    setErr(''); setBusy(true);
    const fd = new FormData(); fd.append('file', f);
    const r = await fetch('/api/chat/attach', { method: 'POST', body: fd });
    const j = (await r.json().catch(() => ({}))) as { url?: string; name?: string; size?: number; error?: string };
    setBusy(false);
    if (!r.ok || !j.url) { setErr(j.error || 'The file did not upload.'); return; }
    await sendNow(text, { url: j.url, name: j.name || f.name, size: j.size || f.size });
  };
  const closeChat = async () => { if (cur && window.confirm('Close this chat? If the visitor left details, it is saved to Enquiries.')) await act(() => sb.rpc('chat_agent_close', { p_id: cur.id }), 'Could not close that chat.'); };
  const handTo = async (uid: string) => { if (!cur) return; setHandOpen(false); await act(() => sb.rpc('chat_agent_assign', { p_id: cur.id, p_to: uid }), 'Could not hand over that chat.'); };
  const takeOver = async (id: string) => { await act(() => sb.rpc('chat_agent_assign', { p_id: id, p_to: userId }), 'Could not take over that chat.'); setSel(id); setTab('inbox'); setScope('branch'); setBranchFilter(sessions.find((x) => x.id === id)?.branch_id ?? null); };
  const join = async (id: string) => { await act(() => sb.rpc('chat_agent_join', { p_id: id }), 'Could not join that chat.'); setSel(id); setTab('inbox'); setScope('branch'); setBranchFilter(sessions.find((x) => x.id === id)?.branch_id ?? null); setFilter('open'); };

  const addViewing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cur || !vwWhen) return;
    const c = cur.visitor_contact || '';
    const { error } = await sb.from('viewings').insert({
      agency_id: agencyId, visitor_name: cur.visitor_name || 'Chat visitor', property_id: cur.property_id,
      visitor_email: c.includes('@') ? c : null, visitor_phone: c && !c.includes('@') ? c : null,
      starts_at: new Date(vwWhen).toISOString(), notes: 'Booked from live chat',
    });
    if (error) { setVwMsg('Could not save the viewing. Please try again.'); return; }
    await sb.from('chat_sessions').update({ booked: true }).eq('id', cur.id);
    setVwOpen(false); setVwWhen(''); setVwMsg('Added to your viewings.'); await refresh();
  };

  const saveSettings = async (n: ChatSettings) => {
    setSettings(n);
    const { error } = await sb.from('chat_settings').upsert({ agency_id: agencyId, enabled: n.enabled, hours_only: n.hours_only, paused: n.paused, updated_at: new Date().toISOString() }, { onConflict: 'agency_id' });
    if (error) { setSettings(settings); setErr('Could not save that setting.'); }
  };
  const saveName = async () => { await sb.rpc('chat_heartbeat', { p_online: onlineRef.current, p_name: name }); setSavedName(true); setTimeout(() => setSavedName(false), 2500); };
  const toggleOnline = (v: boolean) => { setOnline(v); try { localStorage.setItem('hv-chat-online', v ? '1' : '0'); } catch {} };

  const quick = useMemo(() => {
    const p = cur?.property_id ? props[cur.property_id] : null;
    const addr = p?.address || 'this property';
    const v = { name: cur?.visitor_name || '', address: addr, agency: agencyName };
    const out: { label: string; body: string }[] = [
      { label: 'Still available', body: `Yes, ${addr} is still available.` },
      { label: 'Book a viewing', body: 'I can book you a viewing. What day and time suit you?' },
      { label: 'Ask for a phone number', body: 'What is the best number to reach you on?' },
      { label: 'We are closed', body: 'We are closed right now. Leave your email or phone number and we will reply first thing.' },
    ];
    if (cur?.property_id) out.splice(2, 0, { label: 'Send the details', body: `Here are the full details of the property: ${window.location.origin}/properties/${cur.property_id}` });
    for (const t of templates.slice(0, 4)) out.push({ label: t.title, body: fillTemplate(t.body, v) });
    return out;
  }, [cur, props, templates, agencyName]);

  const staffNames = (b: string | null) => onlineNow.filter((p) => p.branch_id === b).map((p) => first(p.label)).join(', ');
  const fallbackFor = (b: Branch) => {
    const counts = new Map<string, number>();
    for (const p of onlineNow) if (p.branch_id && p.branch_id !== b.id) counts.set(p.branch_id, (counts.get(p.branch_id) || 0) + 1);
    const best = Array.from(counts.entries()).sort((a, c) => c[1] - a[1])[0];
    return best ? `Goes to ${branchName(best[0])}` : onlineNow.length ? 'Goes to whoever is online' : 'Visitors see the enquiry form';
  };

  const r7 = useMemo(() => report(sessions, 7), [sessions]);
  const rN = useMemo(() => report(sessions, days), [sessions, days]);
  const openChats = sessions.filter((x) => x.status === 'open');
  const waitingAll = openChats.filter((x) => !x.first_reply_at);
  const noBody = branches.filter((b) => !onlineNow.some((p) => p.branch_id === b.id));

  const TabBtn = ({ id, children }: { id: Tab; children: React.ReactNode }) => (
    <button type="button" onClick={() => setTab(id)} className={`py-2.5 text-sm font-semibold ${tab === id ? 'border-b-[3px] border-[#124E50] text-[#124E50]' : 'border-b-[3px] border-transparent text-slate-600 hover:text-slate-900'}`}>{children}</button>
  );

  const reportCards = (r: ReturnType<typeof report>, title: string) => {
    const peak = Math.max(1, r.evenings, r.saturdays, r.daytime);
    const bar = (l: string, n: number) => <div key={l}><p className="mt-2.5 text-[12.5px] text-slate-500">{l}{n ? ` (${n})` : ''}</p><div className="mt-1 h-2 rounded-[2px] bg-slate-200"><div className="h-2 rounded-[2px] bg-[#124E50]" style={{ width: `${Math.round((n / peak) * 100)}%` }} /></div></div>;
    return (
      <div className="space-y-3.5">
        <div className="rounded-[3px] border border-slate-200 bg-white px-4 pb-2 pt-4">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <dl className="mt-2 text-sm">
            {([['Chats', String(r.total)], ['Answered', String(r.answered)], ['Missed', String(r.missed)], ['Typical time to answer', secsText(r.median)], ['Became a viewing', String(r.viewings)], ['Left contact details', String(r.contact)]] as const).map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-slate-100 py-2 last:border-0"><dt className="text-slate-500">{k}</dt><dd className="font-bold text-slate-900">{v}</dd></div>
            ))}
          </dl>
        </div>
        <div className="rounded-[3px] border border-slate-200 bg-white p-4">
          <h3 className="text-sm font-bold text-slate-900">Busiest times</h3>
          {bar('Weekday evenings 6 to 9pm', r.evenings)}{bar('Saturday mornings', r.saturdays)}{bar('Weekday daytime', r.daytime)}
          <p className="mt-3 text-xs leading-snug text-slate-500">
            Missed chats are {r.missed} of {r.total}.{r.missed > 0 && r.lateMissed * 2 > r.missed ? ' Most were after 6pm.' : ''} When nobody is online, visitors see the enquiry form instead, so those do not appear here.
          </p>
        </div>
        <div className="rounded-[3px] border border-slate-200 bg-white p-4 text-[13px]">
          <b className="text-slate-900">Private to your agency.</b>
          <p className="mt-1 text-xs text-slate-500">These figures are never shown on Homeverb or compared with other agencies.</p>
        </div>
      </div>
    );
  };

  const offBanner = !settings.enabled && (
    <p className="mb-4 rounded-[3px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      Chat now is switched off, so nobody sees it on your pages. {isManager ? <>Switch it on in <button type="button" onClick={() => setTab('settings')} className="font-semibold underline">Settings</button>, then set yourself online.</> : 'Ask a manager to switch it on.'}
    </p>
  );

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="ag-display text-4xl font-semibold text-slate-900">Live chat</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isManager && tab === 'all' ? <>All branches of {agencyName}. Only managers can see this page.</> : <>Chats from your agency page and your listings. If a visitor leaves their details, the chat is saved as an enquiry.</>}
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <button type="button" onClick={() => toggleOnline(!online)} className={`flex items-center gap-2 rounded-[3px] px-3 py-2 font-semibold ${online ? 'bg-[#0d3a3c] text-white' : 'border border-slate-300 bg-white text-slate-700'}`}>
            <span className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-green-400' : 'bg-slate-400'}`} />{online ? 'You are online' : 'You are away'}
          </button>
        </div>
      </div>
      <p className="mt-1 text-xs text-slate-500">{online ? 'Visitors can chat with you while this page is open.' : 'Switch to online to receive chats. You go offline when you close this page.'}</p>

      <div className="mt-3 flex gap-7 border-b border-slate-200">
        <TabBtn id="inbox">My inbox</TabBtn>
        {isManager && <TabBtn id="all">All branches</TabBtn>}
        {isManager && <TabBtn id="reports">Reports</TabBtn>}
        <TabBtn id="saved">Saved replies</TabBtn>
        <TabBtn id="settings">Settings</TabBtn>
      </div>
      <div className="mt-4">{offBanner}</div>
      {err && <p role="alert" className="mb-3 text-sm text-red-700">{err}</p>}

      {tab === 'inbox' && (
        <div className="hv-chat-grid grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_280px]">
          <div className={`hv-chat-pane flex h-[740px] flex-col overflow-hidden rounded-[3px] border border-slate-200 bg-white ${sel ? 'max-lg:hidden' : ''}`}>
            <div className="flex gap-4 border-b border-slate-200 px-3.5 pt-3 text-[13px] font-semibold text-slate-600">
              {([['open', `Open (${open.length})`], ['waiting', `Waiting (${waiting.length})`], ['closed', 'Closed']] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => setFilter(k)} className={`pb-2.5 ${filter === k ? 'border-b-[3px] border-[#124E50] text-[#124E50]' : 'border-b-[3px] border-transparent'}`}>{l}</button>
              ))}
            </div>
            {scope === 'branch' && <p className="border-b border-slate-100 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">Showing {branchName(branchFilter) || 'one branch'}. <button type="button" onClick={() => setScope('mine')} className="font-semibold text-[#124E50] underline">Show only mine</button></p>}
            <ul className="flex-1 overflow-y-auto">
              {!loaded && <li className="p-4 text-sm text-slate-500">Loading…</li>}
              {loaded && list.length === 0 && <li className="p-4 text-sm text-slate-500">{filter === 'closed' ? 'No closed chats in the last 30 days.' : 'No chats right now. They appear here as soon as a visitor says hello.'}</li>}
              {list.map((x) => (
                <li key={x.id}>
                  <button type="button" onClick={() => setSel(x.id)} className={`block w-full border-b border-slate-100 px-3.5 py-3 text-left hover:bg-slate-50 ${sel === x.id ? 'bg-[#eef4f4]' : ''}`}>
                    <span className="float-right text-[11.5px] text-slate-500">{ago(x.last_message_at, now)}</span>
                    <span className={`text-[13.5px] ${isNew(x) ? 'font-bold' : 'font-semibold'} text-slate-900`}>{label(x)}{branchName(x.branch_id) ? `, ${branchName(x.branch_id)}` : ''}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-slate-500">{where(x)}</span>
                    {x.status === 'open' && !x.first_reply_at && <span className="mt-0.5 block text-[11.5px] font-semibold text-amber-700">Waiting {mins(x.created_at, now)} min</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className={`hv-chat-pane flex h-[740px] flex-col overflow-hidden rounded-[3px] border border-slate-200 bg-white ${!sel ? 'max-lg:hidden' : ''}`}>
            {!cur ? (
              <div className="m-auto max-w-sm p-8 text-center text-sm text-slate-500">
                <p className="font-semibold text-slate-800">Choose a chat</p>
                <p className="mt-1">Chats from visitors on your agency page and listings appear on the left. Switch yourself to online so the Chat now button shows.</p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3.5">
                  <button type="button" onClick={() => setSel(null)} className="text-sm font-semibold text-[#124E50] lg:hidden">Back</button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold text-slate-900">{label(cur)}{branchName(cur.branch_id) ? `, ${branchName(cur.branch_id)}` : ''}</p>
                    <p className="truncate text-[12.5px] text-slate-500">Started {hm(cur.created_at)} on {where(cur)}{cur.status === 'closed' ? ' · Closed' : ''}</p>
                  </div>
                  {cur.status === 'open' && (
                    <div className="relative flex flex-wrap gap-2">
                      <button type="button" className={btn} onClick={() => setHandOpen((v) => !v)}>Hand to colleague</button>
                      {handOpen && (
                        <div className="absolute right-0 top-9 z-20 w-56 rounded-[3px] border border-slate-200 bg-white p-1 shadow-lg">
                          {onlineNow.filter((p) => p.user_id !== userId).length === 0 ? <p className="p-3 text-xs text-slate-500">Nobody else is online.</p> : onlineNow.filter((p) => p.user_id !== userId).map((p) => (
                            <button key={p.user_id} type="button" onClick={() => handTo(p.user_id)} className="block w-full rounded-[3px] px-3 py-2 text-left text-sm hover:bg-slate-50">{p.label}{branchName(p.branch_id) ? <span className="block text-xs text-slate-500">{branchName(p.branch_id)}</span> : null}</button>
                          ))}
                        </div>
                      )}
                      <button type="button" className={btn} onClick={() => setVwOpen((v) => !v)}>Add to viewings</button>
                      <button type="button" className={btnP} onClick={closeChat} disabled={busy}>Close chat</button>
                    </div>
                  )}
                </div>
                {vwOpen && (
                  <form onSubmit={addViewing} className="flex flex-wrap items-end gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                    <label className="text-xs font-medium text-slate-600">Viewing date and time<input type="datetime-local" required value={vwWhen} min={localInput(new Date())} onChange={(e) => setVwWhen(e.target.value)} className={`${inputCls} mt-1`} /></label>
                    <button className={btnP}>Add to viewings</button>
                    <p className="text-xs text-slate-500">For {label(cur)} at {where(cur)}.</p>
                  </form>
                )}
                {vwMsg && !vwOpen && <p className="border-b border-slate-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">{vwMsg}</p>}
                {cur.status === 'open' && cur.assigned_to && cur.assigned_to !== userId && (
                  <p className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-amber-50 px-4 py-2 text-[13px] text-amber-900">With {first(cur.assigned_label)}.
                    <button type="button" onClick={() => join(cur.id)} className="font-semibold underline">Join</button>
                    <button type="button" onClick={() => takeOver(cur.id)} className="font-semibold underline">Take over</button>
                  </p>
                )}
                <div ref={bodyRef} className="flex flex-1 flex-col gap-2.5 overflow-y-auto bg-slate-50 p-[18px]">
                  <p className="self-center rounded-full bg-slate-200/70 px-3 py-0.5 text-[11.5px] text-slate-600">Chat started {hm(cur.created_at)}{cur.first_reply_at ? `. Answered after ${secsText((new Date(cur.first_reply_at).getTime() - new Date(cur.created_at).getTime()) / 1000)}` : ''}</p>
                  {msgs.map((m, i) => {
                    if (m.sender === 'system') return <p key={m.id} className="self-center rounded-full bg-slate-200/70 px-3 py-0.5 text-[11.5px] text-slate-600">{m.body}</p>;
                    const prev = msgs[i - 1];
                    const showLabel = m.sender === 'agent' && (!prev || prev.sender !== 'agent' || prev.sender_label !== m.sender_label);
                    const file = m.file_url && m.file_url.startsWith(`${IMAGES_URL}/`) ? m : null;
                    return (
                      <div key={m.id} className={`flex flex-col gap-1 ${m.sender === 'agent' ? 'items-end' : 'items-start'}`}>
                        {showLabel && <p className="px-0.5 text-[11.5px] text-slate-500">{first(m.sender_label)}</p>}
                        {m.body && <p className={`max-w-[68%] whitespace-pre-wrap break-words rounded-[10px] px-3 py-2 text-[13.5px] leading-snug ${m.sender === 'agent' ? 'rounded-br-[2px] bg-[#124E50] text-white' : 'rounded-bl-[2px] border border-slate-200 bg-white text-slate-900'}`}>{m.body}</p>}
                        {file && <a href={file.file_url!} target="_blank" rel="noopener noreferrer" className="flex max-w-[68%] items-center gap-2.5 rounded-[10px] border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 hover:border-[#124E50]"><FileText className="h-5 w-5 shrink-0 text-[#124E50]" /><span className="min-w-0"><span className="block truncate font-semibold">{file.file_name || 'Document'}</span><span className="text-xs text-slate-500">{niceSize(file.file_size)}</span></span></a>}
                      </div>
                    );
                  })}
                  {cur.status === 'closed' && <p className="self-center text-xs text-slate-500">This chat is closed.{cur.enquiry_id ? ' It was saved to Enquiries.' : cur.visitor_contact ? '' : ' The visitor left no details, so it was not saved as an enquiry.'}</p>}
                </div>
                {cur.status === 'open' && (
                  <>
                    <div className="flex flex-wrap gap-2 border-t border-slate-200 bg-white px-[18px] pt-2.5">
                      {quick.map((q) => <button key={q.label} type="button" onClick={() => setText(q.body)} className="rounded-[3px] border border-slate-300 px-2.5 py-1 text-[12.5px] text-slate-700 hover:border-[#124E50]">{q.label}</button>)}
                      {cur.property_id && props[cur.property_id]?.floorplan?.startsWith(`${IMAGES_URL}/`) && <button type="button" onClick={() => sendNow('Here is the floorplan.', { url: props[cur.property_id!].floorplan!, name: 'Floorplan', size: 0 })} className="rounded-[3px] border border-slate-300 px-2.5 py-1 text-[12.5px] text-slate-700 hover:border-[#124E50]">Send floorplan</button>}
                    </div>
                    <form onSubmit={(e) => { e.preventDefault(); sendNow(text); }} className="bg-white px-[18px] pb-4 pt-2.5">
                      <div className="flex gap-2">
                        <input ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
                        <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} aria-label="Attach a PDF or photo" title="Attach a PDF or photo (10 MB at most)" className="rounded-[3px] border border-slate-300 px-3 text-slate-600 hover:bg-slate-50"><Paperclip className="h-4 w-4" /></button>
                        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Type your reply" aria-label="Your reply" className="min-w-0 flex-1 rounded-[3px] border border-slate-300 px-3 py-2.5 text-[13.5px]" />
                        <button disabled={busy || !text.trim()} className="rounded-[3px] bg-[#124E50] px-5 py-2.5 text-[13.5px] font-semibold text-white disabled:opacity-50">Send</button>
                      </div>
                    </form>
                  </>
                )}
              </>
            )}
          </div>

          <aside className="hidden h-[740px] overflow-y-auto rounded-[3px] border border-slate-200 bg-white p-[18px] text-[13px] xl:block">
            {cur ? (
              <>
                <h3 className="text-[13.5px] font-bold text-slate-900">About this chat</h3>
                <dl className="mt-1.5">
                  {([['Page', where(cur)], ['Branch', branchName(cur.branch_id) || 'Not set'], ['Contact', cur.visitor_contact ? `${cur.visitor_name ? `${cur.visitor_name}, ` : ''}${cur.visitor_contact}` : 'Not given yet']] as const).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 border-b border-slate-100 py-1.5"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-900">{v}</dd></div>
                  ))}
                </dl>
                {cur.property_id && props[cur.property_id] && (
                  <Link href={`/properties/${cur.property_id}`} target="_blank" className="mt-2 flex gap-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {props[cur.property_id].img ? <img src={props[cur.property_id].img!} alt="" className="h-[52px] w-16 shrink-0 rounded-[3px] object-cover" /> : <span className="flex h-[52px] w-16 shrink-0 items-center justify-center rounded-[3px] bg-slate-200 text-[11px] font-bold text-slate-500">Photo</span>}
                    <span className="min-w-0"><b className="block truncate text-[13px] text-slate-900">{props[cur.property_id].address}</b><span className="text-xs text-slate-500">{props[cur.property_id].sub}</span></span>
                  </Link>
                )}
                <p className="mt-2 text-[11.5px] leading-snug text-slate-500">Saved to Enquiries when the chat closes, if the visitor leaves a name or number. Chats are deleted after 30 days.</p>
              </>
            ) : <p className="text-slate-500">Choose a chat to see which page the visitor was on.</p>}
            <h3 className="mb-1 mt-5 text-[13.5px] font-bold text-slate-900">Your chat settings</h3>
            {([['enabled', 'Show Chat now on our pages'], ['hours_only', 'Only during opening hours'], ['paused', 'Pause for lunch']] as const).map(([k, l]) => (
              <div key={k} className="flex items-center justify-between border-b border-slate-100 py-2"><span>{l}</span><Toggle on={settings[k]} label={l} disabled={!isManager} onChange={(v) => saveSettings({ ...settings, [k]: v })} /></div>
            ))}
            <p className="mt-2 text-[11.5px] leading-snug text-slate-500">{isManager ? 'Chat now only shows when at least one person is online. Switch it off and your pages look exactly as they do today.' : 'A manager changes these settings.'}</p>
          </aside>
        </div>
      )}

      {tab === 'all' && isManager && (
        <div>
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {([[String(openChats.length), 'Chats open now', false], [String(waitingAll.length), 'Waiting for an answer', waitingAll.length > 0], [String(onlineNow.length), 'Staff online', false], [String(noBody.length), 'Branches with nobody online', false]] as const).map(([n, l, w]) => (
              <div key={l} className="rounded-[3px] border border-slate-200 bg-white px-[18px] py-4"><b className={`block text-[26px] tracking-tight ${w ? 'text-amber-700' : 'text-slate-900'}`}>{n}</b><span className="text-[12.5px] text-slate-500">{l}</span></div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
              <h3 className="px-4 pb-1 pt-3.5 text-sm font-bold text-slate-900">Branches</h3>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-[12.5px] text-slate-500"><th className="px-4 py-2 font-semibold">Branch</th><th className="px-4 py-2 font-semibold">Online</th><th className="px-4 py-2 font-semibold">Open chats</th><th className="px-4 py-2 font-semibold">Waiting</th><th /></tr></thead>
                <tbody>
                  {branches.length === 0 && <tr><td colSpan={5} className="border-t border-slate-100 px-4 py-3 text-slate-500">No branches are set up yet. Chats go to whoever is online.</td></tr>}
                  {branches.map((b) => {
                    const names = staffNames(b.id); const oc = openChats.filter((x) => x.branch_id === b.id); const w = oc.filter((x) => !x.first_reply_at);
                    return (
                      <tr key={b.id} className="border-t border-slate-100">
                        <td className="px-4 py-2.5 font-bold">{b.name}</td>
                        <td className="px-4 py-2.5"><span className={`mr-2 inline-block h-2 w-2 rounded-full ${names ? 'bg-green-600' : 'bg-slate-300'}`} />{names || 'Nobody online'}</td>
                        <td className="px-4 py-2.5">{oc.length}</td>
                        <td className={`px-4 py-2.5 ${w.length ? 'font-semibold text-amber-700' : ''}`}>{w.length ? `${w.length} for ${mins(w[w.length - 1].created_at, now)} min` : 0}</td>
                        <td className="px-4 py-2.5">{names ? <button type="button" onClick={() => { setBranchFilter(b.id); setScope('branch'); setFilter('open'); setSel(null); setTab('inbox'); }} className="font-semibold text-[#124E50]">Open</button> : <span className="text-slate-500">{fallbackFor(b)}</span>}</td>
                      </tr>
                    );
                  })}
                  {onlineNow.some((p) => !p.branch_id) && (
                    <tr className="border-t border-slate-100"><td className="px-4 py-2.5 font-bold">No branch set</td><td className="px-4 py-2.5"><span className="mr-2 inline-block h-2 w-2 rounded-full bg-green-600" />{staffNames(null)}</td><td className="px-4 py-2.5">{openChats.filter((x) => !x.branch_id).length}</td><td className="px-4 py-2.5">{waitingAll.filter((x) => !x.branch_id).length}</td><td /></tr>
                  )}
                </tbody>
              </table>
              <h3 className="mt-2 border-t border-slate-200 px-4 pb-1 pt-3.5 text-sm font-bold text-slate-900">Chats happening now</h3>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-[12.5px] text-slate-500"><th className="px-4 py-2 font-semibold">Visitor</th><th className="px-4 py-2 font-semibold">Property</th><th className="px-4 py-2 font-semibold">With</th><th className="px-4 py-2 font-semibold">For</th><th /></tr></thead>
                <tbody>
                  {openChats.length === 0 && <tr><td colSpan={5} className="border-t border-slate-100 px-4 py-3 text-slate-500">No chats right now.</td></tr>}
                  {openChats.map((x) => (
                    <tr key={x.id} className="border-t border-slate-100">
                      <td className="px-4 py-2.5">{label(x)}{branchName(x.branch_id) ? `, ${branchName(x.branch_id)}` : ''}</td>
                      <td className="px-4 py-2.5">{where(x)}</td>
                      <td className={`px-4 py-2.5 ${x.first_reply_at || x.assigned_to ? '' : 'font-semibold text-amber-700'}`}>{x.assigned_to ? first(x.assigned_label) : 'Not answered'}</td>
                      <td className={`px-4 py-2.5 ${x.first_reply_at ? '' : 'font-semibold text-amber-700'}`}>{mins(x.created_at, now)} min</td>
                      <td className="px-4 py-2.5">{x.assigned_to ? <button type="button" onClick={() => join(x.id)} className="font-semibold text-[#124E50]">Join</button> : <button type="button" onClick={() => takeOver(x.id)} className="font-semibold text-[#124E50]">Take over</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {reportCards(r7, 'Last 7 days')}
          </div>
        </div>
      )}

      {tab === 'reports' && isManager && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="overflow-hidden rounded-[3px] border border-slate-200 bg-white">
            <div className="flex items-center justify-between px-4 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">By branch</h3>
              <div className="flex gap-1 text-[13px]">{([7, 30] as const).map((d) => <button key={d} type="button" onClick={() => setDays(d)} className={`rounded-[3px] px-3 py-1 font-semibold ${days === d ? 'bg-[#124E50] text-white' : 'border border-slate-300 text-slate-700'}`}>{d} days</button>)}</div>
            </div>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[12.5px] text-slate-500"><th className="px-4 py-2 font-semibold">Branch</th><th className="px-4 py-2 font-semibold">Chats</th><th className="px-4 py-2 font-semibold">Missed</th><th className="px-4 py-2 font-semibold">Typical time to answer</th><th className="px-4 py-2 font-semibold">Viewings</th></tr></thead>
              <tbody>
                {branches.map((b) => { const r = report(sessions, days, b.id); return <tr key={b.id} className="border-t border-slate-100"><td className="px-4 py-2.5 font-bold">{b.name}</td><td className="px-4 py-2.5">{r.total}</td><td className="px-4 py-2.5">{r.missed}</td><td className="px-4 py-2.5">{secsText(r.median)}</td><td className="px-4 py-2.5">{r.viewings}</td></tr>; })}
                <tr className="border-t border-slate-200 bg-slate-50"><td className="px-4 py-2.5 font-bold">Whole agency</td><td className="px-4 py-2.5">{rN.total}</td><td className="px-4 py-2.5">{rN.missed}</td><td className="px-4 py-2.5">{secsText(rN.median)}</td><td className="px-4 py-2.5">{rN.viewings}</td></tr>
              </tbody>
            </table>
            <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">Chats are kept for 30 days, so this page cannot look further back.</p>
          </div>
          {reportCards(rN, `Last ${days} days`)}
        </div>
      )}

      {tab === 'saved' && (
        <div className="max-w-3xl rounded-[3px] border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
            <h3 className="text-sm font-bold text-slate-900">Saved replies</h3>
            <Link href="/dashboard/templates" className={btn}>Add or change replies</Link>
          </div>
          <p className="px-4 pt-3 text-sm text-slate-500">These appear as buttons under every chat. Pressing one fills the reply box so you can change it. Nothing is sent until you press Send.</p>
          {templates.length === 0 ? <p className="p-4 text-sm text-slate-500">You have not saved any replies yet. The standard ones (Still available, Book a viewing and so on) are always there.</p> : (
            <ul className="divide-y divide-slate-100">{templates.map((t) => <li key={t.id} className="px-4 py-3"><b className="text-sm text-slate-900">{t.title}</b><p className="mt-0.5 whitespace-pre-line text-sm text-slate-600">{t.body}</p></li>)}</ul>
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid max-w-4xl gap-4 md:grid-cols-2">
          <div className="rounded-[3px] border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">Your name in chats</h3>
            <p className="mt-1 text-sm text-slate-500">Visitors see your first name and job title, for example “Sarah, Lettings and Sales”. Your job title comes from your team profile.</p>
            <div className="mt-3 flex gap-2"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="First name" aria-label="Your name in chats" className={inputCls} /><button type="button" onClick={saveName} className={btnP}>Save</button></div>
            {savedName && <p className="mt-2 text-xs text-emerald-700">Saved.</p>}
          </div>
          <div className="rounded-[3px] border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">Chat on your pages</h3>
            {([['enabled', 'Show Chat now on our pages'], ['hours_only', 'Only during opening hours'], ['paused', 'Pause for lunch']] as const).map(([k, l]) => (
              <div key={k} className="flex items-center justify-between border-b border-slate-100 py-2.5 text-sm"><span>{l}</span><Toggle on={settings[k]} label={l} disabled={!isManager} onChange={(v) => saveSettings({ ...settings, [k]: v })} /></div>
            ))}
            <p className="mt-3 text-xs leading-snug text-slate-500">{isManager ? 'Chat now only shows when at least one person is online and Homeverb is told they are. Switch it off and your pages look exactly as they do today. Opening hours are the ones on your agency profile.' : 'A manager changes these settings.'}</p>
          </div>
        </div>
      )}
    </div>
  );
}
