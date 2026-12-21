export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { imagesBucket } from '@/lib/r2';

// One-off: copies the site's own images from the app bundle into R2. Platform admin only.
const FILES: [string, string][] = [
  ['/logo.png', 'site/logo.png'], ['/logo-light.png', 'site/logo-light.png'], ['/home-hero.webp', 'site/home-hero.webp'],
  ['/estate-agent-logos.webp', 'site/estate-agent-logos.webp'], ['/view-building-with-cartoon-style-architecture.webp', 'site/view-building-with-cartoon-style-architecture.webp'],
  ['/icon.png', 'site/icon.png'], ['/apple-icon.png', 'site/apple-icon.png'],
];
const CT: Record<string, string> = { png: 'image/png', webp: 'image/webp' };

export async function GET(req: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in as an admin first.' }, { status: 401 });
  const { data: pa } = await supabase.from('platform_admins').select('id').eq('id', user.id).maybeSingle();
  if (!pa) return NextResponse.json({ error: 'Admins only.' }, { status: 403 });
  const bucket = imagesBucket();
  if (!bucket) return NextResponse.json({ error: 'R2 binding IMAGES is missing.' }, { status: 503 });
  const origin = new URL(req.url).origin;
  const done: string[] = [], failed: string[] = [];
  for (const [src, key] of FILES) {
    const r = await fetch(`${origin}${src}`);
    if (!r.ok || (r.headers.get('content-type') || '').startsWith('text/')) { failed.push(src); continue; }
    await bucket.put(key, await r.arrayBuffer(), { httpMetadata: { contentType: CT[key.split('.').pop()!] || 'application/octet-stream', cacheControl: 'public, max-age=31536000' } });
    done.push(key);
  }
  return NextResponse.json({ copied: done, failed });
}
