'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Camera } from 'lucide-react';

export function PropertyGallery({ images, title }: { images: { id: string; url: string; caption: string | null }[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const n = images.length;
  const step = useCallback((d: number) => setOpen((i) => (i == null ? i : (i + d + n) % n)), [n]);

  useEffect(() => {
    if (open == null) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', h);
      document.body.style.overflow = '';
    };
  }, [open, step]);

  if (!n) return null;

  // On wide screens: one large photo on the left and up to four smaller ones beside it, filling the full width.
  // With one photo it fills the whole width; with two it is a large and a small; three or four photos stack down the side columns.
  const thumbs = images.slice(1, 5);
  const t = thumbs.length;
  const cols = t === 0 ? 'md:grid-cols-1' : t <= 2 ? 'md:grid-cols-[2fr_1fr]' : 'md:grid-cols-[2fr_1fr_1fr]';
  // A lone thumbnail in a column, or the third of three, takes both rows so there is never a gap.
  const spansTwo = (i: number) => t === 1 || (t === 3 && i === 2);
  const hidden = n - 1 - t;

  return (
    <>
      <div className={`grid gap-2 overflow-hidden rounded-xl md:h-[440px] md:grid-flow-col md:grid-rows-2 ${cols}`}>
        <button type="button" onClick={() => setOpen(0)} className="relative aspect-[16/10] overflow-hidden bg-slate-200 text-left md:row-span-2 md:aspect-auto md:h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[0].url} alt={title} className="h-full w-full object-cover transition hover:scale-[1.02]" />
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
            <Camera className="h-3.5 w-3.5" /> {n} {n === 1 ? 'photo' : 'photos'}
          </span>
        </button>
        {thumbs.map((img, i) => (
          <button key={img.id} type="button" onClick={() => setOpen(i + 1)} className={`relative hidden overflow-hidden bg-slate-200 md:block ${spansTwo(i) ? 'md:row-span-2' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt={img.caption || title} className="h-full w-full object-cover transition hover:scale-[1.03]" loading="lazy" />
            {i === t - 1 && hidden > 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-lg font-bold text-white">View all {n} photos</span>}
          </button>
        ))}
      </div>

      {open != null && (
        <div className="fixed inset-0 z-[130] flex flex-col bg-black/95" role="dialog" aria-modal="true">
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <span className="text-sm">{open + 1} / {n}</span>
            <button onClick={() => setOpen(null)} aria-label="Close gallery" className="rounded-full p-2 hover:bg-white/10"><X className="h-6 w-6" /></button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-12">
            {n > 1 && <button onClick={() => step(-1)} aria-label="Previous" className="absolute left-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"><ChevronLeft className="h-6 w-6" /></button>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={images[open].url} alt={images[open].caption || title} className="max-h-full max-w-full object-contain" />
            {n > 1 && <button onClick={() => step(1)} aria-label="Next" className="absolute right-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"><ChevronRight className="h-6 w-6" /></button>}
          </div>
          {images[open].caption && <p className="px-4 py-3 text-center text-sm text-white/80">{images[open].caption}</p>}
        </div>
      )}
    </>
  );
}
