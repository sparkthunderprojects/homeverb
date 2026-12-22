export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { QrPoster } from '@/components/dashboard/qr-poster';

export default async function PosterPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: a } = await supabase.from('agents').select('name, slug, phone, street, city, postcode').eq('id', au.agent_id).maybeSingle();
  if (!a?.slug) redirect('/dashboard/marketing');
  return (
    <main className="mx-auto max-w-[760px] px-4 py-8">
      <QrPoster name={a.name} url={`https://homeverb.co.uk/estate-agents/${a.slug}`} line={[a.street, a.city, a.postcode].filter(Boolean).join(', ') + (a.phone ? `  |  ${a.phone}` : '')} />
    </main>
  );
}
