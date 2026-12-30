'use client';
import { useState } from 'react';
import { AddressInput } from '@/components/sold/address-input';

/** Search box for the agent Sold prices page. Suggestions open the results inside the dashboard. */
export function SoldSearch() {
  const [v, setV] = useState('');
  const map = (h: string) => {
    let m = h.match(/^\/sold-prices\/street\/([^/]+)\/([^/?]+)/);
    if (m) return `/dashboard/sold-prices?o=${m[1]}&st=${m[2]}`;
    m = h.match(/^\/sold-prices\/home\/([^/]+)\/([^/?]+)/);
    if (m) return `/dashboard/sold-prices/home/${m[1]}/${m[2]}`;
    m = h.match(/^\/sold-prices\/postcode\/([^/?]+)/);
    if (m) return `/dashboard/sold-prices?pc=${m[1]}`;
    return h;
  };
  return <AddressInput value={v} onChange={setV} mapHref={map} placeholder="Search a street, postcode or address, for example Alder Road Didsbury" className="hv-sold-in" />;
}
