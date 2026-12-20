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
  return (
    <>
      <div className="grid gap-2 overflow-hidden rounded-xl md:grid-cols-[2fr_1fr]">
        <button type="button" onClick={() => setOpen(0)} className="relative aspect-[16/10] overflow-hidden bg-slate-200 text-left md:aspect-auto md:min-h-[380px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[0].url} alt={title} className="h-full w-full object-cover transition hover:scale-[1.02]" />
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
            <Camera className="h-3.5 w-3.5" /> {n} {n === 1 ? 'photo' : 'photos'}
          </span>
        </button>
        {n > 1 && (
          <div className="hidden grid-rows-2 gap-2 md:grid">
            {images.slice(1, 3).map((img, i) => (
              <button key={img.id} type="button" onClick={() => setOpen(i + 1)} className="relative overflow-hidden bg-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.caption || title} className="h-full w-full object-cover transition hover:scale-[1.03]" loading="lazy" />
                {i === 1 && n > 3 && <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-lg font-bold text-white">+{n - 3}</span>}
              </button>
            ))}
          </div>
        )}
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
