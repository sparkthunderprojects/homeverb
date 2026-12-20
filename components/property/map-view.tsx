'use client';

import Link from 'next/link';
import { MapPin, Bed, Bath, Building2 } from 'lucide-react';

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

export function MapView({ properties }: { properties: MapProperty[] }) {
  const withCoords = properties.filter(
    (p) => p.latitude != null && p.longitude != null,
  );
  const withoutCoords = properties.filter(
    (p) => p.latitude == null || p.longitude == null,
  );

  const formatPrice = (p: MapProperty) => {
    if (p.display_price) return p.display_price;
    if (p.price) {
      const suffix = p.listing_type === 'rent' ? ' pcm' : '';
      return `£${p.price.toLocaleString()}${suffix}`;
    }
    return 'POA';
  };

  return (
    <div className="flex h-full flex-col">
      {/* Map container — integration point for a real mapping provider */}
      <div className="relative flex-1 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        {withCoords.length > 0 ? (
          <div className="flex h-full items-center justify-center p-8 text-center">
            <div className="max-w-sm">
              <MapPin className="mx-auto mb-3 h-10 w-10 text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-700">
                {withCoords.length} {withCoords.length === 1 ? 'property has' : 'properties have'} map coordinates
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                A mapping provider (such as Google Maps, Mapbox, or Leaflet) needs to be configured to display
                interactive markers. The property data is ready — each property with coordinates can be placed
                on the map once a provider is connected.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center p-8 text-center">
            <div className="max-w-sm">
              <MapPin className="mx-auto mb-3 h-10 w-10 text-slate-300" />
              <h3 className="text-sm font-semibold text-slate-600">No properties with map coordinates</h3>
              <p className="mt-1 text-xs text-slate-500">
                None of the current properties have latitude/longitude data. Map markers will appear here
                automatically once properties with coordinates are available.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Property list for map view (compact previews) */}
      {withoutCoords.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-medium text-slate-500">
            {withoutCoords.length} {withoutCoords.length === 1 ? 'property' : 'properties'} without coordinates
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {withoutCoords.map((p) => {
              const img = p.images?.sort((a, b) => a.position - b.position)[0]?.url;
              return (
                <Link
                  key={p.id}
                  href={`/properties/${p.id}`}
                  className="group flex gap-3 rounded-lg border border-slate-200 bg-white p-3 transition hover:border-slate-300 hover:shadow-sm"
                >
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-md bg-slate-100">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt={p.title || 'Property'} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Building2 className="h-5 w-5 text-slate-300" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900">{formatPrice(p)}</p>
                    <p className="truncate text-xs text-slate-600">{p.title || 'Untitled'}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      {p.bedrooms != null && (
                        <span className="flex items-center gap-0.5">
                          <Bed className="h-3 w-3" /> {p.bedrooms}
                        </span>
                      )}
                      {p.bathrooms != null && (
                        <span className="flex items-center gap-0.5">
                          <Bath className="h-3 w-3" /> {p.bathrooms}
                        </span>
                      )}
                      {p.town && <span className="truncate">{p.town}</span>}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
