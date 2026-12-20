'use client';

import dynamic from 'next/dynamic';

export const AgencyMapView = dynamic(() => import('@/components/agents/agency-map'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-slate-200" />,
});
