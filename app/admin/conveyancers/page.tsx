export const runtime = 'edge';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { ConveyancersAdmin, type AdminConveyancer } from '@/components/admin/conveyancers-admin';

export const metadata = { title: 'Conveyancers', robots: { index: false } };

export default async function AdminConveyancersPage() {
  const { supabase, user } = await requireAdmin();
  const { data } = await supabase.from('conveyancers').select('id, created_at, name, slug, regulator, regulator_number, town, postcode, phone, website, email_public, status, verified, applicant_name, applicant_email, applicant_note').order('created_at', { ascending: false }).limit(1000);
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Conveyancers</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">Firms that applied to be listed. Check the regulator number on the SRA or CLC register, tick the box, then approve. The change shows on the site after the site data is refreshed from the overview.</p>
        <ConveyancersAdmin initial={(data as AdminConveyancer[]) || []} />
      </main>
    </div>
  );
}
