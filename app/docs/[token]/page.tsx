export const runtime = 'edge';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Documents', robots: { index: false, follow: false } };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FN = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/homeverb-docs`;

export default async function DocsPage({ params }: { params: { token: string } }) {
  if (!UUID.test(params.token)) notFound();
  const sb = await createSupabaseServerClient();
  const { data } = await sb.rpc('doc_pack_by_token', { p_token: params.token });
  const pack = data as { address: string; agency: string; docs: { id: string; name: string; size: number | null }[] } | null;
  if (!pack) notFound();
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <p className="text-sm text-slate-500">Documents shared by {pack.agency}</p>
      <h1 className="mt-1 text-2xl font-semibold text-slate-900">{pack.address}</h1>
      {pack.docs.length === 0 ? <p className="mt-6 text-sm text-slate-600">No documents are shared yet.</p> : (
        <ul className="mt-6 divide-y divide-slate-200 border border-slate-200 bg-white" style={{ borderRadius: 3 }}>
          {pack.docs.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 p-4 text-sm"><span>{d.name}{d.size ? <span className="ml-2 text-xs text-slate-500">{(d.size / 1048576).toFixed(1)} MB</span> : null}</span><a href={`${FN}?t=${params.token}&d=${d.id}`} className="font-semibold text-teal-700 hover:underline" rel="noopener noreferrer">Open</a></li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-xs text-slate-500">This is a private link. Please do not share it.</p>
    </main>
  );
}
