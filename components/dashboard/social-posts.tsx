'use client';
import { useMemo, useState } from 'react';

type Props = { address: string; price: string; beds: number | null; type: string; listingType: string; agency: string; link: string; features: string[] };

/** Plain templates filled from the listing. Nothing is written by AI and nothing is posted for you. Edit, then copy. */
export function SocialPosts(p: Props) {
  const town = p.address.split(',')[1]?.trim() || '';
  const forWhat = p.listingType === 'rent' ? 'to rent' : 'for sale';
  const bedText = p.beds ? `${p.beds} bedroom ` : '';
  const base = `${bedText}${p.type ? p.type.toLowerCase() : 'home'}`;
  const tag = (s: string) => '#' + s.replace(/[^A-Za-z0-9]/g, '');
  const tags = [town && tag(town), p.listingType === 'rent' ? '#ToLet' : '#ForSale', '#Homeverb'].filter(Boolean).join(' ');
  const feat = p.features.length ? `\n${p.features.map((f) => `- ${f}`).join('\n')}` : '';
  const initial = useMemo(() => [
    { name: 'Just listed', text: `Just listed ${forWhat}: ${base} in ${town || 'your area'}.\n${p.price}${feat}\n\nFull details and photos: ${p.link}\n${p.agency}\n${tags}` },
    { name: 'Short and plain', text: `${base.charAt(0).toUpperCase() + base.slice(1)} ${forWhat}, ${p.address}. ${p.price}. More: ${p.link}` },
    { name: 'Book a viewing', text: `Interested in ${p.address}? Ask for a viewing through ${p.agency} on Homeverb: ${p.link}\n${tags}` },
  ], [p.link]); // eslint-disable-line react-hooks/exhaustive-deps
  const [posts, setPosts] = useState(initial.map((x) => x.text));
  const [copied, setCopied] = useState(-1);
  return (
    <section>
      <h2 className="mb-1 ag-display text-xl font-semibold text-slate-900">Social posts</h2>
      <p className="mb-3 text-xs text-slate-500">Ready to paste into Facebook, Instagram or LinkedIn. Edit the wording first. Add a photo from the listing when you post.</p>
      <div className="grid gap-4 md:grid-cols-3">
        {initial.map((x, i) => (
          <div key={x.name} className="flex flex-col border-t pt-3 ag-rule">
            <p className="mb-1 text-sm font-semibold text-slate-900">{x.name}</p>
            <textarea value={posts[i]} onChange={(e) => setPosts((l) => l.map((t, j) => (j === i ? e.target.value : t)))} rows={9} className="w-full flex-1 rounded-[3px] border border-slate-300 p-2 text-sm" />
            <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(posts[i]); setCopied(i); setTimeout(() => setCopied(-1), 1500); } catch {} }} className="mt-2 self-start rounded-[3px] ag-btn px-3 py-1.5 text-xs">{copied === i ? 'Copied' : 'Copy'}</button>
          </div>
        ))}
      </div>
    </section>
  );
}
