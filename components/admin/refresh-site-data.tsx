'use client';
import { useState } from 'react';
import { bumpPublicData } from '@/lib/revalidate';

/** Makes public pages read the database again on their next visit. Used after data is added outside the site (for example an import). */
export function RefreshSiteData() {
  const [done, setDone] = useState(false);
  return (
    <div className="mt-3 flex items-center gap-3">
      <button
        type="button"
        onClick={() => { bumpPublicData(); setDone(true); }}
        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        Refresh site data
      </button>
      <span className="text-xs text-slate-500">{done ? 'Done. Public pages will show the latest data on their next visit.' : 'Use after data is added outside the site, such as an import.'}</span>
    </div>
  );
}
