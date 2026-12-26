export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/layout/admin-nav';
import { BrokerStatusButtons } from '@/components/broker/admin-actions';
import { BrokerListingButtons } from '@/components/broker/admin-listing';
import { fcaRegisterUrl } from '@/lib/broker-constants';

export default async function AdminBrokersPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: admin } = await supabase.from('platform_admins').select('id').eq('id', user.id).maybeSingle();
  if (!admin) redirect('/admin/login');
  const { data } = await supabase.from('brokers').select('id,name,slug,frn,firm_type,principal_firm,status,listing_status,listing_requested_at,fca_checked_at,fca_recheck_due,email,phone,city,created_at').order('created_at', { ascending: false });
  const rows: any[] = data || [];
  const { data: enq } = await supabase.from('broker_enquiries').select('id,name,email,phone,property_title,postcode,property_price,deposit_amount,ltv,term_years,fixed_years,estimated_rate,scenario_title,status,created_at').order('created_at', { ascending: false }).limit(50);
  const { data: apps } = await supabase.from('broker_applications').select('id,name,firm_name,fca_number,email,phone,target_postcodes,tier,status,created_at').order('created_at', { ascending: false }).limit(50);
  const enquiries: any[] = enq || [];
  const applications: any[] = apps || [];
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-slate-900">Mortgage brokers</h1>
        <p className="mt-1 text-sm text-slate-600">Before approving, open the FCA Register link and check the firm name, that its status is authorised, and that it has mortgage permissions.</p>
        <div className="mt-5 overflow-x-auto rounded-[3px] border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Firm</th><th className="px-4 py-3">FRN</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Listing</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-slate-500">No broker firms have registered yet.</td></tr>}
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3"><p className="font-medium text-slate-900">{b.name}</p><p className="text-xs text-slate-500">{b.firm_type === 'appointed_representative' ? `AR of ${b.principal_firm || '?'}` : 'Directly authorised'}{b.city ? ` · ${b.city}` : ''}</p></td>
                  <td className="px-4 py-3"><a href={fcaRegisterUrl(b.frn)} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline">{b.frn}</a></td>
                  <td className="px-4 py-3 text-slate-600">{b.email || '—'}<br />{b.phone || ''}</td>
                  <td className="px-4 py-3 capitalize">{b.status}{b.fca_checked_at && <p className="text-xs normal-case text-slate-500">FCA check {new Date(b.fca_checked_at).toLocaleDateString('en-GB')}{b.fca_recheck_due ? `, due again ${new Date(b.fca_recheck_due).toLocaleDateString('en-GB')}` : ''}</p>}</td>
                  <td className="px-4 py-3"><BrokerStatusButtons id={b.id} status={b.status} frn={b.frn} /></td>
                  <td className="px-4 py-3"><p className="mb-1 text-xs capitalize text-slate-600">{b.listing_status === 'none' ? 'Not listed' : b.listing_status === 'comped' ? 'Listed (free)' : b.listing_status}{b.listing_requested_at && b.listing_status !== 'active' && b.listing_status !== 'comped' ? ', asked to be listed' : ''}</p><BrokerListingButtons id={b.id} status={b.status} listing={b.listing_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="mt-10 text-xl font-bold text-slate-900">Partner plan applications</h2>
        <div className="mt-3 overflow-x-auto rounded-[3px] border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Firm</th><th className="px-4 py-3">FRN</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Patch</th><th className="px-4 py-3">Applied</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {applications.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-slate-500">No applications yet.</td></tr>}
              {applications.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3"><p className="font-medium text-slate-900">{a.firm_name}</p><p className="text-xs text-slate-500">{a.name}</p></td>
                  <td className="px-4 py-3"><a href={fcaRegisterUrl(a.fca_number)} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline">{a.fca_number}</a></td>
                  <td className="px-4 py-3 text-slate-600">{a.email}<br />{a.phone || ''}</td>
                  <td className="px-4 py-3 capitalize">{a.tier}</td>
                  <td className="px-4 py-3 text-slate-600">{a.target_postcodes}</td>
                  <td className="px-4 py-3 text-slate-600">{new Date(a.created_at).toLocaleDateString('en-GB')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="mt-10 text-xl font-bold text-slate-900">Buyer broker enquiries (not yet passed on)</h2>
        <p className="mt-1 text-sm text-slate-600">From the property-page mortgage estimate. Each buyer agreed to share their details with an FCA-authorised broker. Check before passing on.</p>
        <div className="mt-3 overflow-x-auto rounded-[3px] border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Buyer</th><th className="px-4 py-3">Property</th><th className="px-4 py-3">Figures</th><th className="px-4 py-3">Situation</th><th className="px-4 py-3">Sent</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {enquiries.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-slate-500">No enquiries yet.</td></tr>}
              {enquiries.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3"><p className="font-medium text-slate-900">{e.name}</p><p className="text-xs text-slate-500">{e.email}{e.phone ? ` · ${e.phone}` : ''}</p></td>
                  <td className="px-4 py-3 text-slate-600">{e.property_title || '—'}<br />{e.postcode || ''}</td>
                  <td className="px-4 py-3 text-slate-600">£{Number(e.property_price).toLocaleString('en-GB')} · deposit £{Number(e.deposit_amount).toLocaleString('en-GB')} · {Number(e.ltv)}% LTV<br />{e.term_years} yrs · {e.fixed_years}-yr fixed at {Number(e.estimated_rate)}%</td>
                  <td className="px-4 py-3 text-slate-600">{e.scenario_title || 'Standard employed'}</td>
                  <td className="px-4 py-3 text-slate-600">{new Date(e.created_at).toLocaleString('en-GB')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
