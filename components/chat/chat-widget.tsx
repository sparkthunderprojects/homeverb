'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, X } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { cleanHours, hasHours, openStatus } from '@/lib/agency-profile';
import { IMAGES_URL } from '@/lib/images';

export type ChatMsg = { id: number; sender: 'visitor' | 'agent' | 'system'; label: string | null; body: string; file_url: string | null; file_name: string | null; file_size: number | null; at: string };
type Stored = { id: string; token: string };

const ukTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
export const niceSize = (n: number | null) => (n == null ? '' : n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

/** The Chat now button. It only appears while chat is switched on for the agency and someone is online. */
export function ChatButton({ agencyId, agencyName, logo, propertyId, variant = 'hero' }: { agencyId: string; agencyName: string; logo?: string | null; propertyId?: string | null; variant?: 'hero' | 'card' }) {
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    let stop = false;
    const check = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch(`/api/chat/status?agency=${agencyId}`);
        const j = (await r.json()) as { on?: boolean; hours_only?: boolean; hours?: unknown };
        if (stop) return;
        const h = cleanHours(j.hours);
        const closed = j.hours_only !== false && hasHours(h) && openStatus(h)?.open === false;
        setOn(!!j.on && !closed);
      } catch { /* leave as is */ }
    };
    check();
    const t = setInterval(check, 60_000);
    try { setHasSession(!!sessionStorage.getItem(`hv-chat-${agencyId}`)); } catch {}
    return () => { stop = true; clearInterval(t); };
  }, [agencyId]);

  // someone with a chat in progress can still reopen it even if the button has gone
  if (!on && !hasSession && !open) return null;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-track="chat_open"
        className={variant === 'card'
          ? 'flex w-full items-center justify-center gap-2 border border-[#124E50] bg-white px-4 py-3 text-sm font-semibold text-[#124E50] hover:bg-slate-50'
          : 'inline-flex items-center gap-2 border border-[#124E50] bg-white px-4 py-2.5 text-sm font-semibold text-[#124E50] hover:bg-slate-50'}>
        <span className="h-2.5 w-2.5 rounded-full bg-green-600" aria-hidden />Chat now
      </button>
      {open && <ChatWindow agencyId={agencyId} agencyName={agencyName} logo={logo} propertyId={propertyId ?? null} onClose={() => setOpen(false)} />}
    </>
  );
}

function ChatWindow({ agencyId, agencyName, logo, propertyId, onClose }: { agencyId: string; agencyName: string; logo?: string | null; propertyId: string | null; onClose: () => void }) {
  const [sb] = useState(() => createSupabaseBrowserClient());
  const storeKey = `hv-chat-${agencyId}`;
  const [sess, setSess] = useState<Stored | null>(null);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ended, setEnded] = useState(false);
  const [started, setStarted] = useState<string | null>(null);
  const [replied, setReplied] = useState(false);
  const [agentOnline, setAgentOnline] = useState(true);
  const [hasDetails, setHasDetails] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [dName, setDName] = useState('');
  const [dContact, setDContact] = useState('');
  const [dDone, setDDone] = useState(false);
  const [now, setNow] = useState(Date.now());
  const after = useRef(0);
  const lastNew = useRef(Date.now());
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => { try { const s = sessionStorage.getItem(storeKey); if (s) setSess(JSON.parse(s) as Stored); } catch {} }, [storeKey]);

  const poll = useCallback(async () => {
    if (!sess) return;
    const { data } = await sb.rpc('chat_visitor_poll', { p_id: sess.id, p_token: sess.token, p_after: after.current });
    const d = data as { status: string; replied: boolean; created_at: string; has_details: boolean; online: boolean; messages: ChatMsg[] } | null;
    if (!d) { try { sessionStorage.removeItem(storeKey); } catch {} setSess(null); setMsgs([]); after.current = 0; return; }
    setStarted(d.created_at); setReplied(d.replied); setAgentOnline(d.online); setHasDetails(d.has_details);
    if (d.status === 'closed') setEnded(true);
    if (d.messages.length) {
      after.current = d.messages[d.messages.length - 1].id;
      lastNew.current = Date.now();
      setMsgs((m) => [...m, ...d.messages.filter((x) => !m.some((y) => y.id === x.id))]);
    }
  }, [sess, sb, storeKey]);

  useEffect(() => {
    if (!sess || ended) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = async () => {
      if (!document.hidden) await poll().catch(() => {});
      const quiet = Date.now() - lastNew.current > 120_000;
      t = setTimeout(loop, document.hidden ? 15_000 : quiet ? 8_000 : 3_000);
    };
    loop();
    return () => clearTimeout(t);
  }, [sess, ended, poll]);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t); }, []);
  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight }); }, [msgs.length, showDetails]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true); setErr('');
    if (!sess) {
      let vk = '';
      try { vk = localStorage.getItem('hv-vk') || ''; if (!vk) { vk = crypto.randomUUID(); localStorage.setItem('hv-vk', vk); } } catch {}
      const { data } = await sb.rpc('chat_start', { p_agency: agencyId, p_property: propertyId, p_visitor_key: vk || null, p_message: body });
      const d = data as { id?: string; token?: string; error?: string } | null;
      setBusy(false);
      if (!d?.id || !d.token) {
        setErr(d?.error === 'busy' ? 'Please wait a moment before starting another chat.' : `${agencyName} is not taking chats right now. Please use the enquiry form instead.`);
        return;
      }
      const s = { id: d.id, token: d.token };
      try { sessionStorage.setItem(storeKey, JSON.stringify(s)); } catch {}
      after.current = 0; lastNew.current = Date.now(); setText(''); setSess(s);
      return;
    }
    const { data: ok } = await sb.rpc('chat_visitor_send', { p_id: sess.id, p_token: sess.token, p_body: body });
    setBusy(false);
    if (!ok) { setErr('That message did not send. Please try again.'); return; }
    setText(''); lastNew.current = Date.now(); poll().catch(() => {});
  };

  const saveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sess) return;
    setErr('');
    const { data: ok } = await sb.rpc('chat_visitor_details', { p_id: sess.id, p_token: sess.token, p_name: dName, p_contact: dContact });
    if (!ok) { setErr('Please enter a valid email address or phone number.'); return; }
    setDDone(true); setHasDetails(true); setShowDetails(false);
  };

  const endChat = async () => {
    if (sess) await sb.rpc('chat_visitor_close', { p_id: sess.id, p_token: sess.token });
    try { sessionStorage.removeItem(storeKey); } catch {}
    setSess(null); setMsgs([]); setEnded(false); setReplied(false); setStarted(null); after.current = 0;
  };

  const waitingLong = !!sess && !ended && !replied && !hasDetails && started && (now - new Date(started).getTime() > 90_000 || !agentOnline);
  let prevLabel: string | null = null;

  return (
    <div role="dialog" aria-label={`Chat with ${agencyName}`} className="fixed bottom-4 right-4 z-[60] flex max-h-[calc(100vh-2rem)] w-[calc(100vw-2rem)] max-w-[380px] flex-col overflow-hidden rounded-lg border border-slate-300 bg-white shadow-[0_18px_44px_rgba(15,23,42,.28)]">
      <div className="flex items-center gap-3 bg-[#124E50] px-4 py-3.5 text-white">
        <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-white text-[12px] font-extrabold text-[#124E50]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} alt="" className="h-full w-full object-contain p-0.5" /> : agencyName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-bold leading-tight">{agencyName}</p>
          <p className="flex items-center gap-1.5 text-xs text-[#c9e0e0]"><span className={`h-2 w-2 rounded-full ${agentOnline ? 'bg-green-400' : 'bg-slate-400'}`} />{agentOnline ? 'Online now' : 'Nobody online right now'}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close chat" className="text-[#c9e0e0] hover:text-white"><X className="h-5 w-5" /></button>
      </div>

      <div ref={bodyRef} className="flex h-[min(420px,52vh)] flex-col gap-2.5 overflow-y-auto bg-slate-50 p-4">
        {!sess && <p className="self-center rounded-full bg-slate-200/70 px-3 py-1 text-center text-[11.5px] text-slate-600">You are chatting with {agencyName}. Ask about this home or anything else.</p>}
        {started && <p className="self-center rounded-full bg-slate-200/70 px-3 py-0.5 text-[11.5px] text-slate-600">Chat started {ukTime(started)}</p>}
        {msgs.map((m) => {
          if (m.sender === 'system') { prevLabel = null; return <p key={m.id} className="self-center rounded-full bg-slate-200/70 px-3 py-0.5 text-[11.5px] text-slate-600">{m.body}</p>; }
          const showLabel = m.sender === 'agent' && m.label && m.label !== prevLabel;
          prevLabel = m.sender === 'agent' ? m.label : null;
          const file = m.file_url && m.file_url.startsWith(`${IMAGES_URL}/`) ? m : null;
          return (
            <div key={m.id} className={`flex flex-col gap-1 ${m.sender === 'visitor' ? 'items-end' : 'items-start'}`}>
              {showLabel && <p className="px-0.5 text-[11.5px] text-slate-500">{m.label}</p>}
              {m.body && <p className={`max-w-[82%] whitespace-pre-wrap break-words rounded-[10px] px-3 py-2 text-[13.5px] leading-snug ${m.sender === 'visitor' ? 'rounded-br-[2px] bg-[#124E50] text-white' : 'rounded-bl-[2px] border border-slate-200 bg-white text-slate-900'}`}>{m.body}</p>}
              {file && (
                <a href={file.file_url!} target="_blank" rel="noopener noreferrer" className="flex max-w-[82%] items-center gap-2.5 rounded-[10px] border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 hover:border-[#124E50]">
                  <FileText className="h-5 w-5 shrink-0 text-[#124E50]" /><span className="min-w-0"><span className="block truncate font-semibold">{file.file_name || 'Document'}</span><span className="text-xs text-slate-500">Open {niceSize(file.file_size)}</span></span>
                </a>
              )}
            </div>
          );
        })}
        {waitingLong && !showDetails && (
          <div className="border border-slate-200 bg-white p-3 text-[13px] text-slate-700">
            <p>{agentOnline ? 'Nobody has picked this up yet.' : 'Nobody is online right now.'} Leave your email or phone and {agencyName} will reply.</p>
            <button type="button" onClick={() => setShowDetails(true)} className="mt-2 font-semibold text-[#124E50] underline">Leave my details</button>
          </div>
        )}
        {ended && <div className="border border-slate-200 bg-white p-3 text-[13px] text-slate-700"><p>This chat has ended.</p><button type="button" onClick={endChat} className="mt-2 font-semibold text-[#124E50] underline">Start a new chat</button></div>}
        {dDone && <p className="self-center text-[12px] text-slate-600">Thanks. {agencyName} can reply on the details you left.</p>}
      </div>

      {showDetails && sess && (
        <form onSubmit={saveDetails} className="space-y-2 border-t border-slate-200 bg-white p-3 text-sm">
          <input value={dName} onChange={(e) => setDName(e.target.value)} maxLength={120} placeholder="Your name (optional)" className="w-full border border-slate-300 px-3 py-2" />
          <input value={dContact} onChange={(e) => setDContact(e.target.value)} maxLength={200} required placeholder="Email or phone" className="w-full border border-slate-300 px-3 py-2" />
          <div className="flex gap-2"><button className="bg-[#124E50] px-4 py-2 font-semibold text-white">Save</button><button type="button" onClick={() => setShowDetails(false)} className="px-3 py-2 text-slate-600 underline">Cancel</button></div>
        </form>
      )}

      {!ended && (
        <form onSubmit={send} className="border-t border-slate-200 bg-white px-3.5 py-3">
          <div className="flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Type your message" aria-label="Your message" className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2.5 text-[13.5px] text-slate-900 placeholder:text-slate-400" />
            <button disabled={busy || !text.trim()} className="rounded-md bg-[#124E50] px-4 py-2.5 text-[13.5px] font-semibold text-white disabled:opacity-50">Send</button>
          </div>
          {err && <p role="alert" className="mt-2 text-xs text-red-700">{err}</p>}
          <p className="mt-2 text-[11px] leading-snug text-slate-500">
            {agencyName} keeps this chat for 30 days. If you leave your details it is also saved as an enquiry. <a href="/privacy" className="underline">Privacy notice</a>
            {sess && !showDetails && !hasDetails && <> · <button type="button" onClick={() => setShowDetails(true)} className="underline">Leave my details</button></>}
            {sess && <> · <button type="button" onClick={endChat} className="underline">End chat</button></>}
          </p>
        </form>
      )}
    </div>
  );
}
