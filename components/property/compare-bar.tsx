'use client';

import { useCompare } from '@/components/property/compare-provider';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useEffect, useState } from 'react';
import { X, Scale, Trash2 } from 'lucide-react';
import Link from 'next/link';

interface ThumbData {
  id: string;
  url: string | null;
  title: string | null;
}

const MOCK_THUMBS: Record<string, ThumbData> = {
  '1': { id: '1', url: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7', title: '3 bed semi-detached house' },
  '2': { id: '2', url: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be', title: '3 bed semi-detached family home' },
};

export function CompareBar() {
  const { selectedIds, remove, clear, max } = useCompare();
  const [thumbnails, setThumbnails] = useState<Record<string, ThumbData>>({});
  const [isHidden, setIsHidden] = useState(false);

  const supabase = createSupabaseBrowserClient();

  useEffect(() => {
    if (selectedIds.length === 0) {
      setThumbnails({});
      setIsHidden(false);
      return;
    }

    let cancelled = false;

    (async () => {
      const { data } = await supabase
        .from('properties')
        .select('id, title, property_images!left (url, position)')
        .in('id', selectedIds);

      if (cancelled) return;

      const map: Record<string, ThumbData> = {};

      if (data && data.length > 0) {
        for (const property of data) {
          const images =
            (property.property_images as {
              url: string;
              position: number;
            }[] || [])
              .slice()
              .sort((a, b) => a.position - b.position);

          map[property.id] = {
            id: property.id,
            url: images[0]?.url || null,
            title: property.title,
          };
        }
      }

      // Fallback for mock IDs not present in Supabase
      selectedIds.forEach((id) => {
        if (!map[id] && MOCK_THUMBS[id]) {
          map[id] = MOCK_THUMBS[id];
        }
      });

      setThumbnails(map);
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedIds, supabase]);

  if (selectedIds.length === 0) {
    return null;
  }

  // FIXED: Changed query parameter from 'compare' to 'ids'
  const compareUrl = `/compare?ids=${selectedIds.join(',')}`;

  if (isHidden) {
    return (
      <button
        type="button"
        onClick={() => setIsHidden(false)}
        className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-xl ring-1 ring-slate-200 transition hover:bg-slate-50"
        aria-label="Show comparison tray"
      >
        <Scale className="h-4 w-4 text-teal-600" />
        Compare <span className="text-teal-600">({selectedIds.length}/{max})</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white shadow-2xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          <div className="flex shrink-0 items-center gap-1.5">
            <Scale className="h-5 w-5 text-teal-600" />
            <span className="text-sm font-semibold text-slate-900">
              Compare <span className="text-teal-600">({selectedIds.length}/{max})</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {selectedIds.map((id) => {
              const thumb = thumbnails[id];

              return (
                <div
                  key={id}
                  className="group relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                >
                  {thumb?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumb.url}
                      alt={thumb.title || 'Property'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-300">
                      <Scale className="h-4 w-4" />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => remove(id)}
                    className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center rounded-bl-lg rounded-tr-lg bg-black/60 text-white opacity-0 transition group-hover:opacity-100"
                    aria-label="Remove from comparison"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={clear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline">Clear All</span>
          </button>

          <Link
            href={compareUrl}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            <Scale className="h-4 w-4" />
            Compare Now
          </Link>

          <button
            type="button"
            onClick={() => setIsHidden(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
            aria-label="Hide comparison tray"
            title="Hide comparison tray"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}