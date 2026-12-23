export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { searchReed } from '@/lib/reed';

// Pages through Reed results for the jobs panel. The Reed key never leaves the server.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const location = (u.searchParams.get('location') || '').slice(0, 80);
  const skip = Math.min(Math.max(parseInt(u.searchParams.get('skip') || '0') || 0, 0), 2000);
  if (!location) return NextResponse.json({ jobs: [], total: 0 }, { status: 400 });
  const res = await searchReed({ location, distance: 10, take: 100, skip });
  return NextResponse.json(res || { jobs: [], total: 0 }, { headers: { 'Cache-Control': 'public, s-maxage=3600, max-age=600' } });
}
