export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

async function sha(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}

export async function POST(req: Request) {
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ success: false, error: 'Bad request' }, { status: 400 }); }
  if (b.website) return NextResponse.json({ success: true });
  const name = String(b.name || '').trim(), firm = String(b.firmName || '').trim(), fca = String(b.fcaNumber || '').replace(/\s+/g, '');
  const email = String(b.email || '').trim(), phone = String(b.phone || '').trim(), postcodes = String(b.targetPostcodes || '').trim();
  const tier = String(b.tier || '');
  if (name.length < 2 || firm.length < 2) return NextResponse.json({ success: false, error: 'Please enter your name and your firm name.' }, { status: 400 });
  if (!/^\d{6,7}$/.test(fca)) return NextResponse.json({ success: false, error: 'The FCA firm reference number is 6 or 7 digits.' }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ success: false, error: 'Please enter a valid work email address.' }, { status: 400 });
  if (!['solo', 'growth', 'exclusive'].includes(tier)) return NextResponse.json({ success: false, error: 'Please choose a plan.' }, { status: 400 });
  if (postcodes.length < 2) return NextResponse.json({ success: false, error: 'Please tell us the postcode districts you cover, for example BL8, M25.' }, { status: 400 });
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown';
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { db: { schema: 'homeverb' }, auth: { persistSession: false } });
  const { data, error } = await sb.rpc('broker_application_create', { p_name: name, p_firm: firm, p_fca: fca, p_email: email, p_phone: phone || null, p_postcodes: postcodes, p_tier: tier, p_ip: await sha(`hv-app|${ip}`) });
  if (error) return NextResponse.json({ success: false, error: /Too many/.test(error.message) ? 'You have sent several applications today. Please try again tomorrow.' : 'Sorry, that did not send. Please try again.' }, { status: 400 });
  return NextResponse.json({ success: true, applicationId: data });
}
