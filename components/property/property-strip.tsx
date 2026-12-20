'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { formatPrice } from '@/lib/property-utils';
import { SaveButton } from '@/components/property/saved-provider';

type Row = {
  id: string;
  title: string | null;
  town: string | null;
  postcode: string | null;
  price: number | null;
  display_price: string | null;
  listing_type: string;
  bedrooms: number | null;
  property_images: { url: string; position: number }[];
};

/** Horizontal strip of properties by id (recently viewed, saved, similar). */
export function PropertyStrip({ ids, title, exclude }: { ids: string[]; title: string; exclude?: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const key = ids.join(',');
  useEffect(() => {
    const list = ids.filter((i) => i !== exclude).slice(0, 12);
    if (!list.length) {
      setRows([]);
      return;
    }
    let cancelled = false;
    createSupabaseBrowserClient()
      .from('properties')
      .select('id,title,town,postcode,price,display_price,listing_type,bedrooms,property_images(url,position)')
      .in('id', list)
      .then(({ data }) => {
        if (cancelled || !data) return;
        const order = new Map(list.map((id, i) => [id, i]));
        setRows((data as unknown as Row[]).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, exclude]);

  if (!rows.length) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-bold text-slate-900">{title}</h2>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {rows.map((r) => {
          const img = r.property_images?.slice().sort((a, b) => a.position - b.position)[0]?.url;
          return (
            <div key={r.id} className="w-56 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <Link href={`/properties/${r.id}`} className="block">
                <div className="h-32 bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {img && <img src={img} alt={r.title || 'Property'} className="h-full w-full object-cover" loading="lazy" />}
                </div>
              </Link>
              <div className="p-3">
                <div className="flex items-start justify-between">
                  <p className="font-bold text-slate-900">{formatPrice(r)}</p>
                  <SaveButton id={r.id} className="text-slate-400 hover:text-red-500" />
                </div>
                <p className="text-xs text-slate-500">
                  {r.bedrooms != null ? `${r.bedrooms} bed · ` : ''}
                  {[r.town, r.postcode].filter(Boolean).join(', ')}
                </p>
                <Link href={`/properties/${r.id}`} className="mt-1 line-clamp-1 text-sm font-medium text-slate-800 hover:text-teal-700">
                  {r.title}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
