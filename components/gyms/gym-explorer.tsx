'use client';

import { useState } from 'react';
import { Globe, MapPin, Phone } from 'lucide-react';
import { GymMapView } from '@/components/gyms/gym-map-view';
import { gymAddress, gymHost, safeUrl, type Gym } from '@/lib/gym-utils';

export function GymExplorer({ gyms }: { gyms: Gym[] }) {
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-2">
      <ul className="space-y-3">
        {gyms.map((g) => {
          const url = safeUrl(g.website);
          return (
            <li
              key={g.id}
              onMouseEnter={() => setHovered(g.id)}
              onMouseLeave={() => setHovered(null)}
              className={`border bg-white p-4 ${hovered === g.id ? 'border-teal-600' : 'border-slate-200'}`}
              style={{ borderRadius: 3 }}
            >
              <h2 className="font-bold text-slate-900">{g.name}</h2>
              <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{gymAddress(g)}</p>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {g.phone && <span className="flex items-center gap-1.5 text-slate-600"><Phone className="h-4 w-4" />{g.phone}</span>}
                {url && <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-1.5 text-teal-700 hover:underline"><Globe className="h-4 w-4" />{gymHost(url)}</a>}
                {typeof g.distance_miles === 'number' && <span className="text-slate-500">{g.distance_miles.toFixed(1)} miles away</span>}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="h-[420px] overflow-hidden border border-slate-200 lg:sticky lg:top-4 lg:h-[560px]" style={{ borderRadius: 3 }}>
        <GymMapView gyms={gyms} highlightedId={hovered} onHover={setHovered} />
      </div>
    </div>
  );
}
