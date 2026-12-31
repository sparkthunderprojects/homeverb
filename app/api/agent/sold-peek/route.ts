export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { pcFromSlug } from '@/lib/sold-store';
import { loadAddress, loadStreetSales } from '@/lib/sold-address';
import { soldAddress, titleCase } from '@/lib/sold-utils';

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : Math.round((s[n / 2 - 1] + s[n / 2]) / 2)) : null; };

/** Quick look at one home's sold history for the slide-out. Signed-in agents only. */
export async function GET(req: Request) {
  const sb = await createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'auth' }, { status: 401 });
  const u = new URL(req.url);
  const pc = pcFromSlug((u.searchParams.get('pc') || '').replace(/\s+/g, ''));
  const addr = (u.searchParams.get('addr') || '').slice(0, 120);
  if (!pc || !addr) return NextResponse.json({ error: 'bad' }, { status: 400 });
  const r = await loadAddress(pc, addr);
  if (!r) return NextResponse.json({ error: 'none' }, { status: 404 });
  const a = r.mine[0];
  const street = a.street ? await loadStreetSales(r.out, a.street) : [];
  const cut = new Date(); cut.setUTCFullYear(cut.getUTCFullYear() - 5);
  const recent = street.filter((s) => s.date >= cut.toISOString().slice(0, 10));
  const same = recent.filter((s) => s.type === a.type && s.tenure === a.tenure);
  return NextResponse.json({
    address: `${soldAddress({ ...a, locality: '' })}, ${pc}`, type: a.type, tenure: a.tenure, out: r.out, street: a.street ? titleCase(a.street) : '',
    sales: r.mine.map((s) => ({ price: s.price, date: s.date, isNew: s.isNew })),
    streetMedian: median(recent.map((s) => s.price)), streetCount: recent.length, sameMedian: median(same.map((s) => s.price)), sameCount: same.length,
  }, { headers: { 'Cache-Control': 'private, max-age=300' } });
}
