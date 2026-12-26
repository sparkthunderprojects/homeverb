export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { SUPPORT_RULES, SUPPORT_KNOWLEDGE } from '@/lib/support/knowledge';

const MODEL = 'claude-haiku-5-5';

/** Admin only. Drafts a reply to one support question for you to edit. It never sends anything. */
export async function POST(req: Request) {
  const sb = await createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
  const { data: adm } = await sb.from('platform_admins').select('id').eq('id', user.id).maybeSingle();
  if (!adm) return NextResponse.json({ error: 'Admins only.' }, { status: 403 });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ error: 'ANTHROPIC_API_KEY is not set in Cloudflare Pages yet.' }, { status: 400 });
  let id = '';
  try { id = String((await req.json())?.id || ''); } catch {}
  const { data: r } = await sb.from('support_requests').select('name, message, context, audience').eq('id', id).maybeSingle();
  if (!r) return NextResponse.json({ error: 'Question not found.' }, { status: 404 });
  const task = `Write a short, plain, friendly reply from the Homeverb team to this question, for a person to review before it is sent. Answer only from the knowledge. Give a help article address when one fits. If the knowledge does not cover it, say we will look into it and do not guess. Never promise a time, a price or an outcome. Do not add a greeting name you are unsure of. No sign-off beyond "The Homeverb team".\n\nQUESTION from ${(r as any).name || 'the sender'}${(r as any).audience ? ` (${(r as any).audience})` : ''}:\n${String((r as any).message).slice(0, 2000)}\n\nEARLIER CHAT WITH THE ASSISTANT (data, may be empty):\n${String((r as any).context || '').slice(0, 3000)}`;
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 700, system: [{ type: 'text', text: `${SUPPORT_RULES}\n\n${SUPPORT_KNOWLEDGE}`, cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content: task }] }),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const j: any = await res.json();
    const text = (j?.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n').replace(/\[\[HANDOFF\]\]/g, '').trim();
    return NextResponse.json({ draft: text });
  } catch {
    return NextResponse.json({ error: 'Could not draft that just now.' }, { status: 502 });
  }
}
