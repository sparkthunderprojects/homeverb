'use client';

import { useEffect, useState } from 'react';
import { OPTOUT_KEY } from '@/lib/analytics';

export function AnalyticsOptOut() {
  const [out, setOut] = useState(false);
  useEffect(() => { try { setOut(localStorage.getItem(OPTOUT_KEY) === '1'); } catch { /* storage unavailable */ } }, []);
  function toggle() {
    const next = !out;
    try { if (next) localStorage.setItem(OPTOUT_KEY, '1'); else localStorage.removeItem(OPTOUT_KEY); } catch { /* storage unavailable */ }
    setOut(next);
  }
  return (
    <div className="not-prose my-4 rounded-[3px] border border-slate-200 bg-white p-4">
      <p className="text-sm text-slate-800" role="status">{out ? 'You have opted out. Analytics is switched off on this device.' : 'Analytics is on for this device.'}</p>
      <button onClick={toggle} className="mt-3 rounded-[3px] bg-[#124E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">{out ? 'Turn analytics back on' : 'Opt out of analytics'}</button>
    </div>
  );
}
