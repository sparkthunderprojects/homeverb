'use client';

import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { PropertyStrip } from '@/components/property/property-strip';

/** Homes for sale in the school's postcode district. Looked up in the browser so crawlers do not trigger a query for every school page. */
export function SchoolHomes({ outward, title }: { outward: string; title: string }) {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    if (!outward) return;
    let cancelled = false;
    createSupabaseBrowserClient()
      .from('properties')
      .select('id')
      .eq('listing_type', 'sale')
      .eq('market', 'residential')
      .eq('status', 'available')
      .ilike('postcode', `${outward} %`)
      .order('created_at', { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (!cancelled) setIds((data || []).map((r: any) => r.id));
      });
    return () => {
      cancelled = true;
    };
  }, [outward]);
  if (!ids.length) return null;
  return <PropertyStrip ids={ids} title={title} />;
}
