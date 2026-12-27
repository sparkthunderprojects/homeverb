'use client';
import Link from 'next/link';
import type { PropertyCardData } from '@/components/property/property-card';
import { PropertyCardCompact } from '@/components/property/property-card-compact';

/** Paid-for homes, shown apart from the results. They never change the order of the list below. */
export function FeaturedStrip({ homes, onQuickView }: { homes: PropertyCardData[]; onQuickView?: (id: string) => void }) {
  if (!homes.length) return null;
  return (
    <section aria-label="Featured homes" className="mb-5 rounded-xl border border-slate-300 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-base font-bold text-slate-900">Featured homes</h2>
        <p className="text-xs text-slate-600">Promoted by the agent. They never change the order of your results below. <Link href="/how-homeverb-works" className="font-semibold text-teal-700 underline-offset-2 hover:underline">How this works</Link></p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {homes.map((h) => (
          <div key={h.id}>
            <p className="mb-1 text-xs font-semibold text-slate-700">Featured</p>
            <PropertyCardCompact property={h} onQuickView={onQuickView} />
          </div>
        ))}
      </div>
    </section>
  );
}
