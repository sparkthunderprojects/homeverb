'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

const MAX_COMPARE = 4;
const STORAGE_KEY = 'homeverb_compare_ids';

interface CompareContextValue {
  selectedIds: string[];
  isSelected: (id: string) => boolean;
  isFull: boolean;
  toggle: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
  max: number;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Initial Sync from URL or LocalStorage
  useEffect(() => {
    const urlIds = searchParams.get('ids');
    if (urlIds) {
      const parsed = urlIds.split(',').filter(Boolean).slice(0, MAX_COMPARE);
      setSelectedIds(parsed);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      return;
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setSelectedIds(JSON.parse(stored));
      }
    } catch {
      // Ignore JSON parse errors
    }
  }, [searchParams]);

  const updateIds = useCallback(
    (newIds: string[]) => {
      const limitedIds = newIds.slice(0, MAX_COMPARE);
      setSelectedIds(limitedIds);

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(limitedIds));
      } catch {
        // Ignore storage errors
      }

      // Update URL search params in-place
      const params = new URLSearchParams(searchParams ? searchParams.toString() : '');
      if (limitedIds.length > 0) {
        params.set('ids', limitedIds.join(','));
      } else {
        params.delete('ids');
      }

      const qs = params.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
    },
    [searchParams, router, pathname]
  );

  const isSelected = useCallback(
    (id: string) => selectedIds.includes(String(id)),
    [selectedIds]
  );

  const isFull = selectedIds.length >= MAX_COMPARE;

  const toggle = useCallback(
    (id: string) => {
      const strId = String(id);
      if (selectedIds.includes(strId)) {
        updateIds(selectedIds.filter((x) => x !== strId));
      } else if (selectedIds.length < MAX_COMPARE) {
        updateIds([...selectedIds, strId]);
      }
    },
    [selectedIds, updateIds]
  );

  const remove = useCallback(
    (id: string) => {
      const strId = String(id);
      updateIds(selectedIds.filter((x) => x !== strId));
    },
    [selectedIds, updateIds]
  );

  const clear = useCallback(() => {
    updateIds([]);
  }, [updateIds]);

  const value = useMemo(
    () => ({
      selectedIds,
      isSelected,
      isFull,
      toggle,
      remove,
      clear,
      max: MAX_COMPARE,
    }),
    [selectedIds, isSelected, isFull, toggle, remove, clear]
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);

  if (!ctx) {
    throw new Error('useCompare must be used within a CompareProvider');
  }

  return ctx;
}