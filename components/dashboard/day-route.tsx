'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export type Stop = { id: string; time: string; visitor: string; label: string; lat: number | null; lng: number | null };

export function DayRoute({ stops }: { stops: Stop[] }) {
  const [legs, setLegs] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    (async () => {
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1], b = stops[i];
        if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) { setLegs((l) => ({ ...l, [b.id]: 'No map position' })); continue; }
        try {
          const r = await fetch(`/api/route-times?from=${a.lat},${a.lng}&to=${b.lat},${b.lng}&mode=drive`);
          const j = await r.json();
          if (!live) return;
          setLegs((l) => ({ ...l, [b.id]: j.duration_s ? `${Math.max(1, Math.round(j.duration_s / 60))} min drive, ${(j.distance_m / 1609.34).toFixed(1)} mi` : 'Not available' }));
        } catch { if (live) setLegs((l) => ({ ...l, [b.id]: 'Not available' })); }
      }
    })();
    return () => { live = false; };
  }, [stops]);
  return (
    <table className="w-full bg-white text-left text-sm">
      <thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="p-3 font-medium">Time</th><th className="p-3 font-medium">Visitor</th><th className="p-3 font-medium">Home</th><th className="p-3 font-medium">Getting there</th><th className="p-3 print:hidden"></th></tr></thead>
      <tbody>{stops.map((s, i) => (
        <tr key={s.id} className="border-t border-slate-100">
          <td className="p-3 font-semibold">{s.time}</td><td className="p-3">{s.visitor}</td><td className="p-3">{s.label}</td>
          <td className="p-3 text-slate-600">{i === 0 ? 'Start' : legs[s.id] || 'Working out...'}</td>
          <td className="p-3 print:hidden">{s.lat != null && s.lng != null && <a className="font-semibold text-teal-700 hover:underline" target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${i > 0 && stops[i - 1].lat != null ? `${stops[i - 1].lat},${stops[i - 1].lng}` : ''};${s.lat},${s.lng}`}>Directions</a>}</td>
        </tr>))}
      </tbody>
    </table>
  );
}
