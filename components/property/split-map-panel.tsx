'use client';

import { Maximize, List, X, PenLine, Layers } from 'lucide-react';
import type { MapProperty } from '@/components/property/map-view';

function pseudoPosition(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const top = 15 + (Math.abs(hash) % 70);
  const left = 10 + (Math.abs(hash >> 8) % 75);
  return { top: `${top}%`, left: `${left}%` };
}

export function SplitMapPanel({
  properties,
  highlightedId,
  onHoverPin,
  onSwitchToList,
}: {
  properties: MapProperty[];
  highlightedId: string | null;
  onHoverPin?: (id: string | null) => void;
  onSwitchToList?: () => void;
}) {
  const formatPrice = (p: MapProperty) => {
    if (p.display_price) return p.display_price;
    if (p.price) {
      const suffix = p.listing_type === 'rent' ? ' pcm' : '';
      const short =
        p.price >= 1000 ? `£${Math.round(p.price / 1000)}k` : `£${p.price}`;
      return `${short}${suffix}`;
    }
    return 'POA';
  };

  return (
    <div className="relative h-full overflow-hidden rounded-xl border border-slate-200 bg-[#dce8dc]">
      <div className="absolute left-3 top-3 z-10 flex items-center gap-2">
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-700 shadow-md transition hover:bg-slate-50"
          aria-label="Fullscreen"
        >
          <Maximize className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onSwitchToList}
          className="flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-slate-800 shadow-md transition hover:bg-slate-50"
        >
          <List className="h-3.5 w-3.5" /> List view
        </button>
      </div>

      <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
        <button
          type="button"
          className="flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-slate-800 shadow-md transition hover:bg-slate-50"
        >
          <X className="h-3.5 w-3.5" /> Clear
        </button>
        <button
          type="button"
          className="flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-slate-800 shadow-md transition hover:bg-slate-50"
        >
          <PenLine className="h-3.5 w-3.5" /> Draw
        </button>
        <button
          type="button"
          className="flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-slate-800 shadow-md transition hover:bg-slate-50"
        >
          <Layers className="h-3.5 w-3.5" /> Layers
        </button>
      </div>

      <div className="absolute inset-0">
        {properties.map((p) => {
          const pos = pseudoPosition(p.id);
          const isHighlighted = highlightedId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              style={{ top: pos.top, left: pos.left }}
              onMouseEnter={() => onHoverPin?.(p.id)}
              onMouseLeave={() => onHoverPin?.(null)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-xs font-black shadow-md transition ${
                isHighlighted
                  ? 'z-20 scale-110 bg-teal-700 text-white ring-4 ring-teal-600/20'
                  : 'z-10 bg-white text-slate-900 hover:scale-105'
              }`}
            >
              {formatPrice(p)}
            </button>
          );
        })}

        {properties.length === 0 && (
          <div className="flex h-full items-center justify-center px-8 text-center text-sm text-slate-500">
            No properties to show on the map for this search.
          </div>
        )}
      </div>
    </div>
  );
}