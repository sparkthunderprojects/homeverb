export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createPublicClient } from '@/lib/supabase/public';

/** Properties for a list of ids (saved, recently viewed, compare). Served from stored copies, not the database. */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get('ids') || '').split(',').map((s) => s.trim()).filter((s) => /^[0-9a-f-]{36}$/i.test(s)).slice(0, 12).sort();
  if (!ids.length) return NextResponse.json([]);
  const { data } = await createPublicClient()
    .from('properties')
    .select('id,title,town,postcode,price,display_price,listing_type,bedrooms,bathrooms,property_type,address_line_1,property_images(url,position)')
    .in('id', ids);
  return NextResponse.json(data || [], { headers: { 'Cache-Control': 'public, max-age=300' } });
}
