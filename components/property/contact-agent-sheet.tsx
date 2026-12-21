'use client';

import { useState } from 'react';
import { Phone } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { EnquiryForm } from '@/components/property/enquiry-form';
import { formatPrice } from '@/lib/property-utils';
import type { PropertyCardData } from '@/components/property/property-card';
import Link from 'next/link';

/** Button that opens the enquiry form in a right-hand slide-out, so people stay on the results. */
export function ContactAgentButton({
  property,
  className,
  children,
}: {
  property: PropertyCardData;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const agent = property.agency_name || 'the agent';
  const title = property.title || property.address_line_1 || 'this property';
  const img = property.images?.[0]?.url;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{children}</button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader className="text-left">
            <SheetTitle>Contact {agent}</SheetTitle>
            <SheetDescription className="sr-only">Send an enquiry or request a viewing for {title}</SheetDescription>
          </SheetHeader>
          <div className="mt-4 flex gap-3 rounded-lg border border-slate-200 p-2.5">
            {img && /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="" className="h-16 w-24 shrink-0 rounded object-cover" />}
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-slate-900">{formatPrice(property)}</p>
              <p className="line-clamp-2 text-slate-600">{[property.address_line_1, property.town, property.postcode].filter(Boolean).join(', ') || title}</p>
            </div>
          </div>
          {property.agency_phone && (
            <a href={`tel:${property.agency_phone}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:underline">
              <Phone className="h-4 w-4" /> {property.agency_phone}
            </a>
          )}
          <div className="mt-4">
            <EnquiryForm
              bare
              propertyId={property.id}
              agencyId={property.agency_id ?? null}
              agentName={agent}
              agentPhone={null}
              title={title}
              listingType={property.listing_type}
              tenure={property.tenure}
            />
          </div>
          <Link href={`/properties/${property.id}`} className="mt-5 block text-sm font-medium text-teal-700 hover:underline">View full property details</Link>
        </SheetContent>
      </Sheet>
    </>
  );
}
