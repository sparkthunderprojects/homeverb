'use client';
import { useEffect } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

/** Counts a profile view (once per visit) and taps on call, email, website and directions. */
export function AgencyBeacon({ agencyId }: { agencyId: string }) {
  useEffect(() => {
    const send = (kind: string) => { createSupabaseBrowserClient().rpc('track_agency_event', { p_agency: agencyId, p_kind: kind }).then(() => {}, () => {}); };
    try {
      const k = `hv_seen_${agencyId}`;
      if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); send('view'); }
    } catch { send('view'); }
    const on = (e: Event) => {
      const el = (e.target as HTMLElement | null)?.closest?.('[data-track]') as HTMLElement | null;
      if (el?.dataset.track) send(el.dataset.track);
    };
    document.addEventListener('click', on);
    return () => document.removeEventListener('click', on);
  }, [agencyId]);
  return null;
}
