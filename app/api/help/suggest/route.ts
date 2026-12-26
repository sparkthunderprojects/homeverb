export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { articleBySlug, helpForPath } from '@/lib/help/articles';

/** Articles worth showing for a dashboard page. No database and no AI. */
export async function GET(req: Request) {
  const path = (new URL(req.url).searchParams.get('path') || '').slice(0, 200);
  const articles = helpForPath(path).map(articleBySlug).filter(Boolean).slice(0, 4).map((a) => ({ slug: a!.slug, title: a!.title }));
  return NextResponse.json({ articles }, { headers: { 'cache-control': 'public, max-age=3600' } });
}
