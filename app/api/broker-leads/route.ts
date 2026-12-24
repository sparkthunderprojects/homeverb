export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

type Lead = {
  name: string; email: string; phone?: string; propertyId?: string; propertyTitle?: string; postcode?: string;
  propertyPrice: number; depositAmount: number; depositPercent?: number; ltv: number; termYears: number; fixedYears: number;
  estimatedRate: number; scenario?: { id?: string; title?: string } | null; consentText: string; consent: boolean; website?: string;
};

async function sha(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const fin = (v: unknown, min: number, max: number) => { const n = Number(v); return Number.isFinite(n) && n >= min && n <= max ? n : null; };

export async function POST(req: Request) {
  let b: Lead;
  try { b = await req.json(); } catch { return NextResponse.json({ success: false, error: 'Bad request' }, { status: 400 }); }
  if (b.website) return NextResponse.json({ success: true, leadId: 'ok' }); // honeypot

  const name = String(b.name || '').trim();
  const email = String(b.email || '').trim();
  const phone = String(b.phone || '').trim();
  if (name.length < 2) return NextResponse.json({ success: false, error: 'Please enter your full name.' }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ success: false, error: 'Please enter a valid email address.' }, { status: 400 });
  if (phone && !/^[0-9+()\s-]{7,20}$/.test(phone)) return NextResponse.json({ success: false, error: 'That phone number does not look right.' }, { status: 400 });
  if (b.consent !== true || !b.consentText) return NextResponse.json({ success: false, error: 'Please tick the box so we can pass your details on.' }, { status: 400 });

  const price = fin(b.propertyPrice, 10000, 100000000);
  const deposit = fin(b.depositAmount, 0, 100000000);
  const ltv = fin(b.ltv, 0, 100);
  const term = fin(b.termYears, 1, 50);
  const fixed = fin(b.fixedYears, 1, 10);
  const rate = fin(b.estimatedRate, 0, 25);
  if (price == null || deposit == null || ltv == null || term == null || fixed == null || rate == null) return NextResponse.json({ success: false, error: 'Some of the figures were not valid. Please check them and try again.' }, { status: 400 });

  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown';
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { db: { schema: 'homeverb' }, auth: { persistSession: false } });
  const uuid = /^[0-9a-f-]{36}$/i.test(String(b.propertyId || '')) ? b.propertyId : null;
  const { data, error } = await sb.rpc('broker_enquiry_create', {
    p_name: name, p_email: email, p_phone: phone || null, p_property: uuid, p_title: b.propertyTitle || null, p_postcode: b.postcode || null,
    p_price: Math.round(price), p_deposit: Math.round(deposit), p_deposit_pct: b.depositPercent != null ? Number(Number(b.depositPercent).toFixed(2)) : null,
    p_ltv: Number(ltv.toFixed(2)), p_term: Math.round(term), p_fixed: Math.round(fixed), p_rate: Number(rate.toFixed(2)),
    p_scenario_id: b.scenario?.id || null, p_scenario_title: b.scenario?.title || null,
    p_consent_text: String(b.consentText).slice(0, 600), p_ip: await sha(`hv-enq|${ip}`),
  });
  if (error) {
    const m = /Too many/.test(error.message) ? 'You have sent several requests today. Please try again tomorrow.' : 'Sorry, that did not send. Please try again.';
    return NextResponse.json({ success: false, error: m }, { status: 400 });
  }
  // Delivery: the enquiry is stored for review in /admin/brokers. It is only passed to a broker after a person at Homeverb
  // has checked it, and only to an FCA-authorised partner, as described in the consent text the buyer agreed to.
  return NextResponse.json({ success: true, leadId: data });
}
