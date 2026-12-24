export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { searchReed } from '@/lib/reed';

// Pages and filters Reed results for the jobs panel and map. The Reed key never leaves the server.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const g = (k: string) => u.searchParams.get(k) || '';
  const location = g('location').slice(0, 80);
  if (!location) return NextResponse.json({ jobs: [], total: 0 }, { status: 400 });
  const skip = Math.min(Math.max(parseInt(g('skip')) || 0, 0), 2000);
  const type = g('type');
  const res = await searchReed({
    location,
    keywords: g('q').slice(0, 60),
    distance: Math.min(Math.max(parseInt(g('dist')) || 10, 1), 30),
    fullTime: type === 'full',
    partTime: type === 'part',
    contract: type === 'contract',
    permanent: type === 'permanent',
    temp: type === 'temp',
    minSalary: parseInt(g('min')) || undefined,
    take: 100,
    skip,
  });
  return NextResponse.json(res || { jobs: [], total: 0 }, { headers: { 'Cache-Control': 'public, s-maxage=3600, max-age=600' } });
}
