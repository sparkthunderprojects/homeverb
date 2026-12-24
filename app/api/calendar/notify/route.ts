export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** An agent emails a visitor about a confirmed, moved or cancelled viewing. Sent only when the agent presses the button.
 *  The email itself is built and sent by the homeverb-viewing-email function in Supabase, which already holds the Resend key. */
export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return Response.json({ error: 'bad_request' }, { status: 400 }); }
  const { viewingId, action } = body || {};
  if (typeof viewingId !== 'string' || !['confirmed', 'moved', 'cancelled'].includes(action)) return Response.json({ error: 'bad_request' }, { status: 400 });

  const sb = await createSupabaseServerClient();
  const { data: { session } } = await sb.auth.getSession();
  const { data: { user } } = await sb.auth.getUser();
  if (!user || !session) return Response.json({ error: 'signed_out' }, { status: 401 });

  const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/homeverb-viewing-email`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, 'content-type': 'application/json' },
    body: JSON.stringify({ viewingId, action }),
  });
  const j = await r.json().catch(() => ({}));
  return Response.json(r.ok ? { ok: true } : { error: j.error || 'send_failed' }, { status: r.ok ? 200 : r.status === 501 ? 501 : r.status === 404 || r.status === 422 ? r.status : 502 });
}
