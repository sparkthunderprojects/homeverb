export function VendorNotes({ notes }: { notes: { note: string; at: string }[] }) {
  if (!notes.length) return null;
  return (
    <section className="mt-6 border-t border-slate-300 pt-4">
      <h2 className="text-lg font-semibold text-slate-900">Notes from your agent</h2>
      <ul className="mt-2">{notes.map((n) => (
        <li key={n.at + n.note.slice(0, 8)} className="border-t border-slate-200 py-2 text-sm"><span className="block text-xs text-slate-500">{new Date(n.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span><span className="whitespace-pre-line text-slate-800">{n.note}</span></li>))}</ul>
    </section>
  );
}
