import Link from 'next/link';
import { MiniHouses, PATHS, PATH_STYLE, styleFor } from '@/components/guides/art';
import { longDate } from '@/lib/guides/types';

type G = { slug: string; title: string; category: string; cover_url: string | null; checked_on: string };
const PICKS: (string | RegExp)[] = ['stamp-duty-explained', /deposit/i, /survey/i, /renters.? rights/i];

export function HomeGuides({ list }: { list: G[] }) {
  const picks: G[] = [];
  for (const k of PICKS) {
    const hit = list.find((a) => (typeof k === 'string' ? a.slug === k : k.test(a.title)) && !picks.includes(a));
    if (hit) picks.push(hit);
  }
  if (!picks.length) return null;
  return (
    <section className="mt-10 bg-[#eaf6f4] py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#124E50]">Property guides</h2>
            <p className="mt-2 max-w-xl text-base leading-relaxed text-slate-700">Plain-English answers on buying, selling and renting, each checked against official sources and dated.</p>
          </div>
          <Link href="/guides" className="self-start rounded-[3px] border border-[#124E50] bg-white px-4 py-2.5 text-sm font-bold text-[#124E50] hover:bg-teal-50">See all guides</Link>
        </div>
        <ul className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {PATHS.map((p, i) => {
            const st = PATH_STYLE[i];
            return (
              <li key={p.title}>
                <Link href={p.href.startsWith('#') ? `/guides${p.href}` : p.href} className="flex h-full items-center gap-3.5 rounded-[3px] p-4 transition hover:brightness-95" style={{ background: st.bg }}>
                  <MiniHouses main={st.m} accent={st.m} width={60} />
                  <span>
                    <span className="block text-base font-extrabold leading-tight tracking-tight" style={{ color: st.t }}>{p.title}</span>
                    <span className="mt-1 block text-sm leading-snug text-slate-700">{p.text}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <ul className="mt-3.5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {picks.map((a) => {
            const st = styleFor(a.category);
            return (
              <li key={a.slug}>
                <Link href={`/guides/${a.slug}`} className="block h-full overflow-hidden rounded-[3px] border border-teal-900/15 bg-white transition hover:border-teal-500">
                  {a.cover_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.cover_url} alt="" loading="lazy" className="h-28 w-full object-cover" />
                  )}
                  <div className="p-4">
                    <span className="rounded-[3px] px-2 py-1 text-xs font-bold" style={{ background: st.chip, color: st.chipText }}>{a.category}</span>
                    <p className="mt-3 text-base font-bold leading-snug text-slate-900">{a.title}</p>
                    <p className="mt-2.5 text-xs text-slate-500">Checked {longDate(a.checked_on)}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-sm text-slate-600">General information, not financial, legal or tax advice.</p>
      </div>
    </section>
  );
}
