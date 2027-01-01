const ITEMS = [
  { title: 'Enquiries go straight to you', text: 'Your phone number is shown. We do not hold enquiries back, auto-assign them or sell them on.' },
  { title: 'No league tables', text: 'We do not publish rankings of agents, achieved-versus-asking prices or price histories of your listings.' },
  { title: 'You control your page', text: 'Your listings, your photos, your wording. We show what you tell us, and say when it is stated by you.' },
];

/** The promises shown on every 360 page. */
export function ProPrinciples({ items = ITEMS, title = 'How we treat professionals' }: { items?: { title: string; text: string }[]; title?: string }) {
  return (
    <section className="bg-[#0d3a3c] text-white" aria-labelledby="principles">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 id="principles" className="text-3xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-300">Written down, so you can hold us to it.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {items.map((i) => (
            <div key={i.title} className="rounded-2xl border border-white/15 bg-white/[0.06] p-6">
              <h3 className="text-lg font-semibold">{i.title}</h3>
              <p className="mt-2 leading-relaxed text-slate-300">{i.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
