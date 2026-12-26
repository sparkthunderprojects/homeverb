export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { createPublicClient } from '@/lib/supabase/public';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = { title: 'Area guides: towns, cities and villages | Homeverb', description: 'Guides to towns, cities and villages: history, getting around, schools and local services, with house prices and council tax for the area.', alternates: { canonical: `${SITE_URL}/place` } };

export default async function PlaceIndex() {
  const { data } = await createPublicClient().from('place_profiles').select('slug, name, county, summary').eq('status', 'approved').order('county').order('name').limit(2000);
  const rows = (data as { slug: string; name: string; county: string; summary: string | null }[]) || [];
  const counties = Array.from(new Set(rows.map((r) => r.county)));
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-[900px] px-4 py-8 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">Area guides</h1>
        <p className="mb-6 mt-1 text-slate-600">Guides to places across England. Each one covers the history, how to get around, schools and local services, with the latest house prices and council tax for the area.</p>
        {rows.length === 0 ? <p className="text-slate-600">The first guides are on their way.</p> : counties.map((c) => (
          <section key={c} className="mb-6"><h2 className="mb-2 text-lg font-bold text-slate-900">{c}</h2>
            <ul className="grid gap-2 sm:grid-cols-2">{rows.filter((r) => r.county === c).map((r) => <li key={r.slug} className="rounded-[3px] border border-slate-200 bg-white p-3"><Link href={`/place/${r.slug}`} className="font-semibold text-teal-800 hover:underline">{r.name}</Link>{r.summary && <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{r.summary}</p>}</li>)}</ul>
          </section>
        ))}
      </main>
      <PublicFooter />
    </div>
  );
}
