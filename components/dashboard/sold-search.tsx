'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AddressInput } from '@/components/sold/address-input';

const OUT = '[A-Z]{1,2}[0-9][A-Z0-9]?';
/** Search box for the agent Sold prices pages. Suggestions and typed postcodes open inside the dashboard. */
export function SoldSearch() {
  const router = useRouter();
  const [v, setV] = useState('');
  const map = (h: string) => {
    let m = h.match(/^\/sold-prices\/street\/([^/]+)\/([^/?]+)/);
    if (m) return `/dashboard/sold-prices?o=${m[1]}&st=${m[2]}`;
    m = h.match(/^\/sold-prices\/home\/([^/]+)\/([^/?]+)/);
    if (m) return `/dashboard/sold-prices/home/${m[1]}/${m[2]}`;
    m = h.match(/^\/sold-prices\/postcode\/([^/?]+)/);
    if (m) return `/dashboard/sold-prices?pc=${m[1]}`;
    m = h.match(/^\/sold-prices\?q=(.+)$/);
    if (m) return `/dashboard/sold-prices?town=${m[1]}`;
    return h;
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const up = v.toUpperCase().replace(/\s+/g, '');
    if (new RegExp(`^${OUT}[0-9][A-Z]{2}$`).test(up)) return router.push(`/dashboard/sold-prices?pc=${up}`);
    if (new RegExp(`^${OUT}$`).test(up)) return router.push(`/dashboard/sold-prices?o=${up}`);
    if (v.trim().length > 2) router.push(`/dashboard/sold-prices?town=${encodeURIComponent(v.trim().toLowerCase())}`);
  };
  return (
    <form onSubmit={submit} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <AddressInput value={v} onChange={setV} mapHref={map} placeholder="Postcode, town or street, for example Alder Road Didsbury" className="hv-sold-in" />
      <button className="hv-btn-blue" style={{ cursor: 'pointer' }}>Search</button>
    </form>
  );
}
