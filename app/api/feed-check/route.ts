export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createPublicClient } from '@/lib/supabase/public';
import { checkFeed, CHECK_MAX_BYTES } from '@/lib/feeds/check';

/**
 * Checks a feed file without importing it. No key is needed and nothing is saved or published.
 *   POST https://homeverb.co.uk/api/feed-check   (raw .blm, a .zip, or a multipart "file")
 * Up to 20 checks an hour per address, files up to 25 MB.
 */
const json = (o: unknown, status = 200) => NextResponse.json(o, { status });

async function sha(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

async function handle(req: Request) {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > CHECK_MAX_BYTES + 100_000) return json({ ok: false, error: 'That file is too large to check here (limit 25 MB). Check a smaller sample, or send photos as web addresses.' }, 413);

  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown';
  const { data: n } = await createPublicClient().rpc('feed_check_hit', { p_ip: await sha(`hv-feedcheck|${ip}`) });
  if (Number(n) > 20) return json({ ok: false, error: 'Too many checks from this address in the last hour. Try again later.' }, 429);

  let bytes: Uint8Array;
  const ctype = req.headers.get('content-type') || '';
  if (ctype.includes('multipart/form-data')) {
    const form = await req.formData();
    const f = form.get('file') || Array.from(form.values()).find((v) => typeof v !== 'string');
    if (!f || typeof f === 'string') return json({ ok: false, error: 'No file was attached. Send it in a field called "file".' }, 400);
    bytes = new Uint8Array(await (f as File).arrayBuffer());
  } else {
    bytes = new Uint8Array(await req.arrayBuffer());
  }
  if (!bytes.length) return json({ ok: false, error: 'The upload was empty.' }, 400);
  if (bytes.length > CHECK_MAX_BYTES) return json({ ok: false, error: 'That file is too large to check here (limit 25 MB).' }, 413);

  const report = await checkFeed(bytes);
  return json({ ...report, saved: false });
}

export async function POST(req: Request) {
  try { return await handle(req); } catch (e: any) { return json({ ok: false, error: e?.message || 'Something went wrong.' }, 500); }
}
export const PUT = POST;
export async function GET() { return json({ ok: false, error: 'Send your file with POST.' }, 405); }
