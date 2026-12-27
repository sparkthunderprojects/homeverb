export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { imagesBucket } from '@/lib/r2';
import { forgetVersion } from '@/lib/supabase/public';

/**
 * Called by a timer every 15 minutes. The database publishes or withdraws only the homes whose agent
 * set a go-live or withdraw time that has now passed. If anything changed, the public data version is bumped
 * so the change shows. Anyone calling this can only trigger what is already due.
 */
async function run() {
  const sb = await createSupabaseServerClient();
  const { data, error } = await sb.rpc('process_scheduled');
  if (error) return NextResponse.json({ error: 'failed' }, { status: 500 });
  const n = Number(data) || 0;
  if (n > 0) {
    const bucket = imagesBucket();
    if (bucket) { await bucket.put('_cache/version', String(Date.now())); forgetVersion(); }
  }
  // once a day (04:00 to 04:14 UTC): remove chat attachments older than 30 days, the same time the chats themselves are deleted
  const t = new Date();
  if (t.getUTCHours() === 4 && t.getUTCMinutes() < 15) {
    const bucket = imagesBucket();
    if (bucket) {
      const cutoff = Date.now() - 30 * 86400_000;
      const { objects } = await bucket.list({ prefix: 'chat/', limit: 1000 }).catch(() => ({ objects: [] as { key: string }[] }));
      const old = objects.map((o) => o.key).filter((k) => { const m = /^chat\/[^/]+\/(\d{13})-/.exec(k); return !!m && Number(m[1]) < cutoff; });
      if (old.length) await bucket.delete(old).catch(() => {});
    }
  }
  return NextResponse.json({ changed: n });
}
export const POST = run;
export const GET = run;
