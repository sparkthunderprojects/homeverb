'use client';

import { useEffect, useRef } from 'react';
import { BANK_HOLIDAYS, HOUR_PX, addDays, dateKey, fmtTime, layoutLanes, mins, sameDay, startOfDay, type CalItem, type CalTask, type TravelHop } from '@/lib/agent-calendar';

export const PERSON_COLOURS = ['#0F6B66', '#C2851A', '#5B5BD6', '#B3361F', '#2F6B3A', '#7A3E9D', '#1D6FA5', '#8A5A00'];
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('') || '?';

export type PersonMap = Map<string, { name: string; colour: string }>;

function look(it: CalItem, past: boolean): { style: React.CSSProperties; ink: string; unconfirmed: boolean } {
  let style: React.CSSProperties; let ink: string; let unconfirmed = false;
  if (it.kind === 'viewing') {
    if (it.status === 'requested') {
      unconfirmed = true; ink = '#14504C';
      style = { background: 'repeating-linear-gradient(135deg,#fff 0 5px,#E4F1EF 5px 10px)', color: ink, border: '1.5px dashed #1F6F6A' };
    } else { ink = '#fff'; style = { background: '#1F6F6A', color: ink }; }
  } else if (it.kind === 'valuation') { ink = '#2B1D05'; style = { background: '#E8B04A', color: ink }; }
  else { ink = '#27323A'; style = { background: '#E9ECEE', color: ink, border: '1px solid #C5CCD0' }; }
  if (past || it.status === 'done' || it.status === 'no_show') style = { ...style, opacity: 0.62 };
  return { style, ink, unconfirmed };
}

export const itemLabel = (it: CalItem) => it.title;

type Common = {
  people: PersonMap;
  clashes: Set<string>;
  now: Date;
  selectedId: string | null;
  onSelect: (it: CalItem, rect: DOMRect) => void;
};

function Card({ it, people, clash, now, selected, onSelect, top, height, lane, lanes }: { it: CalItem; clash: boolean; selected: boolean; top: number; height: number; lane: number; lanes: number } & Pick<Common, 'people' | 'now' | 'onSelect'>) {
  const l = look(it, it.end < now);
  const one = height <= 30;
  const who = it.assignedTo ? people.get(it.assignedTo) : null;
  const check = it.kind !== 'viewing' || it.status === 'requested' ? null : (
    <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden><path d="M2.5 6.4l2.3 2.3 4.7-5" fill="none" stroke={l.ink} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );
  return (
    <div
      role="button" tabIndex={0} data-cal-id={it.id}
      onClick={(e) => { e.stopPropagation(); onSelect(it, e.currentTarget.getBoundingClientRect()); }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(it, e.currentTarget.getBoundingClientRect()); } }}
      className="absolute cursor-pointer overflow-hidden rounded-[3px] px-[7px] py-[3px] text-left leading-tight outline-none focus-visible:ring-2 focus-visible:ring-[var(--ag-action)]"
      style={{
        top, height, left: `calc(${(lane / lanes) * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)`, ...l.style,
        boxShadow: selected ? '0 0 0 2px var(--ag-ink), 0 10px 24px rgba(0,0,0,.25)' : clash ? '0 0 0 2px #C0392B' : undefined, zIndex: selected ? 6 : 2,
      }}
    >
      {one ? (
        <div className="flex items-center gap-1.5 whitespace-nowrap text-[12px]">
          <b className="truncate font-semibold">{itemLabel(it)}</b>
          <span className="shrink-0 text-[11px] opacity-80">{fmtTime(it.start)}</span>
          <span className="ml-auto shrink-0">{check}</span>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-1 text-[12px]"><b className="truncate font-semibold">{itemLabel(it)}</b>{check}</div>
          <div className="text-[11px] opacity-85">{fmtTime(it.start)}{height > 40 ? ` to ${fmtTime(it.end)}` : ''}</div>
          {height >= 56 && (it.address || who) && (
            <div className="mt-0.5 flex items-center gap-1 text-[10.5px] opacity-90">
              {who && <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white text-[9px] font-bold" style={{ color: who.colour }}>{initials(who.name)}</span>}
              <span className="truncate">{it.address}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function TimeGrid({
  days, items, tasks, startHour, endHour, hops, onSlot, onOpenTasks, ...c
}: {
  days: Date[]; items: CalItem[]; tasks: CalTask[]; startHour: number; endHour: number; hops: TravelHop[];
  onSlot: (d: Date) => void; onOpenTasks: () => void;
} & Common) {
  const scroller = useRef<HTMLDivElement>(null);
  const total = (endHour - startHour) * HOUR_PX;
  const cols = `48px repeat(${days.length}, minmax(0, 1fr))`;
  const px = (d: Date) => ((d.getHours() * 60 + d.getMinutes()) / 60 - startHour) * HOUR_PX;
  const hopTo = new Map(hops.map((h) => [h.toId, h]));
  const byId = new Map(items.map((i) => [i.id, i]));

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const target = sameDay(days[0], c.now) || days.some((d) => sameDay(d, c.now)) ? Math.max(0, px(c.now) - 140) : Math.max(0, (8 - startHour) * HOUR_PX - 12);
    el.scrollTop = target;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days[0]?.getTime(), days.length]);

  const timed = items.filter((i) => !i.allDay);
  const allDay = items.filter((i) => i.allDay);
  const nowTop = px(c.now);
  const hasToday = days.some((d) => sameDay(d, c.now));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid border-b border-[var(--ag-rule)]" style={{ gridTemplateColumns: cols }}>
        <div />
        {days.map((d) => {
          const today = sameDay(d, c.now);
          const hol = BANK_HOLIDAYS[dateKey(d)];
          return (
            <div key={d.getTime()} className="flex min-w-0 items-baseline gap-1.5 border-l border-[var(--ag-rule)] px-2 py-1.5">
              <span className={`text-xs ${today ? 'font-bold text-[var(--ag-action)]' : 'text-[var(--ag-muted)]'}`}>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
              <b className={`text-base tracking-tight ${today ? 'rounded-md bg-[var(--ag-action)] px-1.5 text-[var(--ag-on-action)]' : ''}`}>{d.getDate()}</b>
              {hol ? <span className="sr-only">{hol}</span> : null}
            </div>
          );
        })}
      </div>
      <div className="grid border-b border-[var(--ag-rule)]" style={{ gridTemplateColumns: cols, minHeight: 26 }}>
        <div className="pr-1.5 pt-1.5 text-right text-[10px] text-[var(--ag-faint)]">All day</div>
        {days.map((d) => {
          const k = dateKey(d);
          const hol = BANK_HOLIDAYS[k];
          const ad = allDay.filter((i) => dateKey(i.start) === k);
          const due = tasks.filter((t) => t.due_date === k).length;
          return (
            <div key={k} className="min-w-0 space-y-0.5 border-l border-[var(--ag-rule)] p-[3px]">
              {hol && <div className="truncate rounded-[3px] bg-[#EEE9F8] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#4B3A8C]" title={hol}>{hol}</div>}
              {ad.map((i) => (
                <div key={i.id} role="button" tabIndex={0} data-cal-id={i.id} onClick={(e) => c.onSelect(i, e.currentTarget.getBoundingClientRect())} className="cursor-pointer truncate rounded-[3px] border border-[#C5CCD0] bg-[#E9ECEE] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#27323A]">{i.title}</div>
              ))}
              {due > 0 && <button type="button" onClick={onOpenTasks} className="block w-full truncate rounded-[3px] border border-[var(--ag-rule)] px-1.5 py-0.5 text-left text-[10.5px] text-[var(--ag-muted)] hover:bg-[var(--ag-wash)]">{due} {due === 1 ? 'task' : 'tasks'} due</button>}
            </div>
          );
        })}
      </div>
      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="relative grid" style={{ gridTemplateColumns: cols, height: total }}>
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: 'linear-gradient(to bottom, var(--ag-rule) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--ag-rule) 45%, transparent) 1px, transparent 1px)',
              backgroundSize: `100% ${HOUR_PX}px, 100% ${HOUR_PX}px`, backgroundPosition: `0 0, 0 ${HOUR_PX / 2}px`,
            }}
          />
          <div className="relative">
            {Array.from({ length: endHour - startHour }, (_, i) => i).filter((i) => i > 0).map((i) => (
              <div key={i} className="absolute right-1.5 -translate-y-2 text-[11px] text-[var(--ag-faint)]" style={{ top: i * HOUR_PX, display: hasToday && Math.abs(i * HOUR_PX - nowTop) < 14 ? 'none' : undefined }}>{String(startHour + i).padStart(2, '0')}:00</div>
            ))}
            {hasToday && nowTop > 0 && nowTop < total && (
              <div className="absolute right-0.5 z-10 -translate-y-1/2 rounded bg-[#D13B2A] px-1 py-0.5 text-[10px] font-bold text-white" style={{ top: nowTop }}>{fmtTime(c.now)}</div>
            )}
          </div>
          {days.map((d) => {
            const k = dateKey(d);
            const dayItems = timed.filter((i) => dateKey(i.start) === k);
            const lanes = layoutLanes(dayItems);
            const hol = !!BANK_HOLIDAYS[k];
            const weekend = d.getDay() === 0 || d.getDay() === 6;
            return (
              <div
                key={k}
                className="relative min-w-0 border-l border-[var(--ag-rule)]"
                style={hol ? { background: 'repeating-linear-gradient(135deg, rgba(0,0,0,.035) 0 8px, rgba(0,0,0,.06) 8px 9px)' } : weekend ? { background: 'rgba(0,0,0,.02)' } : undefined}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const m = Math.round((((e.clientY - r.top) / HOUR_PX + startHour) * 60) / 15) * 15;
                  onSlot(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m));
                }}
              >
                <div className="pointer-events-none absolute inset-x-0 top-0 bg-black/[0.03]" style={{ height: Math.max(0, Math.min(total, (9 - startHour) * HOUR_PX)) }} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/[0.03]" style={{ top: Math.max(0, Math.min(total, (17.5 - startHour) * HOUR_PX)) }} />
                {dayItems.map((it) => {
                  const top = Math.max(0, px(it.start));
                  const height = Math.max(20, Math.min(total, px(it.end)) - top - 2);
                  const ln = lanes.get(it.id) || { lane: 0, lanes: 1 };
                  return <Card key={it.id} it={it} people={c.people} clash={c.clashes.has(it.id)} now={c.now} selected={c.selectedId === it.id} onSelect={c.onSelect} top={top} height={height} lane={ln.lane} lanes={ln.lanes} />;
                })}
                {dayItems.map((it) => {
                  const h = hopTo.get(it.id);
                  const from = h && byId.get(h.fromId);
                  if (!h || !from || dateKey(from.start) !== k) return null;
                  const gapPx = (h.gap / 60) * HOUR_PX;
                  const tight = h.minutes > h.gap;
                  return (
                    <div key={`h-${it.id}`} className="pointer-events-none absolute inset-x-0 z-[4] flex justify-center" style={{ top: Math.max(0, px(from.end) + Math.max(0, (gapPx - 14) / 2)), height: 14 }}>
                      <span className={`rounded-full border px-1.5 text-[9.5px] font-semibold leading-[12px] ${tight ? 'border-[#C0392B] bg-[#FBE6E2] text-[#9a2a1c]' : 'border-[var(--ag-rule)] bg-[var(--ag-field)] text-[var(--ag-muted)]'}`} title="Estimated drive time from the last stop, from the distance between the two addresses">~{h.minutes} min{tight ? ' · tight' : ''}</span>
                    </div>
                  );
                })}
                {sameDay(d, c.now) && nowTop >= 0 && nowTop <= total && (
                  <div className="pointer-events-none absolute inset-x-0 z-[5] h-[2px] bg-[#D13B2A]" style={{ top: nowTop }}>
                    <span className="absolute -left-[5px] -top-[4px] h-2.5 w-2.5 rounded-full bg-[#D13B2A]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MonthGrid({ anchor, days, items, now, onDay, onSelect, people }: { anchor: Date; days: Date[]; items: CalItem[]; now: Date; onDay: (d: Date) => void; onSelect: Common['onSelect']; people: PersonMap }) {
  const rows = days.length / 7;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid grid-cols-7 border-b border-[var(--ag-rule)] text-xs text-[var(--ag-muted)]">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="px-2 py-1.5">{d}</div>)}
      </div>
      <div className="grid min-h-0 flex-1" style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
        {days.map((d) => {
          const k = dateKey(d);
          const list = items.filter((i) => dateKey(i.start) === k).sort((a, b) => a.start.getTime() - b.start.getTime());
          const hol = BANK_HOLIDAYS[k];
          const other = d.getMonth() !== anchor.getMonth();
          const today = sameDay(d, now);
          return (
            <div key={k} onClick={() => onDay(d)} className={`min-w-0 cursor-pointer overflow-hidden border-b border-l border-[var(--ag-rule)] p-1 ${other ? 'bg-black/[0.025]' : ''}`}>
              <div className="flex items-center gap-1 px-0.5">
                <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs ${today ? 'bg-[var(--ag-action)] font-bold text-[var(--ag-on-action)]' : other ? 'text-[var(--ag-faint)]' : 'font-semibold'}`}>{d.getDate()}</span>
                {hol && <span className="truncate text-[10px] font-semibold text-[#4B3A8C]">{hol}</span>}
              </div>
              <div className="mt-0.5 space-y-px">
                {list.slice(0, 4).map((i) => {
                  const l = look(i, i.end < now);
                  return (
                    <div key={i.id} role="button" tabIndex={0} data-cal-id={i.id} onClick={(e) => { e.stopPropagation(); onSelect(i, e.currentTarget.getBoundingClientRect()); }} className="truncate rounded-[3px] px-1.5 py-px text-[11px] font-medium" style={l.style}>
                      {i.allDay ? '' : `${fmtTime(i.start)} `}{i.title}
                    </div>
                  );
                })}
                {list.length > 4 && <div className="px-1 text-[11px] text-[var(--ag-muted)]">+{list.length - 4} more</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const monthDays = (anchor: Date) => {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const start = addDays(startOfDay(first), -((first.getDay() + 6) % 7));
  const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const weeks = Math.ceil((mins(start, startOfDay(last)) / 1440 + 1) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
};
