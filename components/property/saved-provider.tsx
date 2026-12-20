'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Heart } from 'lucide-react';

const SAVED_KEY = 'hv_saved';
const RECENT_KEY = 'hv_recent';

export type DrawerTab = 'saved' | 'recent';

type Ctx = {
  drawer: DrawerTab | null;
  openDrawer: (tab: DrawerTab) => void;
  closeDrawer: () => void;
  clearRecent: () => void;
  saved: string[];
  recent: string[];
  isSaved: (id: string) => boolean;
  toggle: (id: string) => void;
  addRecent: (id: string) => void;
};

const SavedContext = createContext<Ctx | null>(null);

function read(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function write(key: string, v: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
}

export function SavedProvider({ children }: { children: React.ReactNode }) {
  const [saved, setSaved] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [drawer, setDrawer] = useState<DrawerTab | null>(null);
  const openDrawer = useCallback((t: DrawerTab) => setDrawer(t), []);
  const closeDrawer = useCallback(() => setDrawer(null), []);
  const clearRecent = useCallback(() => {
    write(RECENT_KEY, []);
    setRecent([]);
  }, []);

  useEffect(() => {
    setSaved(read(SAVED_KEY));
    setRecent(read(RECENT_KEY));
    const onStorage = () => {
      setSaved(read(SAVED_KEY));
      setRecent(read(RECENT_KEY));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggle = useCallback((id: string) => {
    setSaved((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      write(SAVED_KEY, next);
      return next;
    });
  }, []);

  const addRecent = useCallback((id: string) => {
    setRecent((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 12);
      write(RECENT_KEY, next);
      return next;
    });
  }, []);

  const value = useMemo<Ctx>(
    () => ({ saved, recent, isSaved: (id) => saved.includes(id), toggle, addRecent, drawer, openDrawer, closeDrawer, clearRecent }),
    [saved, recent, toggle, addRecent, drawer, openDrawer, closeDrawer, clearRecent],
  );
  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useSaved() {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error('useSaved must be used inside SavedProvider');
  return ctx;
}

export function SaveButton({
  id,
  className = '',
  withLabel = false,
}: {
  id: string;
  className?: string;
  withLabel?: boolean;
}) {
  const { isSaved, toggle } = useSaved();
  const on = isSaved(id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? 'Remove from saved' : 'Save property'}
      title={on ? 'Remove from saved' : 'Save property'}
      onClick={(e) => {
        e.stopPropagation();
        toggle(id);
      }}
      className={className || 'flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-300 hover:text-red-500'}
    >
      <Heart className={`h-4 w-4 ${on ? 'fill-red-500 text-red-500' : ''}`} />
      {withLabel && <span className="ml-1.5 text-sm font-medium">{on ? 'Saved' : 'Save'}</span>}
    </button>
  );
}

export function TrackView({ id }: { id: string }) {
  const { addRecent } = useSaved();
  useEffect(() => {
    addRecent(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return null;
}
