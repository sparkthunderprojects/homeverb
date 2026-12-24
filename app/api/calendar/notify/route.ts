export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });

/** An agent tells a visitor their viewing was confirmed, moved or cancelled. Sent only when the agent presses the button. */
export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return Response.json({ error: 'bad_request' }, { status: 400 }); }
  const { viewingId, action } = body || {};
  if (typeof viewingId !== 'string' || !['confirmed', 'moved', 'cancelled'].includes(action)) return Response.json({ error: 'bad_request' }, { status: 400 });

  const sb = await createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return Response.json({ error: 'signed_out' }, { status: 401 });
  // Row security means this only finds viewings that belong to the signed-in agent's agency.
  const { data: v } = await sb.from('viewings').select('id, agency_id, visitor_name, visitor_email, starts_at, enquiry_id, property_id').eq('id', viewingId).maybeSingle();
  if (!v) return Response.json({ error: 'not_found' }, { status: 404 });

  const key = process.env.RESEND_API_KEY;
  if (!key) return Response.json({ error: 'not_configured' }, { status: 501 });

  const [{ data: agency }, { data: prop }, { data: enq }] = await Promise.all([
    sb.from('agents').select('name, phone, email').eq('id', v.agency_id).maybeSingle(),
    v.property_id ? sb.from('properties').select('address_line_1, town, postcode').eq('id', v.property_id).maybeSingle() : Promise.resolve({ data: null as any }),
    !v.visitor_email && v.enquiry_id ? sb.from('enquiries').select('email').eq('id', v.enquiry_id).maybeSingle() : Promise.resolve({ data: null as any }),
  ]);
  const to = v.visitor_email || enq?.email;
  if (!to) return Response.json({ error: 'no_email' }, { status: 422 });

  const first = (v.visitor_name || '').trim().split(/\s+/)[0] || 'there';
  const address = [prop?.address_line_1, prop?.town, prop?.postcode].filter(Boolean).join(', ') || 'the property';
  const name = agency?.name || 'Your estate agent';
  const line = action === 'confirmed' ? `Your viewing of ${address} is confirmed for ${when(v.starts_at)}.`
    : action === 'moved' ? `We have moved your viewing of ${address}. The new time is ${when(v.starts_at)}.`
    : `We are sorry, but we have had to cancel your viewing of ${address}.`;
  const tail = action === 'cancelled' ? 'Please get in touch if you would like to arrange another time.' : 'If that time no longer works for you, please let us know as soon as you can.';
  const contact = [agency?.phone ? `Call ${agency.phone}` : '', agency?.email ? `email ${agency.email}` : ''].filter(Boolean).join(' or ');
  const subject = action === 'confirmed' ? `Viewing confirmed: ${address}` : action === 'moved' ? `Viewing moved: ${address}` : `Viewing cancelled: ${address}`;
  const text = `Hello ${first},\n\n${line}\n\n${tail}${contact ? ` ${contact[0].toUpperCase()}${contact.slice(1)}.` : ''}\n\n${name}`;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:520px;color:#0f172a"><p>Hello ${esc(first)},</p><p>${esc(line)}</p><p>${esc(tail)}${contact ? ' ' + esc(contact[0].toUpperCase() + contact.slice(1)) + '.' : ''}</p><p>${esc(name)}</p><p style="font-size:12px;color:#64748b;margin-top:24px">Sent through Homeverb because you booked or asked about a viewing.</p></div>`;

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: `${name.replace(/[<>",]/g, '')} via Homeverb <viewings@homeverb.co.uk>`, to, subject, html, text, ...(agency?.email ? { reply_to: agency.email } : {}) }),
  });
  if (!r.ok) return Response.json({ error: 'send_failed' }, { status: 502 });
  return Response.json({ ok: true, to_first: first });
}
