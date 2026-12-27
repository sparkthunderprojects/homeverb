export const runtime = 'edge';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { PrintButton } from '@/components/report/print-button';
import { AgencyLogo } from '@/components/agents/agency-logo';
import { SITE_URL } from '@/lib/site';

export const metadata = { title: 'Open house sign', robots: { index: false } };

export default async function OpenHouseSignPage({ params }: { params: { id: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: ev } = await supabase.from('open_house_events').select('id, code, starts_at, ends_at, property_id').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle();
  if (!ev) notFound();
  const [{ data: p }, { data: ag }] = await Promise.all([
    supabase.from('properties').select('address_line_1, town, postcode').eq('id', ev.property_id).maybeSingle(),
    supabase.from('agents').select('name, logo_url').eq('id', au.agent_id).maybeSingle(),
  ]);
  const url = `${SITE_URL}/in/${ev.code}`;
  const svg = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
  const s = new Date(ev.starts_at), e = new Date(ev.ends_at);
  const day = s.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
  const t = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
  const addr = [p?.address_line_1, p?.town].filter(Boolean).join(', ');
  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <div className="print:hidden"><AgentNav userEmail={user.email || ''} /></div>
      <main className="mx-auto max-w-[760px] px-4 py-8 print:max-w-none print:p-0">
        <div className="mb-5 flex items-center gap-4 print:hidden"><PrintButton /><a href="/dashboard/open-house" className="ag-action text-sm underline underline-offset-4">Back to open houses</a></div>
        <div className="mx-auto flex aspect-[1/1.414] w-full max-w-[640px] flex-col items-center overflow-hidden border border-slate-300 bg-white text-center text-slate-900 print:max-w-none print:border-0">
          <div className="flex w-full items-center justify-between gap-3 bg-[#124E50] px-6 py-4 text-sm font-bold text-white print:bg-[#124E50]" style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}><span>Open house</span><span>{day}, {t(s)} to {t(e)}</span></div>
          <div className="flex w-full flex-1 flex-col items-center px-10 pb-8 pt-10">
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">Welcome to<br />{addr}</h1>
            <p className="mt-3 text-lg text-slate-600">Scan to sign in. It takes 20 seconds.</p>
            <div className="mt-7 w-3/5 rounded-lg border-2 border-slate-900 p-4" aria-label={`QR code linking to ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />
            <p className="mt-4 text-base text-slate-600">Or visit {url.replace(/^https?:\/\//, '')}</p>
            <div className="mt-auto flex items-center gap-3 text-base font-semibold"><AgencyLogo name={ag?.name} logo={ag?.logo_url} size={48} />{ag?.name}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
