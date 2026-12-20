'use client';

import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useCallback, useMemo } from 'react';

const MAX_COMPARE = 4;

export function useCompareSelection() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const selectedIds = useMemo(() => {
    const raw = searchParams.get('compare');
    if (!raw) return [];
    return raw.split(',').filter(Boolean);
  }, [searchParams]);

  const isSelected = useCallback(
    (id: string) => selectedIds.includes(id),
    [selectedIds],
  );

  const isFull = selectedIds.length >= MAX_COMPARE;

  const toggle = useCallback(
    (id: string) => {
      const current = searchParams.get('compare');
      const currentIds = current ? current.split(',').filter(Boolean) : [];

      let newIds: string[];
      if (currentIds.includes(id)) {
        newIds = currentIds.filter((x) => x !== id);
      } else {
        if (currentIds.length >= MAX_COMPARE) return;
        newIds = [...currentIds, id];
      }

      const params = new URLSearchParams(searchParams.toString());
      if (newIds.length > 0) {
        params.set('compare', newIds.join(','));
      } else {
        params.delete('compare');
      }
      const qs = params.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  const remove = useCallback(
    (id: string) => {
      const current = searchParams.get('compare');
      const currentIds = current ? current.split(',').filter(Boolean) : [];
      const newIds = currentIds.filter((x) => x !== id);
      const params = new URLSearchParams(searchParams.toString());
      if (newIds.length > 0) {
        params.set('compare', newIds.join(','));
      } else {
        params.delete('compare');
      }
      const qs = params.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  const clear = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('compare');
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
  }, [searchParams, router, pathname]);

  return {
    selectedIds,
    isSelected,
    isFull,
    toggle,
    remove,
    clear,
    max: MAX_COMPARE,
  };
}
