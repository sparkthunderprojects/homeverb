'use client';

import { Clock, Heart } from 'lucide-react';
import { useSaved } from '@/components/property/saved-provider';

export function NavDrawerButtons({ className = '' }: { className?: string }) {
  const { saved, recent, openDrawer } = useSaved();
  const btn = 'relative rounded-lg p-2 text-white/90 transition hover:bg-white/10 hover:text-white';
  const badge = (n: number) =>
    n > 0 ? <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-400 px-1 text-[10px] font-bold text-[#0d3a3c]">{n > 99 ? '99+' : n}</span> : null;
  return (
    <div className={`flex items-center gap-0.5 ${className}`}>
      <button type="button" onClick={() => openDrawer('recent')} aria-label="Recently viewed" title="Recently viewed" className={btn}>
        <Clock className="h-5 w-5" />
        {badge(recent.length)}
      </button>
      <button type="button" onClick={() => openDrawer('saved')} aria-label="Saved homes" title="Saved homes" className={btn}>
        <Heart className="h-5 w-5" />
        {badge(saved.length)}
      </button>
    </div>
  );
}
