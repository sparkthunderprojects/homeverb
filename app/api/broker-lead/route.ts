export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

async function sha(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n) : null; };

export async function POST(req: Request) {
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  const name = String(b.name || '').trim(), email = String(b.email || '').trim();
  if (!b.brokerId || name.length < 1 || !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: 'Please enter your name and a valid email address.' }, { status: 400 });
  if (b.consent !== true) return NextResponse.json({ error: 'Please tick the box to agree to share your details with this firm.' }, { status: 400 });
  if (b.website) return NextResponse.json({ ok: true }); // honeypot
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown';
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { db: { schema: 'homeverb' }, auth: { persistSession: false } });
  const { error } = await sb.rpc('broker_lead_create', {
    p_broker: b.brokerId, p_adviser: b.adviserId || null, p_property: b.propertyId || null, p_name: name, p_email: email, p_phone: b.phone || null,
    p_purpose: String(b.purpose || 'other'), p_price: num(b.price), p_deposit: num(b.deposit), p_message: b.message || null, p_time: b.time || null,
    p_source: String(b.source || 'profile').slice(0, 30), p_consent: true, p_ip: await sha(`hv-broker|${ip}`),
  });
  if (error) {
    const m = /Too many/.test(error.message) ? 'You have sent several requests today. Please try again tomorrow.' : /not available/.test(error.message) ? 'This firm is not taking enquiries right now.' : 'Sorry, that did not send. Please try again.';
    return NextResponse.json({ error: m }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
