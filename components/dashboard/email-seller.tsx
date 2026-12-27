'use client';
import { useState } from 'react';

export function EmailSeller({ url, address }: { url: string; address: string }) {
  const [to, setTo] = useState('');
  const subject = `Marketing report for ${address}`;
  const body = `Hello,\n\nHere is the latest marketing report for ${address}. It is a private link, so please do not share it.\n\n${url}\n\nKind regards`;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 print:hidden">
      <input value={to} onChange={(e) => setTo(e.target.value)} type="email" placeholder="Seller's email" className="w-64 border border-slate-300 px-3 py-1.5 text-sm" style={{ borderRadius: 3 }} />
      <a href={`mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} className="bg-[#124E50] px-3 py-1.5 text-sm font-semibold text-white" style={{ borderRadius: 3 }}>Open in my email</a>
      <span className="text-xs text-slate-500">Opens your own email app with the link ready. Homeverb sends nothing.</span>
    </div>
  );
}
