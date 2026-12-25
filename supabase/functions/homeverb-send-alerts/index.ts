// Emails people when a home matching their saved search is listed or reduced.
// Runs from pg_cron. Does nothing until the RESEND_API_KEY secret is set, so it is safe to leave scheduled.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SITE = 'https://homeverb.co.uk';
const FROM = Deno.env.get('ALERT_FROM') || 'Homeverb Alerts <alerts@homeverb.co.uk>';
const RUN_TOKEN = 'hv-alerts-7f3c91d2b84e';
const MAX_AGE_MS = 14 * 86400_000;
const MAX_EMAILS_PER_RUN = 100;
const MAX_HOMES_PER_EMAIL = 8;

const norm = (v: unknown) => String(v ?? '').toLowerCase();
const compact = (v: unknown) => String(v ?? '').replace(/\s+/g, '').toUpperCase();
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const gbp = (n: number | null, rent: boolean) => (n == null ? 'Price on application' : `£${n.toLocaleString('en-GB')}${rent ? ' pcm' : ''}`);

// Same rules as lib/alert-match.ts in the app. Keep the two in step.
function matches(p: any, query: string): boolean {
  const q = new URLSearchParams(query);
  const lt = q.get('listing_type'); if (lt && p.listing_type !== lt) return false;
  const types = (q.get('property_type') || '').split(',').filter(Boolean); if (types.length && !types.includes(p.property_type)) return false;
  const min = Number(q.get('min_price')) || 0, max = Number(q.get('max_price')) || 0;
  if (min && (p.price ?? 0) < min) return false; if (max && (p.price ?? 0) > max) return false;
  const beds = q.get('bedrooms'); if (beds && (p.bedrooms ?? 0) < Number(beds)) return false;
  const mb = q.get('max_bedrooms'); if (mb && (p.bedrooms ?? 0) > Number(mb)) return false;
  const tenure = q.get('tenure'); if (tenure && p.tenure !== tenure) return false;
  if (q.get('chain_free') === '1' && !p.chain_free) return false;
  if (q.get('new_home') === '1' && !p.new_home) return false;
  const street = (q.get('street') || '').trim().toLowerCase();
  if (street && ![p.address_line_1, p.address_line_2].some((x) => norm(x).includes(street))) return false;
  const oc = compact(q.get('outcode'));
  if (oc && compact(p.postcode).slice(0, -3) !== oc) return false;
  const loc = (q.get('location') || '').trim();
  if (loc) {
    const code = compact(loc);
    const isPc = /^[A-Z]{1,2}\d[A-Z\d]?\d?[A-Z]{0,2}$/.test(code);
    const ok = isPc ? compact(p.postcode).startsWith(code) : [p.town, p.county, p.address_line_1, p.address_line_2].some((x) => norm(x).includes(loc.toLowerCase()));
    if (!ok) return false;
  }
  const words = (q.get('keywords') || '').split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
  if (words.length) {
    const text = `${norm(p.title)} ${norm(p.description)} ${norm(Array.isArray(p.features) ? p.features.join(' ') : '')}`;
    if (!words.some((w) => text.includes(w))) return false;
  }
  return true;
}

function email(label: string, homes: { p: any; why: 'new' | 'reduced' }[], token: string) {
  const shown = homes.slice(0, MAX_HOMES_PER_EMAIL);
  const rows = shown.map(({ p, why }) => {
    const img = (p.property_images || []).slice().sort((a: any, b: any) => a.position - b.position)[0]?.url;
    const rent = p.listing_type === 'rent';
    const addr = [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ');
    return `<tr><td style="padding:14px 0;border-bottom:1px solid #e2e8f0"><a href="${SITE}/properties/${p.id}" style="color:#0f172a;text-decoration:none;display:block">
      ${img ? `<img src="${esc(img)}" alt="" width="520" style="width:100%;max-width:520px;height:auto;border-radius:6px;display:block;margin-bottom:8px">` : ''}
      <span style="font-size:18px;font-weight:700">${esc(gbp(p.price, rent))}</span>${why === 'reduced' ? ' <span style="color:#a8321f;font-size:13px;font-weight:600">Price reduced</span>' : ''}<br>
      <span style="font-size:14px;color:#334155">${esc([p.bedrooms ? `${p.bedrooms} bed` : '', String(p.property_type || '').replace('-', ' ')].filter(Boolean).join(' ') )}</span><br>
      <span style="font-size:14px;color:#64748b">${esc(addr)}</span></a></td></tr>`;
  }).join('');
  const more = homes.length - shown.length;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0f172a">
    <p style="font-size:15px">${homes.length === 1 ? 'A new home matches' : `${homes.length} homes match`} your saved search: <strong>${esc(label)}</strong></p>
    <table width="100%" cellpadding="0" cellspacing="0">${rows}</table>
    ${more > 0 ? `<p style="font-size:14px"><a href="${SITE}/account" style="color:#124E50">${more} more in your account</a></p>` : ''}
    <p style="font-size:12px;color:#64748b;margin-top:24px">You get this because you saved a search on Homeverb. <a href="${SITE}/alerts/unsubscribe/${token}" style="color:#64748b">Stop this alert</a>.</p></div>`;
  const text = `${homes.length === 1 ? 'A new home matches' : `${homes.length} homes match`} your saved search: ${label}\n\n` +
    shown.map(({ p }) => `${gbp(p.price, p.listing_type === 'rent')} - ${[p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ')}\n${SITE}/properties/${p.id}`).join('\n\n') +
    `\n\nStop this alert: ${SITE}/alerts/unsubscribe/${token}\n`;
  return { html, text, subject: homes.length === 1 ? `New home for your search: ${label}` : `${homes.length} new homes for your search: ${label}` };
}

Deno.serve(async (req) => {
  if (req.headers.get('x-alert-token') !== RUN_TOKEN) return new Response('forbidden', { status: 403 });
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) return Response.json({ skipped: 'RESEND_API_KEY is not set' });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { db: { schema: 'homeverb' }, auth: { persistSession: false } });
  const now = Date.now();
  const floor = new Date(now - MAX_AGE_MS).toISOString();

  const { data: props, error: pe } = await sb.from('properties')
    .select('id, listing_type, price, bedrooms, property_type, tenure, chain_free, new_home, title, description, features, town, county, postcode, address_line_1, address_line_2, created_at, reduced_at, property_images(url, position)')
    .eq('status', 'available').eq('market', 'residential').or(`created_at.gte.${floor},reduced_at.gte.${floor}`).limit(400);
  if (pe) return Response.json({ error: pe.message }, { status: 500 });
  if (!props?.length) return Response.json({ sent: 0, note: 'nothing new' });

  const { data: searches, error: se } = await sb.from('saved_searches').select('id, email, label, params, frequency, last_sent_at, token').eq('active', true).limit(3000);
  if (se) return Response.json({ error: se.message }, { status: 500 });

  let sent = 0, failed = 0;
  for (const s of searches || []) {
    if (sent >= MAX_EMAILS_PER_RUN) break;
    const last = new Date(s.last_sent_at).getTime();
    const gap = s.frequency === 'weekly' ? 6.9 * 86400_000 : s.frequency === 'daily' ? 23 * 3600_000 : 20 * 60_000;
    if (now - last < gap) continue;
    const since = Math.max(last, now - MAX_AGE_MS);
    const homes: { p: any; why: 'new' | 'reduced' }[] = [];
    for (const p of props) {
      const made = new Date(p.created_at).getTime(), cut = p.reduced_at ? new Date(p.reduced_at).getTime() : 0;
      const why = made > since ? 'new' : cut > since ? 'reduced' : null;
      if (why && matches(p, s.params || '')) homes.push({ p, why });
    }
    if (!homes.length) continue;
    const m = email(s.label || 'your search', homes, s.token);
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: s.email, subject: m.subject, html: m.html, text: m.text, headers: { 'List-Unsubscribe': `<${SITE}/alerts/unsubscribe/${s.token}>` } }),
    });
    if (r.ok) { sent++; await sb.from('saved_searches').update({ last_sent_at: new Date().toISOString() }).eq('id', s.id); } else failed++;
  }
  return Response.json({ sent, failed });
});
