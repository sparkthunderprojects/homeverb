'use client';

import dynamic from 'next/dynamic';

export interface MapProperty {
  id: string;
  title: string | null;
  price: number | null;
  display_price: string | null;
  listing_type: string;
  status: string;
  property_type: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  town: string | null;
  postcode: string | null;
  address_line_1: string | null;
  latitude: number | null;
  longitude: number | null;
  images: { url: string; position: number }[];
}

export const MapView = dynamic(() => import('@/components/property/leaflet-map'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-slate-200" />,
});
