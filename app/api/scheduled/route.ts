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
  return NextResponse.json({ changed: n });
}
export const POST = run;
export const GET = run;
