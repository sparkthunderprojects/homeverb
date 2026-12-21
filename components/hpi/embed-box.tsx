'use client';
import { useState } from 'react';
import { Code2, Check } from 'lucide-react';

export function EmbedBox({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const code = `<iframe src="https://homeverb.pages.dev/embed/house-prices/${slug}" title="House prices in ${name}" width="100%" height="230" style="border:1px solid #e2e8f0;border-radius:12px" loading="lazy"></iframe>`;
  return (
    <div className="mt-6 print:hidden">
      <button onClick={() => setOpen(!open)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:underline"><Code2 className="h-4 w-4" /> Embed this on your website</button>
      {open && (
        <div className="mt-2 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-600">Free to use. Paste this where you want the price box to appear.</p>
          <textarea readOnly rows={3} value={code} className="mt-2 w-full rounded-lg border border-slate-300 p-2 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
          <button onClick={async () => { try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {} }} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-3 py-1.5 text-sm font-semibold text-white">{copied ? <Check className="h-4 w-4" /> : null}{copied ? 'Copied' : 'Copy code'}</button>
        </div>
      )}
    </div>
  );
}
