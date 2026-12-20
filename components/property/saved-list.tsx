'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useSaved } from '@/components/property/saved-provider';
import { PropertyStrip } from '@/components/property/property-strip';

export function SavedList() {
  const { saved, recent } = useSaved();
  return (
    <>
      {saved.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white py-16 text-center">
          <Heart className="mb-3 h-10 w-10 text-slate-300" />
          <h2 className="text-lg font-medium text-slate-900">No saved homes yet</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">Tap the heart on any listing to keep it here. Saved homes stay on this device.</p>
          <Link href="/properties" className="mt-4 rounded-lg bg-[#124E50] px-4 py-2 text-sm font-medium text-white">Start searching</Link>
        </div>
      ) : (
        <PropertyStrip ids={saved} title={`${saved.length} saved ${saved.length === 1 ? 'home' : 'homes'}`} />
      )}
      <PropertyStrip ids={recent} title="Recently viewed" />
    </>
  );
}
