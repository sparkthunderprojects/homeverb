'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type Control = { key: string; label: string; help?: string; kind: 'switch' | 'text' | 'number' | 'area' | 'select'; value: string; placeholder?: string; options?: { value: string; label: string }[] };

/** Saves admin settings one by one through admin_set_control (admins only). */
export function ControlForm({ controls }: { controls: Control[] }) {
  const [vals, setVals] = useState(Object.fromEntries(controls.map((c) => [c.key, c.value])));
  const [msg, setMsg] = useState<Record<string, string>>({});
  const save = async (key: string, value: string) => {
    setMsg((m) => ({ ...m, [key]: 'Saving...' }));
    const { error } = await createSupabaseBrowserClient().rpc('admin_set_control', { p_key: key, p_value: value });
    setMsg((m) => ({ ...m, [key]: error ? 'Could not save.' : 'Saved.' }));
  };
  return (
    <div className="space-y-4">
      {controls.map((c) => (
        <div key={c.key}>
          <label className="block text-sm font-semibold text-slate-800">{c.label}</label>
          {c.help && <p className="text-xs text-slate-500">{c.help}</p>}
          <div className="mt-1 flex flex-wrap items-start gap-2">
            {c.kind === 'select' ? (
              <select value={vals[c.key]} onChange={(e) => { setVals((v) => ({ ...v, [c.key]: e.target.value })); save(c.key, e.target.value); }} className="rounded-[3px] border border-slate-300 px-2 py-1.5 text-sm">{(c.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            ) : c.kind === 'switch' ? (
              <select value={vals[c.key]} onChange={(e) => { setVals((v) => ({ ...v, [c.key]: e.target.value })); save(c.key, e.target.value); }} className="rounded-[3px] border border-slate-300 px-2 py-1.5 text-sm"><option value="on">On</option><option value="off">Off</option></select>
            ) : c.kind === 'area' ? (
              <>
                <textarea rows={3} value={vals[c.key]} placeholder={c.placeholder} onChange={(e) => setVals((v) => ({ ...v, [c.key]: e.target.value }))} className="w-full max-w-xl rounded-[3px] border border-slate-300 px-2 py-1.5 text-sm" />
                <button type="button" onClick={() => save(c.key, vals[c.key])} className="border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50">Save</button>
              </>
            ) : (
              <>
                <input type={c.kind === 'number' ? 'number' : 'text'} value={vals[c.key]} placeholder={c.placeholder} onChange={(e) => setVals((v) => ({ ...v, [c.key]: e.target.value }))} className="w-full max-w-sm rounded-[3px] border border-slate-300 px-2 py-1.5 text-sm" />
                <button type="button" onClick={() => save(c.key, vals[c.key])} className="border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50">Save</button>
              </>
            )}
            {msg[c.key] && <span role="status" className="self-center text-xs text-slate-600">{msg[c.key]}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
