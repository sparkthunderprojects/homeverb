'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

const LINKS: [string, string][] = [
  ['Homes for sale', '/properties?listing_type=sale'],
  ['Homes to rent', '/properties?listing_type=rent'],
  ['Student accommodation', '/student'],
  ['Commercial property', '/commercial'],
  ['Commercial agents', '/commercial/agents'],
  ['Match quiz', '/match'],
  ['House prices by area', '/house-prices'],
  ['Sold house prices', '/sold-prices'],
  ['Find an estate agent', '/estate-agents'],
  ['Mortgage calculator', '/mortgage-calculator'],
  ['Stamp duty calculator', '/stamp-duty-calculator'],
  ['My account', '/account'],
  ['For brokers', '/broker/login'],
];

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="rounded-lg p-2 text-white hover:bg-white/10">
        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
      {open && (
        <div className="fixed inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto bg-[#0f4244] px-4 pb-6 pt-2 shadow-xl">
          <ul className="divide-y divide-white/10">
            {LINKS.map(([l, h]) => (
              <li key={h}>
                <Link href={h} onClick={() => setOpen(false)} className="block py-3.5 text-base font-medium text-white">{l}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
