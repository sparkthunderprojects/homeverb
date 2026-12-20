'use client';

import { useCompare } from '@/components/property/compare-provider';
import { PropertyCardData } from '@/components/property/property-card';
import { Scale } from 'lucide-react';

export function CompareButton({ property }: { property: PropertyCardData }) {
  const { isSelected, toggle, isFull } = useCompare();

  if (!property?.id) return null;

  const active = isSelected(property.id);

  return (
    <button
      type="button"
      disabled={!active && isFull}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        toggle(property.id);
      }}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
        active
          ? 'border-teal-600 bg-teal-50 text-teal-700'
          : isFull
          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
      }`}
      title={
        active
          ? 'Remove from compare'
          : isFull
          ? 'You can compare up to 4 properties'
          : 'Add to compare'
      }
    >
      <Scale className={`h-3.5 w-3.5 ${active ? 'text-teal-600' : 'text-slate-500'}`} />
      <span>{active ? 'Comparing' : 'Compare'}</span>
    </button>
  );
}