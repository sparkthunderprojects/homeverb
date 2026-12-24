export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { getReedJob } from '@/lib/reed';

// One job's description, as plain text. The Reed key never leaves the server.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id);
  const job = await getReedJob(id);
  if (!job) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json(job, { headers: { 'Cache-Control': 'public, s-maxage=3600, max-age=600' } });
}
