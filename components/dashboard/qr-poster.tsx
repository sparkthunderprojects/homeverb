'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

/** A4 window poster: agency name, a QR code to its Homeverb page, and the address in words. */
export function QrPoster({ name, url, line }: { name: string; url: string; line: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => { QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }).then(setSvg); }, [url]);
  return (
    <div>
      <div className="mb-6 flex items-center gap-4 print:hidden">
        <button type="button" onClick={() => window.print()} className="ag-btn px-4 py-2.5 text-sm">Print or save as PDF</button>
        <a href="/dashboard/marketing" className="ag-action text-sm underline underline-offset-4">Back to marketing</a>
      </div>
      <div className="mx-auto flex aspect-[1/1.414] w-full max-w-[640px] flex-col justify-between border border-slate-300 bg-white p-12 text-slate-900 print:max-w-none print:border-0" style={{ color: '#12171C', background: '#fff' }}>
        <div>
          <p className="text-3xl font-bold leading-tight sm:text-5xl">{name}</p>
          <p className="mt-4 text-xl sm:text-2xl">See every home we have for sale and to rent. Scan with your phone camera.</p>
        </div>
        <div className="mx-auto w-3/5" aria-label={`QR code linking to ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />
        <div>
          <p className="text-lg font-semibold sm:text-2xl">{url.replace(/^https?:\/\//, '')}</p>
          <p className="mt-1 text-slate-600">{line}</p>
        </div>
      </div>
    </div>
  );
}
