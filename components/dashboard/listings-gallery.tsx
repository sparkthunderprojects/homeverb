'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Building2 } from 'lucide-react';
import { StatusBadge } from '@/components/property/status-badge';

export type GalleryItem = {
  id: string; title: string; town: string; postcode: string; type: string; beds: number | null; status: string; price: string; branch: string;
  views: number; saves: number; enquiries: number; updated: string; featured: boolean; image: string | null; reference: string;
};

const TABS: [string, string, (i: GalleryItem) => boolean][] = [
  ['all', 'All', () => true],
  ['available', 'Available', (i) => i.status === 'available'],
  ['under_offer', 'Under offer', (i) => i.status === 'under_offer'],
  ['done', 'Sold or let', (i) => i.status === 'sold' || i.status === 'let'],
  ['withdrawn', 'Withdrawn', (i) => i.status === 'withdrawn'],
];

/** New look only (hidden by CSS otherwise). The same listings and numbers as the table, as cards. */
export function ListingsGallery({ items }: { items: GalleryItem[] }) {
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const f = TABS.find((t) => t[0] === tab)![2];
    const t = q.trim().toLowerCase();
    return items.filter(f).filter((i) => !t || `${i.title} ${i.town} ${i.postcode} ${i.reference}`.toLowerCase().includes(t));
  }, [items, tab, q]);
  return (
    <div className="hv-gallery">
      <div className="hv-gal-bar">
        <div className="hv-tabs" role="group" aria-label="Filter listings">
          {TABS.map(([k, l, f]) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={tab === k ? 'hv-tab-on' : ''}>{l} <span className="hv-tab-n">{items.filter(f).length}</span></button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your homes" aria-label="Search your homes" className="hv-gal-search" />
      </div>
      {shown.length === 0 ? <p className="hv-muted" style={{ padding: '24px 4px' }}>{items.length === 0 ? 'No properties yet. They appear here once your feed is imported or you add a listing.' : 'Nothing matches.'}</p> : (
        <div className="hv-gal-grid">
          {shown.map((p) => (
            <article key={p.id} className="hv-prop">
              <Link href={`/dashboard/listings/${p.id}`} className="hv-prop-img" aria-label={`View ${p.title}`}>
                {p.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.image} alt="" loading="lazy" /> : <span className="hv-prop-none"><Building2 size={28} /></span>}
                <span className="hv-prop-status"><StatusBadge status={p.status} /></span>
                {p.featured && <span className="hv-prop-feat">Featured</span>}
              </Link>
              <div className="hv-prop-body">
                <p className="hv-prop-price">{p.price}</p>
                <Link href={`/dashboard/listings/${p.id}`} className="hv-prop-title">{p.title}</Link>
                <p className="hv-prop-sub">{[p.town, p.postcode].filter(Boolean).join(' ')} · <span style={{ textTransform: 'capitalize' }}>{p.type}</span>{p.beds != null ? ` · ${p.beds} bed` : ''}{p.branch ? ` · ${p.branch}` : ''}</p>
                <p className="hv-prop-stats"><b>{p.enquiries}</b> enquiries <b>{p.views}</b> views <b>{p.saves}</b> saves</p>
                <div className="hv-prop-foot">
                  <span>Updated {p.updated}</span>
                  <span><Link href={`/dashboard/listings/${p.id}`}>View</Link><Link href={`/dashboard/listings/${p.id}/edit`}>Edit</Link></span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
