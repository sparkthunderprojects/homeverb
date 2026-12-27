export const runtime = 'edge';
import { createClient } from '@supabase/supabase-js';

/**
 * Is live chat switched on for this agency right now? Many visitors share one answer: it is kept at the edge for 30 seconds,
 * so a busy agency page makes one database call every 30 seconds, not one per visitor.
 */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('agency') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(JSON.stringify({ on: false }), { status: 400, headers: { 'content-type': 'application/json' } });
  const cache: Cache | null = (globalThis as any).caches?.default ?? null;
  const key = new Request(`https://chat-status.internal/${id}`);
  try { const hit = await cache?.match(key); if (hit) return hit; } catch {}
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { db: { schema: 'homeverb' }, auth: { persistSession: false } });
  const { data } = await sb.rpc('chat_public_status', { p_agency: id });
  const body = JSON.stringify({ on: !!(data as any)?.on, hours_only: (data as any)?.hours_only !== false, hours: (data as any)?.hours ?? null });
  const res = new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=30' } });
  try { await cache?.put(key, res.clone()); } catch {}
  return res;
}
