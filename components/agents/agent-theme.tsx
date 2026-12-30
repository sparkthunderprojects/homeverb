'use client';

import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

const KEY = 'hv_agent_theme';
const LOOK = 'hv_agent_look';
function applyLook() {
  let on = false;
  try { on = localStorage.getItem(LOOK) === 'new'; } catch {}
  if (on) document.documentElement.setAttribute('data-agent-look', 'new');
  else document.documentElement.removeAttribute('data-agent-look');
}
type Mode = 'light' | 'dark' | 'system';

function read(): Mode {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system'; } catch { return 'system'; }
}
function apply(m: Mode) {
  const dark = m === 'dark' || (m === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  if (dark) document.documentElement.setAttribute('data-agent-theme', 'dark');
  else document.documentElement.removeAttribute('data-agent-theme');
}

/** Wraps the agent area. The dark theme is switched on only while an agent page is open. */
export function AgentScope({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    apply(read());
    applyLook();
    const onLook = () => applyLook();
    window.addEventListener('hv-agent-look', onLook);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply(read());
    const onTheme = () => apply(read());
    mq.addEventListener('change', onChange);
    window.addEventListener('hv-agent-theme', onTheme);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('hv-agent-theme', onTheme);
      window.removeEventListener('hv-agent-look', onLook);
      document.documentElement.removeAttribute('data-agent-look');
      document.documentElement.removeAttribute('data-agent-theme');
    };
  }, []);
  return <div className="agent-scope">{children}</div>;
}

export function ThemeToggle() {
  const [m, setM] = useState<Mode>('system');
  useEffect(() => { setM(read()); }, []);
  const set = (v: Mode) => {
    setM(v);
    try { localStorage.setItem(KEY, v); } catch {}
    window.dispatchEvent(new Event('hv-agent-theme'));
  };
  const opts: [Mode, typeof Sun, string][] = [['light', Sun, 'Light'], ['dark', Moon, 'Dark'], ['system', Monitor, 'Match my device']];
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Colour theme">
      {opts.map(([k, Icon, l]) => (
        <button key={k} type="button" onClick={() => set(k)} aria-pressed={m === k} aria-label={l} title={l} className={`rounded-md p-1.5 ${m === k ? 'bg-[#124E50] text-white' : 'text-slate-500 hover:text-slate-900'}`}>
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  );
}

/** Opt-in switch for the new look. Off by default; remembered in this browser only. */
export function LookToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => { try { setOn(localStorage.getItem(LOOK) === 'new'); } catch {} }, []);
  const flip = () => {
    const v = !on;
    setOn(v);
    try { localStorage.setItem(LOOK, v ? 'new' : 'old'); } catch {}
    window.dispatchEvent(new Event('hv-agent-look'));
  };
  return (
    <button type="button" onClick={flip} aria-pressed={on} title="Switch between the classic and new look" className="hv-look-toggle rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900">
      {on ? 'Classic look' : 'New look'}
    </button>
  );
}
