'use client';

import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { Map as MapIcon, List, LayoutGrid, Mail, Heart, Bed, Bath, Camera, X } from 'lucide-react';
import { CompareButton } from '@/components/property/compare-button';
import { CompareBarWrapper } from '@/components/property/compare-bar-wrapper';
import { FilterPanel } from '@/components/property/filter-panel';

export default function PropertiesSearchPage() {
  const searchParams = useSearchParams();
  const [viewMode, setViewMode] = useState<'list' | 'split' | 'map'>('list');
  const [selectedProperty, setSelectedProperty] = useState<number | null>(null);

  const paramListingType = searchParams.get('listing_type') || '';
  const paramLocation = searchParams.get('location') || '';
  const paramTypes = searchParams.get('property_type') ? searchParams.get('property_type')!.split(',') : [];
  const paramMinPrice = searchParams.get('min_price') ? Number(searchParams.get('min_price')) : null;
  const paramMaxPrice = searchParams.get('max_price') ? Number(searchParams.get('max_price')) : null;
  const paramMinBeds = searchParams.get('bedrooms') ? Number(searchParams.get('bedrooms')) : null;
  const paramMaxBeds = searchParams.get('max_bedrooms') ? Number(searchParams.get('max_bedrooms')) : null;

  const rawProperties = [
    {
      id: "1",
      title: "12 Ribble Drive, Bury, BL8",
      price: 275000,
      display_price: "Guide Price £275,000",
      subtitle: "Guide Price",
      tag: "NO CHAIN",
      location: "Ribble Drive, Bury, BL8",
      address_line_1: "12 Ribble Drive",
      town: "Bury",
      postcode: "BL8",
      details: "3 beds • 2 baths • Semi-Detached",
      description: "A stunningly designed semi-detached home featuring an extended modern kitchen and outstanding garden room, perfectly positioned for viewings in Bury.",
      status: "Semi-Detached",
      listing_type: "sale",
      property_type: "semi-detached",
      bedrooms: 3,
      bathrooms: 2,
      floor_area_sqm: 110,
      added_date: "29/05/2026",
      agent_name: "Agent Detail Road",
      agent_phone: "01536 907505",
      images: [
        { url: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=800&q=80", position: 0 },
        { url: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=400&q=80", position: 1 },
        { url: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=400&q=80", position: 2 }
      ]
    },
    {
      id: "2",
      title: "15 Bury Old Road, Prestwich, NN9",
      price: 275000,
      display_price: "£275,000",
      subtitle: "Guide Price",
      tag: "NO CHAIN",
      location: "Bury Old Road, Prestwich, NN9",
      address_line_1: "15 Bury Old Road",
      town: "Prestwich",
      postcode: "NN9",
      details: "3 beds • 4 baths • Semi-Detached",
      description: "A beautifully updated semi-detached family residence situated in a high-demand location with extensive outdoor entertaining areas.",
      status: "Semi-Detached",
      listing_type: "sale",
      property_type: "semi-detached",
      bedrooms: 3,
      bathrooms: 4,
      floor_area_sqm: 135,
      added_date: "27/05/2026",
      agent_name: "Agent Detail Road",
      agent_phone: "01536 907505",
      images: [
        { url: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=800&q=80", position: 0 },
        { url: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=400&q=80", position: 1 },
        { url: "https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=400&q=80", position: 2 }
      ]
    }
  ];

  const filteredProperties = useMemo(() => {
    return rawProperties.filter((property) => {
      if (paramListingType && property.listing_type !== paramListingType) return false;
      if (paramLocation && !property.title.toLowerCase().includes(paramLocation.toLowerCase())) return false;
      if (paramTypes.length > 0 && !paramTypes.includes(property.property_type)) return false;
      if (paramMinPrice !== null && property.price < paramMinPrice) return false;
      if (paramMaxPrice !== null && property.price > paramMaxPrice) return false;
      if (paramMinBeds !== null && property.bedrooms < paramMinBeds) return false;
      if (paramMaxBeds !== null && property.bedrooms > paramMaxBeds) return false;
      return true;
    });
  }, [paramListingType, paramLocation, paramTypes, paramMinPrice, paramMaxPrice, paramMinBeds, paramMaxBeds]);

  return (
    <div className="flex h-screen flex-col bg-slate-100 overflow-hidden font-sans">
      <PublicNav />

      {/* Top Controls Header */}
      <div className="border-b border-slate-200 bg-white px-6 py-3 z-10 text-slate-800 text-sm shadow-sm shrink-0">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <FilterPanel resultCount={filteredProperties.length} />
            <nav className="text-xs text-slate-500 flex items-center gap-1 font-medium">
              <span>&gt;</span>
              <span className="text-slate-900 font-semibold">Properties for Sale</span>
            </nav>
          </div>

          {/* View Switching Toggle */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button 
              onClick={() => setViewMode('list')} 
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition ${
                viewMode === 'list' ? 'bg-[#124E50] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button 
              onClick={() => setViewMode('split')} 
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition ${
                viewMode === 'split' ? 'bg-[#124E50] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Split
            </button>
            <button 
              onClick={() => setViewMode('map')} 
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition ${
                viewMode === 'map' ? 'bg-[#124E50] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" /> Map
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic View Layout Canvas Wrapper */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Properties Feed Column */}
        {viewMode !== 'map' && (
          <div className={`h-full overflow-y-auto p-6 space-y-6 ${
            viewMode === 'list' ? 'w-full max-w-6xl mx-auto' : 'w-full md:w-5/12 lg:w-[45%] border-r border-slate-200 bg-slate-50/50'
          }`}>
            
            <div>
              <h1 className="text-2xl font-black text-slate-900">Properties for Sale</h1>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                {filteredProperties.length} premium properties found
              </p>
            </div>

            {filteredProperties.length > 0 ? (
              filteredProperties.map((property) => (
                <div 
                  key={property.id} 
                  onMouseEnter={() => setSelectedProperty(Number(property.id))}
                  onMouseLeave={() => setSelectedProperty(null)}
                  className={`bg-white rounded-2xl border transition shadow-sm overflow-hidden flex ${
                    viewMode === 'split' ? 'flex-col' : 'flex-col md:flex-row'
                  } ${selectedProperty === Number(property.id) ? 'border-teal-600 ring-1 ring-teal-600/10 shadow-md' : 'border-slate-200'}`}
                >
                  {/* Left Image Gallery Stack */}
                  <div className={`flex flex-col shrink-0 ${viewMode === 'split' ? 'w-full' : 'w-full md:w-[420px]'}`}>
                    <div className="relative h-60 flex">
                      <div className="w-2/3 h-full relative border-r border-white">
                        <img 
                          src={property.images[0].url} 
                          alt={property.title} 
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-3 left-3 bg-slate-900/80 text-white text-[11px] font-bold px-2 py-1 rounded flex items-center gap-1">
                          <Camera className="h-3 w-3" /> 1/20
                        </span>
                      </div>
                      <div className="w-1/3 h-full flex flex-col">
                        <img src={property.images[1].url} alt="" className="h-1/2 w-full object-cover border-b border-white" />
                        <img src={property.images[2].url} alt="" className="h-1/2 w-full object-cover" />
                      </div>
                    </div>

                    <div className="bg-[#0D7A5F] text-white px-4 py-3 flex items-center justify-between">
                      <div>
                        <span className="text-lg font-bold block">{property.display_price}</span>
                        <span className="text-[10px] text-emerald-100 uppercase tracking-wide font-semibold">{property.subtitle}</span>
                      </div>
                      <span className="text-xs font-bold uppercase tracking-wide bg-emerald-800/60 px-2.5 py-1 rounded">
                        {property.tag}
                      </span>
                    </div>
                  </div>

                  {/* Right Detail Pane */}
                  <div className="flex-1 p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-4">
                        <h2 className="text-lg font-bold text-slate-900">{property.title}</h2>
                        <button className="text-slate-400 hover:text-slate-600 transition">
                          <X className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-slate-600 font-semibold mt-1">
                        <span>{property.status}</span>
                        <span className="flex items-center gap-1"><Bed className="h-4 w-4" /> {property.bedrooms}</span>
                        <span className="flex items-center gap-1"><Bath className="h-4 w-4" /> {property.bathrooms}</span>
                      </div>

                      <p className="text-xs text-slate-500 mt-3 leading-relaxed line-clamp-3">
                        {property.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-[11px] text-slate-400 font-medium">
                          Added on {property.added_date} by {property.agent_name}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="bg-[#0F2937] text-white font-bold text-[10px] px-2 py-1 rounded">
                            {property.agent_name}
                          </div>
                          <span className="text-xs font-bold text-slate-700">{property.agent_phone}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-bold text-slate-700">
                        <CompareButton property={property} />
                        <button className="flex items-center gap-1.5 border border-slate-200 rounded px-2.5 py-1.5 hover:bg-slate-50 transition">
                          <Mail className="h-4 w-4" /> Contact
                        </button>
                        <button className="flex items-center gap-1.5 border border-slate-200 rounded px-2.5 py-1.5 hover:bg-slate-50 text-slate-700 hover:text-red-500 transition">
                          <Heart className="h-4 w-4" /> Save
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <p className="text-sm font-semibold text-slate-500">No properties match your filter selection.</p>
              </div>
            )}

          </div>
        )}

        {/* Map View */}
        {viewMode !== 'list' && (
          <div className={`h-full relative bg-slate-200/60 ${
            viewMode === 'map' ? 'w-full' : 'hidden md:block md:w-7/12 lg:w-[55%]'
          }`}>
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-4">
              <div className="w-5/6 h-5/6 border-2 border-emerald-600/60 bg-emerald-600/5 rounded-[48px] border-dashed shadow-inner" />
            </div>

            <div className="absolute inset-0 w-full h-full">
              {filteredProperties.map((prop, idx) => {
                const positions = [
                  'top-[35%] right-[25%]',
                  'top-[55%] left-[35%]'
                ];
                return (
                  <button
                    key={prop.id}
                    className={`absolute ${positions[idx % positions.length]} px-3 py-1.5 rounded-md font-black text-xs shadow-md transition transform hover:scale-105 ${
                      selectedProperty === Number(prop.id)
                        ? 'bg-[#0D7A5F] text-white ring-4 ring-emerald-500/20 scale-105 z-20'
                        : 'bg-white text-slate-900 border border-slate-300 z-10'
                    }`}
                  >
                    {prop.display_price}
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </div>

      <CompareBarWrapper />
    </div>
  );
}