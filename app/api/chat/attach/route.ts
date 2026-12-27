export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { imagesBucket } from '@/lib/r2';
import { IMAGES_URL } from '@/lib/images';

const MAX = 10_000_000;
const EXT: Record<string, string> = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** First bytes must match the type the file claims, so a renamed program cannot be sent as a PDF. */
function looksRight(type: string, b: Uint8Array) {
  const at = (s: string, o = 0) => Array.from(s).every((c, i) => b[o + i] === c.charCodeAt(0));
  if (type === 'application/pdf') return at('%PDF-');
  if (type === 'image/png') return b[0] === 0x89 && at('PNG', 1);
  if (type === 'image/jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === 'image/webp') return at('RIFF') && at('WEBP', 8);
  return false;
}

/** An agent attaches a PDF or photo to a live chat. Only signed-in agency staff, 10 MB at most. Deleted with the chat after 30 days. */
export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au?.agent_id) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  const bucket = imagesBucket();
  if (!bucket) return NextResponse.json({ error: 'File storage is not connected yet.' }, { status: 503 });

  const file = (await req.formData()).get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No file.' }, { status: 400 });
  const ext = EXT[file.type];
  if (!ext) return NextResponse.json({ error: 'Send a PDF, JPG, PNG or WebP file.' }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: 'That file is over 10 MB.' }, { status: 400 });
  const buf = await file.arrayBuffer();
  if (!looksRight(file.type, new Uint8Array(buf.slice(0, 16)))) return NextResponse.json({ error: 'That file does not look like a real ' + ext.toUpperCase() + '.' }, { status: 400 });

  const key = `chat/${au.agent_id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await bucket.put(key, buf, { httpMetadata: { contentType: file.type, cacheControl: 'private, max-age=3600' } });
  const name = file.name.replace(/[^\w .()-]+/g, '').trim().slice(0, 120) || `Document.${ext}`;
  return NextResponse.json({ url: `${IMAGES_URL}/${key}`, name, size: file.size });
}
