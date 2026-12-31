'use client';

import dynamic from 'next/dynamic';

export const GymMapView = dynamic(() => import('@/components/gyms/gym-map'), {
  ssr: false,
  loading: () => <div className="h-full min-h-[360px] w-full animate-pulse bg-slate-200" />,
});
