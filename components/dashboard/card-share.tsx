'use client';
import { useState } from 'react';

export function CardShare({ id, title }: { id: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const url = `https://homeverb.co.uk/card/${id}`;
  const text = `${title}\n${url}`;
  const btn = 'border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50';
  return (
    <section className="border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}>
      <h2 className="font-semibold text-slate-900">Shareable card</h2>
      <p className="mt-1 text-sm text-slate-600">A clean one-page link for this home, made for a phone. Send it by WhatsApp or text. It opens without any sign-in and shows your branch phone number.</p>
      <p className="mt-2 break-all text-xs text-slate-500">{url}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btn} style={{ borderRadius: 3 }} onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {} }}>{copied ? 'Link copied' : 'Copy link'}</button>
        <a className={btn} style={{ borderRadius: 3 }} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a>
        <a className={btn} style={{ borderRadius: 3 }} href={`sms:?&body=${encodeURIComponent(text)}`}>Send by text</a>
        <a className={btn} style={{ borderRadius: 3 }} href={url} target="_blank" rel="noopener noreferrer">Preview</a>
      </div>
    </section>
  );
}
