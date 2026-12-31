'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/** True when this browser uses the new agent look. Read straight from storage so it is right on the first render. */
export function useNewLook() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = () => { try { setOn(localStorage.getItem('hv_agent_look') === 'new'); } catch { setOn(false); } };
    read();
    window.addEventListener('hv-agent-look', read);
    return () => window.removeEventListener('hv-agent-look', read);
  }, []);
  return on;
}

/** Off-canvas panel that slides in from the right. Esc, the close button or a click outside closes it. */
export function SlideOut({ open, onClose, title, subtitle, badge, children, footer }: { open: boolean; onClose: () => void; title: string; subtitle?: string; badge?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setTimeout(() => panel.current?.focus(), 30);
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [open, onClose]);
  if (!mounted || !open) return null;
  return createPortal(
    <div className="hv-so-root agent-scope" data-agent-look="new">
      <div className="hv-so-backdrop" onClick={onClose} />
      <div className="hv-so" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={panel}>
        <div className="hv-so-hd">
          <div style={{ minWidth: 0 }}>
            <div className="hv-so-title">{title}</div>
            {subtitle && <div className="hv-so-sub">{subtitle}</div>}
            {badge}
          </div>
          <button type="button" className="hv-so-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="hv-so-bd">{children}</div>
        {footer && <div className="hv-so-ft">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
