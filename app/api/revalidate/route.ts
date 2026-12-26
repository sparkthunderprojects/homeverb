export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { imagesBucket } from '@/lib/r2';
import { forgetVersion } from '@/lib/supabase/public';

/** Called after an agent, broker or admin changes public data. Bumps the data version so public pages re-read the database once. */
export async function POST() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const [{ data: au }, { data: bu }, { data: pa }, { data: cu }] = await Promise.all([
    supabase.from('agent_users').select('id').eq('id', user.id).maybeSingle(),
    supabase.from('broker_users').select('id').eq('id', user.id).maybeSingle(),
    supabase.from('platform_admins').select('id').eq('id', user.id).maybeSingle(),
    supabase.from('conveyancer_users').select('user_id').eq('user_id', user.id).limit(1).maybeSingle(),
  ]);
  if (!au && !bu && !pa && !cu) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  const bucket = imagesBucket();
  if (!bucket) return NextResponse.json({ ok: true, note: 'no store' });
  const prev = await bucket.get('_cache/version').then((o) => (o ? o.text() : '')).catch(() => '');
  await bucket.put('_cache/version', String(Date.now()));
  forgetVersion();
  // tidy up the previous version's stored copies (bounded)
  if (prev) {
    try {
      const l = await bucket.list({ prefix: `_cache/${prev.trim()}/`, limit: 500 });
      if (l.objects.length) await bucket.delete(l.objects.map((o) => o.key));
    } catch {}
  }
  return NextResponse.json({ ok: true });
}
