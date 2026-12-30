'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Bath, Bed, Building2, LayoutGrid, List as ListIcon, Maximize, MapPin, Rows3 } from 'lucide-react';
import { StatusBadge } from '@/components/property/status-badge';

export type GalleryItem = {
  id: string; title: string; town: string; postcode: string; type: string; beds: number | null; baths: number | null; status: string; price: string; branch: string;
  views: number; saves: number; enquiries: number; updated: string; featured: boolean; image: string | null; reference: string;
  description: string; sqft: number | null; ptype: string; tenure: string; tag: string;
};

const TABS: [string, string, (i: GalleryItem) => boolean][] = [
  ['all', 'All', () => true],
  ['available', 'Available', (i) => i.status === 'available'],
  ['under_offer', 'Under offer', (i) => i.status === 'under_offer'],
  ['done', 'Sold or let', (i) => i.status === 'sold' || i.status === 'let'],
  ['withdrawn', 'Withdrawn', (i) => i.status === 'withdrawn'],
];
type View = 'grid' | 'cards' | 'list';
const VIEWS: [View, string, typeof LayoutGrid][] = [['grid', 'Grid', LayoutGrid], ['cards', 'Cards', Rows3], ['list', 'List', ListIcon]];
const KEY = 'hv_listings_view';

function Photo({ p, ratio }: { p: GalleryItem; ratio?: string }) {
  return p.image
    ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.image} alt="" loading="lazy" style={ratio ? { aspectRatio: ratio } : undefined} />
    : <span className="hv-prop-none"><Building2 size={32} /></span>;
}

/** New look only (hidden by CSS otherwise). The same listings and numbers as the table, in three views. */
export function ListingsGallery({ items, agencyName, branchCount, extras }: { items: GalleryItem[]; agencyName: string; branchCount: number; extras?: React.ReactNode }) {
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [view, setView] = useState<View>('cards');
  useEffect(() => { try { const v = localStorage.getItem(KEY); if (v === 'grid' || v === 'cards' || v === 'list') setView(v); } catch {} }, []);
  const pick = (v: View) => { setView(v); try { localStorage.setItem(KEY, v); } catch {} };
  const shown = useMemo(() => {
    const f = TABS.find((t) => t[0] === tab)![2];
    const t = q.trim().toLowerCase();
    return items.filter(f).filter((i) => !t || `${i.title} ${i.town} ${i.postcode} ${i.reference}`.toLowerCase().includes(t));
  }, [items, tab, q]);
  const loc = (p: GalleryItem) => [p.town, p.postcode].filter(Boolean).join(' ');
  const kind = (p: GalleryItem) => `${p.type === 'rent' ? 'Rent' : p.type === 'sale' ? 'Sale' : p.type}${p.beds != null ? ` · ${p.beds} bed` : ''}`;

  return (
    <div className="hv-gallery">
      <div className="hv-gal-bar">
        <div className="hv-tabs" role="group" aria-label="Filter listings">
          {TABS.map(([k, l, f]) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={tab === k ? 'hv-tab-on' : ''}>{l} <span className="hv-tab-n">{items.filter(f).length}</span></button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your homes" aria-label="Search your homes" className="hv-gal-search" />
        <div className="hv-seg" role="group" aria-label="Listing view">
          {VIEWS.map(([k, l, I]) => (
            <button key={k} type="button" onClick={() => pick(k)} aria-pressed={view === k} title={l} aria-label={`${l} view`} className={view === k ? 'hv-seg-on' : ''}><I size={17} /></button>
          ))}
        </div>
      </div>
      <div className="hv-gal-head">
        <div>
          <h1 className="hv-gal-title">Listings</h1>
          <p className="hv-gal-sub">{agencyName ? `${agencyName} · ` : ''}{items.length} {items.length === 1 ? 'home' : 'homes'}{branchCount > 0 ? ` across ${branchCount} ${branchCount === 1 ? 'branch' : 'branches'}` : ''}</p>
        </div>
        <Link href="/dashboard/listings/new" className="hv-new">+ New listing</Link>
      </div>
      <div className="hv-gal-extras">{extras}</div>

      {shown.length === 0 ? <p className="hv-muted" style={{ padding: '24px 4px' }}>{items.length === 0 ? 'No properties yet. They appear here once your feed is imported or you add a listing.' : 'Nothing matches.'}</p> : (
        <>
          {view === 'grid' && (
            <div className="hv-v-grid">
              {shown.map((p) => (
                <article key={p.id} className="hv-tile">
                  <Link href={`/dashboard/listings/${p.id}`} className="hv-tile-img" aria-label={`View ${p.title}`}>
                    <Photo p={p} />
                    <span className="hv-ov-tl"><StatusBadge status={p.status} /></span>
                    <span className="hv-tile-price">{p.price}</span>
                  </Link>
                  <div className="hv-tile-body">
                    <Link href={`/dashboard/listings/${p.id}`} className="hv-tile-title">{p.title}</Link>
                    <p className="hv-tile-sub">{kind(p)}</p>
                    <p className="hv-tile-stats"><b>{p.enquiries}</b> enq · <b>{p.views}</b> views</p>
                  </div>
                </article>
              ))}
            </div>
          )}

          {view === 'cards' && (
            <div className="hv-v-cards">
              {shown.map((p) => (
                <article key={p.id} className="hv-wide">
                  <Link href={`/dashboard/listings/${p.id}`} className="hv-wide-img" aria-label={`View ${p.title}`}>
                    <Photo p={p} />
                    {p.tag && <span className="hv-ov-tl hv-tag">{p.tag}</span>}
                    <span className="hv-ov-tr"><StatusBadge status={p.status} /></span>
                    {p.featured && <span className="hv-feat">Featured</span>}
                    <span className="hv-wide-price">{p.price}</span>
                  </Link>
                  <div className="hv-wide-body">
                    <Link href={`/dashboard/listings/${p.id}`} className="hv-wide-title">{p.title}</Link>
                    <p className="hv-wide-loc"><MapPin size={15} />{loc(p) || 'Location not specified'}</p>
                    <p className="hv-wide-facts">
                      {p.beds != null && <span><Bed size={16} />{p.beds}</span>}
                      {p.baths != null && <span><Bath size={16} />{p.baths}</span>}
                      {p.sqft != null && <span><Maximize size={16} />{p.sqft.toLocaleString()} sq ft</span>}
                      {p.ptype && <span style={{ textTransform: 'capitalize' }}>{p.ptype}</span>}
                      {p.tenure && <span className="hv-faint" style={{ textTransform: 'capitalize' }}>{p.tenure}</span>}
                    </p>
                    {p.description && <p className="hv-wide-desc">{p.description}</p>}
                    <div className="hv-wide-foot">
                      <span><b>{p.enquiries}</b> enquiries</span><span><b>{p.views}</b> views</span><span><b>{p.saves}</b> saves</span>
                      <span className="hv-faint">{p.branch ? `Branch: ${p.branch} · ` : ''}Updated {p.updated}</span>
                      <span className="hv-wide-act"><Link href={`/dashboard/listings/${p.id}`} className="hv-btn-soft">View</Link><Link href={`/dashboard/listings/${p.id}/edit`} className="hv-btn-blue">Edit</Link></span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {view === 'list' && (
            <div className="hv-v-list" role="table" aria-label="Listings">
              <div className="hv-lrow hv-lhead" role="row"><span /><span>Property</span><span>Type</span><span>Status</span><span>Price</span><span>Branch</span><span>Enquiries</span><span>Views</span><span>Saves</span><span>Updated</span><span /></div>
              {shown.map((p) => (
                <div key={p.id} className="hv-lrow" role="row">
                  <Link href={`/dashboard/listings/${p.id}`} className="hv-lthumb" aria-label={`View ${p.title}`}><Photo p={p} /></Link>
                  <span><Link href={`/dashboard/listings/${p.id}`} className="hv-ltitle">{p.title}{p.featured ? ' · Featured' : ''}</Link><small>{loc(p)}</small></span>
                  <span className="hv-faint">{kind(p)}</span>
                  <span><StatusBadge status={p.status} /></span>
                  <b>{p.price}</b>
                  <span className="hv-faint">{p.branch || '—'}</span>
                  <b>{p.enquiries}</b><span>{p.views}</span><span>{p.saves}</span>
                  <span className="hv-faint">{p.updated}</span>
                  <span className="hv-wide-act"><Link href={`/dashboard/listings/${p.id}`} className="hv-link">View</Link><Link href={`/dashboard/listings/${p.id}/edit`} className="hv-link">Edit</Link></span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
