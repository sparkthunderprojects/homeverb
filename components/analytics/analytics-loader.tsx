'use client';

import { useEffect } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { ANALYTICS_KEY, CONSENT_EVENT, CONSENT_KEY } from '@/lib/analytics';

const SESSION_KEY = 'hv_ga_id';
const VALID = /^(GTM-[A-Z0-9]{4,10}|G-[A-Z0-9]{6,12})$/;

/** Adds Google Analytics to every page. Loads only if an ID is saved in Admin > Settings and the visitor has accepted analytics. */
export function AnalyticsLoader() {
  useEffect(() => {
    let loaded = false;
    async function run() {
      if (loaded) return;
      try { if (localStorage.getItem(CONSENT_KEY) !== 'yes') return; } catch { return; }
      let id = '';
      try { id = sessionStorage.getItem(SESSION_KEY) ?? ''; } catch { /* storage unavailable */ }
      if (!id) {
        const { data } = await createSupabaseBrowserClient().from('site_settings').select('value').eq('key', ANALYTICS_KEY).maybeSingle();
        id = data?.value && VALID.test(data.value) ? data.value : 'none';
        try { sessionStorage.setItem(SESSION_KEY, id); } catch { /* storage unavailable */ }
      }
      if (!VALID.test(id)) return;
      loaded = true;
      const w = window as unknown as { dataLayer: unknown[] };
      w.dataLayer = w.dataLayer || [];
      const s = document.createElement('script');
      s.async = true;
      if (id.startsWith('GTM-')) {
        w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
        s.src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
      } else {
        w.dataLayer.push(['js', new Date()]);
        w.dataLayer.push(['config', id]);
        s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
      }
      document.head.appendChild(s);
    }
    run();
    window.addEventListener(CONSENT_EVENT, run);
    return () => window.removeEventListener(CONSENT_EVENT, run);
  }, []);
  return null;
}
