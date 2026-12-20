'use client';

import { useSaved } from '@/components/property/saved-provider';
import { PropertyStrip } from '@/components/property/property-strip';

export function RecentStrip({ exclude }: { exclude?: string }) {
  const { recent } = useSaved();
  return <PropertyStrip ids={recent} exclude={exclude} title="Recently viewed" />;
}
