'use client';

import { useEffect } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { ANALYTICS_KEY, OPTOUT_KEY } from '@/lib/analytics';

const SESSION_KEY = 'hv_ga_id';
const VALID = /^(GTM-[A-Z0-9]{4,10}|G-[A-Z0-9]{6,12})$/;

/** Adds Google Analytics (statistics only) to every page when an ID is saved in Admin > Settings. Skipped for visitors who opted out. */
export function AnalyticsLoader() {
  useEffect(() => {
    async function run() {
      try { if (localStorage.getItem(OPTOUT_KEY) === '1') return; } catch { /* storage unavailable: carry on */ }
      let id = '';
      try { id = sessionStorage.getItem(SESSION_KEY) ?? ''; } catch { /* storage unavailable */ }
      if (!id) {
        const { data } = await createSupabaseBrowserClient().from('site_settings').select('value').eq('key', ANALYTICS_KEY).maybeSingle();
        id = data?.value && VALID.test(data.value) ? data.value : 'none';
        try { sessionStorage.setItem(SESSION_KEY, id); } catch { /* storage unavailable */ }
      }
      if (!VALID.test(id) || document.querySelector('script[data-hv-analytics]')) return;
      const w = window as unknown as { dataLayer: unknown[] };
      w.dataLayer = w.dataLayer || [];
      const s = document.createElement('script');
      s.async = true;
      s.setAttribute('data-hv-analytics', id);
      if (id.startsWith('GTM-')) {
        w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
        s.src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
      } else {
        // Statistics only: no advertising or Google signals features.
        const gtag = function (..._a: unknown[]) { w.dataLayer.push(arguments); };
        gtag('js', new Date());
        gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false });
        s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
      }
      document.head.appendChild(s);
    }
    run();
  }, []);
  return null;
}
