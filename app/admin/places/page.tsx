export const runtime = 'edge';
import Link from 'next/link';
import { requireAdmin } from '@/lib/admin-guard';
import { AdminNav } from '@/components/layout/admin-nav';
import { PlaceAdd, PlaceQuickAction } from '@/components/places/place-actions';

export const metadata = { title: 'Places', robots: { index: false } };
type Row = { slug: string; name: string; county: string; local_authority: string; status: string; priority: number; word_count: number; review_note: string | null; drafted_at: string | null; approved_at: string | null };
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '');

export default async function PlacesAdmin() {
  const { supabase, user } = await requireAdmin();
  const { data } = await supabase.from('place_profiles').select('slug, name, county, local_authority, status, priority, word_count, review_note, drafted_at, approved_at').order('priority').order('name').limit(2000);
  const rows = ((data as Row[]) || []);
  const by = (s: string) => rows.filter((r) => r.status === s);
  const draft = by('draft'), queued = by('queued'), live = by('approved'), rejected = by('rejected');
  const table = (list: Row[], extra?: (r: Row) => React.ReactNode, date?: (r: Row) => string) => (
    <table className="w-full text-left text-sm"><tbody>
      {list.map((r) => (
        <tr key={r.slug} className="border-t border-slate-100">
          <td className="py-1.5 pr-3"><Link href={`/admin/places/${r.slug}`} className="font-medium text-teal-800 hover:underline">{r.name}</Link></td>
          <td className="pr-3 text-xs text-slate-500">{r.local_authority}, {r.county}</td>
          <td className="pr-3 text-xs text-slate-500">{r.word_count ? `${r.word_count.toLocaleString('en-GB')} words` : ''}</td>
          <td className="pr-3 text-xs text-slate-500">{date ? date(r) : ''}</td>
          <td className="text-right">{extra?.(r)}</td>
        </tr>
      ))}
    </tbody></table>
  );
  const box = (title: string, note: string, body: React.ReactNode, n: number) => (
    <section className="mb-6 border border-slate-200 bg-white p-4"><h2 className="text-base font-semibold text-slate-900">{title} <span className="font-normal text-slate-500">({n})</span></h2><p className="mb-2 text-xs text-slate-500">{note}</p>{n === 0 ? <p className="text-sm text-slate-500">None.</p> : body}</section>
  );
  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Places</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">One town, city or village is written each day and lands here as a draft. It has already passed the automatic checks (length, sources, population figure, banned phrases). Read it, fix anything in the text, then approve it. Nothing is public until you approve it.</p>
        {box('Ready for you to read', 'Newest first. Open one, then approve, edit or send it back with a note.', table([...draft].sort((a, b) => (b.drafted_at || '').localeCompare(a.drafted_at || '')), undefined, (r) => `Written ${when(r.drafted_at)}`), draft.length)}
        {box('Queue', 'Written in this order, one a day. "Write next" moves a place to the front. Sent-back places go to the front on their own.', table(queued, (r) => <span className="flex items-center justify-end gap-2">{r.review_note && <span className="text-xs text-amber-700">Sent back</span>}{r.priority > 0 && <PlaceQuickAction slug={r.slug} action="do_next" label="Write next" />}</span>), queued.length)}
        {box('Live', 'Approved and public at /place/…', table(live, undefined, (r) => `Approved ${when(r.approved_at)}`), live.length)}
        {rejected.length > 0 && box('Rejected', 'Not written again unless you put it back.', table(rejected, (r) => <PlaceQuickAction slug={r.slug} action="requeue" label="Put back" />), rejected.length)}
        <section className="border border-slate-200 bg-white p-4"><h2 className="mb-2 text-base font-semibold text-slate-900">Add a place</h2><PlaceAdd /></section>
      </main>
    </div>
  );
}
