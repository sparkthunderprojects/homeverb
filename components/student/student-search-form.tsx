import { WITHIN_OPTIONS, monthOptions } from '@/lib/student';

export type UniOption = { slug: string; name: string };
const box = 'h-12 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15';
const lab = 'block text-left text-xs font-semibold text-slate-600';

/** A plain GET form, so it works without JavaScript and is easy to reuse on Roomverb. */
export function StudentSearchForm({ unis, mode, values = {} }: { unis: UniOption[]; mode: string; values?: Record<string, string> }) {
  return (
    <form action="/student/properties" className="grid gap-2 rounded-xl bg-white p-3 text-left sm:grid-cols-2 lg:grid-cols-[minmax(0,2.2fr)_1.2fr_1fr_1.2fr_auto]">
      <input type="hidden" name="mode" value={mode} />
      <label className={lab}>University
        <select name="university" defaultValue={values.university || ''} className={`${box} mt-1`}>
          <option value="">Any university</option>
          {unis.map((u) => <option key={u.slug} value={u.slug}>{u.name}</option>)}
        </select>
      </label>
      <label className={lab}>Within
        <select name="within" defaultValue={values.within || 'bike-25'} className={`${box} mt-1`}>
          {WITHIN_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
      <label className={lab}>Max per person per week
        <select name="max_pw" defaultValue={values.max_pw || ''} className={`${box} mt-1`}>
          <option value="">No limit</option>
          {[100, 120, 140, 160, 180, 200, 250].map((n) => <option key={n} value={n}>£{n}</option>)}
        </select>
      </label>
      <label className={lab}>Starting
        <select name="start" defaultValue={values.start || ''} className={`${box} mt-1`}>
          <option value="">Any time</option>
          {monthOptions().map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
      </label>
      <button className="h-12 self-end rounded-lg bg-[#124E50] px-8 text-sm font-semibold text-white hover:opacity-90">Search</button>
      <fieldset className="flex flex-wrap gap-x-5 gap-y-2 pt-1 sm:col-span-2 lg:col-span-5">
        <legend className="sr-only">Extras</legend>
        {[['bills', 'Bills included', values.bills], ['ensuite', 'En-suite', values.ensuite], ['no_guarantor', 'No guarantor needed', values.no_guarantor], ['intl', 'International students welcome', values.intl]].map(([n, l, v]) => (
          <label key={n} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" name={n} value="1" defaultChecked={v === '1'} className="h-4 w-4 accent-teal-700" />{l}</label>
        ))}
      </fieldset>
    </form>
  );
}
