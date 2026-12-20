'use client';

import { useState } from 'react';
import { Share2, Printer, Check } from 'lucide-react';
import { SaveButton } from '@/components/property/saved-provider';

export function ShareBar({ id, title }: { id: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  const btn = 'inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-teal-400 hover:bg-teal-50';
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <SaveButton id={id} withLabel className={btn} />
      <button type="button" onClick={share} className={btn}>
        {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} {copied ? 'Link copied' : 'Share'}
      </button>
      <button type="button" onClick={() => window.print()} className={btn}><Printer className="h-4 w-4" /> Print</button>
    </div>
  );
}
