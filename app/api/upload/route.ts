export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { imagesBucket } from '@/lib/r2';
import { IMAGES_URL } from '@/lib/images';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const MAX = 8_000_000;

/** The folder an agent or broker may write to: their own agency/firm id. Platform admins may write anywhere. */
async function allowedOwner(supabase: any, userId: string): Promise<{ owner: string | null; admin: boolean; schools: string[] }> {
  const [{ data: au }, { data: bu }, { data: pa }, { data: sc }] = await Promise.all([
    supabase.from('agent_users').select('agent_id').eq('id', userId).maybeSingle(),
    supabase.from('broker_users').select('broker_id').eq('id', userId).maybeSingle(),
    supabase.from('platform_admins').select('id').eq('id', userId).maybeSingle(),
    supabase.from('school_claims').select('school_id').eq('user_id', userId).eq('status', 'approved'),
  ]);
  // a school with an approved claim may write to its own folder, school-<id>
  return { owner: au?.agent_id || bu?.broker_id || null, admin: !!pa, schools: (sc || []).map((r: any) => `school-${r.school_id}`) };
}

export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  const bucket = imagesBucket();
  if (!bucket) return NextResponse.json({ error: 'Image storage is not connected yet.' }, { status: 503 });

  const form = await req.formData();
  const file = form.get('file');
  const folder = String(form.get('folder') || '');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No file.' }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: 'Use a JPG, PNG, WebP or GIF image.' }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: 'That image is over 8 MB.' }, { status: 400 });
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+){0,3}$/i.test(folder)) return NextResponse.json({ error: 'Bad folder.' }, { status: 400 });

  const { owner, admin, schools } = await allowedOwner(supabase, user.id);
  const top = folder.split('/')[0];
  if (!admin && top !== owner && !schools.includes(top)) return NextResponse.json({ error: 'You cannot upload there.' }, { status: 403 });

  const key = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await bucket.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type, cacheControl: 'public, max-age=31536000, immutable' } });
  return NextResponse.json({ url: `${IMAGES_URL}/${key}` });
}

export async function DELETE(req: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  const bucket = imagesBucket();
  if (!bucket) return NextResponse.json({ error: 'Image storage is not connected yet.' }, { status: 503 });
  const { url } = (await req.json().catch(() => ({}))) as { url?: string };
  if (!url || !url.startsWith(`${IMAGES_URL}/`)) return NextResponse.json({ ok: true }); // not ours (e.g. demo photo): nothing to delete
  const key = url.slice(IMAGES_URL.length + 1);
  const { owner, admin, schools } = await allowedOwner(supabase, user.id);
  const top = key.split('/')[0];
  if (!admin && top !== owner && !schools.includes(top)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  await bucket.delete(key);
  return NextResponse.json({ ok: true });
}
