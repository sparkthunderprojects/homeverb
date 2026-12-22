'use client';

import { useState } from 'react';

export function CopyField({ value }: { value: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex gap-2">
      <input readOnly value={value} onFocus={(e) => e.currentTarget.select()} aria-label="Link" className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700" />
      <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1500); } catch {} }} className="shrink-0 rounded-lg bg-[#124E50] px-3 py-2 text-xs font-semibold text-white">{ok ? 'Copied' : 'Copy'}</button>
    </div>
  );
}
