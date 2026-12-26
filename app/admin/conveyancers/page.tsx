export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { ConveyancersAdmin, type AdminConveyancer, type AdminClaim } from '@/components/admin/conveyancers-admin';

export const metadata = { title: 'Conveyancers', robots: { index: false } };

export default async function AdminConveyancersPage() {
  const { supabase, user } = await requireAdmin();
  const cols = 'id, created_at, name, slug, regulator, regulator_number, town, postcode, phone, website, email_public, status, verified, applicant_name, applicant_email, applicant_note';
  const [open, listed, approvedCount, claims] = await Promise.all([
    supabase.from('conveyancers').select(cols).neq('status', 'approved').order('created_at', { ascending: false }).limit(300),
    supabase.from('conveyancers').select(cols).eq('status', 'approved').eq('source', 'application').order('created_at', { ascending: false }).limit(200),
    supabase.from('conveyancers').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
    supabase.from('conveyancer_claims').select('id, created_at, claimant_name, claimant_email, role, note, status, conveyancers(name, slug, town, website)').eq('status', 'pending').order('created_at', { ascending: true }).limit(200),
  ]);
  const data = [...((open.data as AdminConveyancer[]) || []), ...((listed.data as AdminConveyancer[]) || [])];
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Conveyancers</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">Firms that applied to be listed, and claims from people who say they work at a listed firm. The 3,000+ firms imported from the SRA register are already listed and are not shown below one by one. Check the regulator number on the SRA or CLC register, tick the box, then approve. The change shows on the site after the site data is refreshed from the overview.</p>
        <ConveyancersAdmin initial={data} claims={(claims.data as unknown as AdminClaim[]) || []} approvedTotal={approvedCount.count || 0} />
      </main>
    </div>
  );
}
