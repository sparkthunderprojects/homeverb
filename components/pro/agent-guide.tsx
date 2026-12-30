'use client';
import { useState } from 'react';
import Link from 'next/link';

const INK = '#1c1033';
const CORAL = '#ff8a6b';

const SCREENS = [
  { name: 'Live chat', path: 'dashboard/chat', img: '/360/guide/chat.webp', w: 1200, h: 843, alt: 'Live chat inbox with two open chats, a conversation and quick replies', title: 'Chat with buyers while they browse', line: 'Visitors on your agency page and listings can start a chat. You answer from one inbox.', points: ['See which listing the visitor was looking at.', 'Quick replies, and nothing is sent until you press Send.', 'Hand a chat to a colleague, or save it as an enquiry.'] },
  { name: 'Calendar', path: 'dashboard/calendar', img: '/360/guide/calendar.webp', w: 1152, h: 820, alt: 'Week calendar with viewings for the team and a needs attention panel', title: 'One calendar for the whole branch', line: 'Viewings, valuations and tasks for everyone, in day, week, month or agenda view.', points: ['Each colleague has their own colour.', 'Drive times between viewings.', 'Subscribe from your phone’s calendar app.'] },
  { name: 'Enquiries', path: 'dashboard/enquiries', img: '/360/guide/enquiries.webp', w: 1200, h: 843, alt: 'Enquiries list showing buyer details and reply buttons', title: 'Never leave an enquiry waiting', line: 'Every enquiry in one list, so nothing sits unanswered.', points: ['See the buyer’s position and timeframe at a glance.', 'Reply from a saved template, or refer a buyer to a mortgage broker.', 'Assign, remind and add private notes.'] },
  { name: 'Offers', path: 'dashboard/offers', img: '/360/guide/offers.webp', w: 1200, h: 843, alt: 'Offers on one property, ranked, with the highest marked', title: 'Offers, grouped by property', line: 'You see every offer and decide what goes to the seller.', points: ['The highest offer is marked.', 'You decide what goes to the seller. Nothing is accepted on the buyer’s side until you say so.'] },
  { name: 'Sales progression', path: 'dashboard/progression', img: '/360/guide/progression.webp', w: 1200, h: 663, alt: 'Sales progression board with sales by stage', title: 'From accepted offer to completion', line: 'Every sale on one board.', points: ['Every stage from offer accepted to completion.', 'A warning when a sale has stalled.'] },
];

const GROUPS = [
  { title: 'Run your day', line: 'One place to start, and one inbox that shows how long each enquiry has been waiting.', items: [
    ['Today', 'Your starting page: today’s viewings and what needs your attention.'],
    ['Enquiries', 'Every enquiry in one list, with how long it has waited, so nothing sits unanswered.'],
    ['Reply templates', 'Save the replies you send again and again, and reply in a couple of clicks.'],
    ['Calendar', 'Viewings and dated tasks together in one calendar.'],
    ['Tasks', 'Things to do that are not appointments. A task with a date also shows on the calendar.'],
    ['SMS credits', 'Text visitors from the calendar, for example when you are running late.'],
    ['Where enquiries come from', 'See where your enquiries come from.'] ] },
  { title: 'List and keep homes sharp', line: 'Feed your listings in, or add them by hand, then keep each one in good shape.', items: [
    ['Listings', 'Add and edit homes by hand, with photos, prices and status.'],
    ['Property feed', 'Connect a BLM property feed and listings, photos, prices and status changes arrive automatically, without duplicates.'],
    ['Bulk edit', 'Change several homes at once.'],
    ['Listing checks', 'A to-do list that keeps your live homes in good shape.'],
    ['Quiet listings', 'Spot homes that have gone quiet before the seller asks.'],
    ['Open houses', 'Run open houses with a printable sign and a visitor list.'],
    ['Area pack', 'A summary for any postcode.'] ] },
  { title: 'Book and cover viewings', line: 'Book them, plan the day, spread the load and capture what people said.', items: [
    ['Viewings', 'Book and track viewings. Today’s bookings also show on your overview.'],
    ['Day route', 'Plan the day’s viewings with drive times.'],
    ['Viewing rota', 'Plan who covers viewings.'],
    ['Team workload', 'See who is stretched.'],
    ['Viewing feedback', 'Gather feedback after viewings, ready to pass to the vendor.'] ] },
  { title: 'From offer to completion', line: 'Keep every sale moving, and know which ones have gone quiet.', items: [
    ['Offers', 'Offers grouped by property. You decide what goes to the seller.'],
    ['Sales progression', 'Track each sale from offer to completion and spot the ones that have stalled.'],
    ['ID and AML checklist', 'Keep each client’s checks in one place.'],
    ['Sellers and landlords', 'A private link for each seller, and a report you can print.'],
    ['Broker referrals', 'Introduce buyers to a mortgage broker and follow the stage.'] ] },
  { title: 'Win more instructions', line: 'Be easy to find, easy to trust and ready when a seller asks.', items: [
    ['Valuation requests', 'Owners ask your agency for a valuation from your Homeverb page. Each request lands in its own list.'],
    ['Your agency page', 'A public page with your homes, reviews and contact buttons, and a count of views and taps.'],
    ['Reviews', 'Reviews of your agency appear on your public page, and you can read them in your workspace.'],
    ['Buyer demand', 'See what buyers are looking for in the places you list.'],
    ['Applicants', 'Keep your own register of buyers and tenants, and know who to tell about new listings.'],
    ['Marketing links', 'Ready-made links and an email signature line that send buyers and sellers to your Homeverb pages.'] ] },
  { title: 'Look after relationships', line: 'Your contacts and your team, kept in one place only your agency can see.', items: [
    ['Contacts', 'Vendors, landlords, buyers and tenants in one list, with notes.'],
    ['Past clients', 'Stay in touch with past sellers and landlords.'],
    ['Automatic emails', 'Emails Homeverb can send for you. Every one is off until you switch it on.'],
    ['Your team', 'Each colleague gets their own public page, linked to listings so buyers see a real name and face.'] ] },
  { title: 'Beyond sales', line: 'For branches that let, manage or list for students.', items: [
    ['Lettings dates', 'Keep the dates that matter for each let in one place.'],
    ['Maintenance jobs', 'A simple record of repairs on managed homes.'],
    ['Student lets', 'List student houses, rooms or halls for students searching by university.'],
    ['Commercial profile', 'A profile for commercial agents.'] ] },
  { title: 'Your data and control', line: 'It is your data, and your agency decides who sees what.', items: [
    ['Export your data', 'Download any of it as a spreadsheet (CSV) whenever you like. It opens in Excel, Numbers or Google Sheets.'],
    ['Branch comparison', 'For the owner or a manager of the agency only.'],
    ['Your agency profile', 'Your name, contact details and the information shown on your public page.'],
    ['Ask the Homeverb team', 'Ask the Homeverb team a question from the Help panel.'] ] },
];

const LIMITS = [
  ['We send nothing to your sellers', 'You pass the private seller link on yourself.'],
  ['Emails are off until you say', 'Every automatic email starts off. Replies and the summary go to your agency address.'],
  ['No payments, no contractors', 'Maintenance and lettings pages keep records and dates. They do not take money or contact anyone.'],
  ['Private by default', 'Your contacts, applicants and insights are for your agency only, and never compared with other agencies.'],
];

const tab = (on: boolean) => `rounded-full border-[1.5px] px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-black/20 ${on ? 'border-[#1c1033] bg-[#1c1033] text-white' : 'border-[#1c1033] bg-white text-[#1c1033] hover:bg-[#1c1033] hover:text-white'}`;

export function AgentGuide() {
  const [sc, setSc] = useState(0);
  const [g, setG] = useState(0);
  const s = SCREENS[sc];
  const grp = GROUPS[g];
  return (
    <>
      <section style={{ backgroundColor: CORAL, color: INK }}>
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 sm:pb-16 sm:pt-16">
          <p className="text-sm font-semibold uppercase tracking-wider">Further reading · Estate agents</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[56px]">Everything your branch does, in one workspace.</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed sm:text-xl">From the first enquiry to completion day: every page in Homeverb 360, what it is for and what it does not do. Take your time, then try it with your own listings.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard/signup" className="rounded-xl px-6 py-3.5 text-base font-semibold text-white transition hover:opacity-90" style={{ backgroundColor: INK }}>Create an agent account</Link>
            <a href="#see" className="rounded-xl border-2 px-6 py-3 text-base font-semibold transition hover:bg-black/5" style={{ borderColor: INK }}>See it working</a>
            <Link href="/360/agents" className="rounded-xl border-2 border-transparent px-4 py-3 text-base font-semibold underline underline-offset-4">Back to estate agents</Link>
          </div>
        </div>
      </section>

      <section id="see" className="scroll-mt-20 bg-[#fff6f1]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">See it working</h2>
          <p className="mt-2.5 max-w-2xl text-lg text-slate-600">Real screens from the agent workspace, shown with a demo agency’s sample data.</p>
          <div role="tablist" aria-label="Screens" className="mt-6 flex flex-wrap gap-2.5">
            {SCREENS.map((t, i) => (
              <button key={t.name} role="tab" aria-selected={i === sc} onClick={() => setSc(i)} className={tab(i === sc)}>{t.name}</button>
            ))}
          </div>
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-10">
            <div role="tabpanel">
              <h3 className="text-2xl font-semibold leading-tight tracking-tight">{s.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-slate-600">{s.line}</p>
              <ul className="mt-5 space-y-3">
                {s.points.map((p) => (
                  <li key={p} className="flex gap-3 text-[15.5px] leading-snug"><span aria-hidden className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: CORAL }} />{p}</li>
                ))}
              </ul>
            </div>
            <div className="overflow-hidden rounded-2xl border-[1.5px] border-[#1c1033]/20 bg-white shadow-[0_30px_60px_-34px_rgba(28,16,51,0.55)]">
              <div className="flex items-center gap-2 border-b border-[#1c1033]/10 bg-[#ece7f6] px-3.5 py-2.5">
                <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#c9bfe3]" /><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#c9bfe3]" /><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#c9bfe3]" />
                <span className="ml-2 truncate text-[12.5px] text-[#4a4260]">agents.homeverb.co.uk/{s.path}</span>
                <span className="ml-auto shrink-0 text-xs font-semibold text-[#4a4260]">Sample data</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img} alt={s.alt} width={s.w} height={s.h} className="block h-auto w-full" />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#fff6f1]">
        <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-16">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">And everything else, by what you do</h2>
          <div role="tablist" aria-label="Feature groups" className="mt-6 flex flex-wrap gap-2.5">
            {GROUPS.map((t, i) => (
              <button key={t.title} role="tab" aria-selected={i === g} onClick={() => setG(i)} className={tab(i === g)}>{i + 1} · {t.title}</button>
            ))}
          </div>
          <div role="tabpanel" className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
            <div>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl text-lg font-bold text-white" style={{ backgroundColor: INK }}>{g + 1}</span>
              <h3 className="mt-4 text-3xl font-semibold leading-tight tracking-tight">{grp.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-slate-600">{grp.line}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {grp.items.map(([name, text]) => (
                <div key={name} className="rounded-2xl border-[1.5px] border-[#1c1033]/15 bg-white p-5">
                  <h4 className="text-lg font-semibold">{name}</h4>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#fff6f1] px-4 pb-8 sm:px-6">
        <div className="mx-auto max-w-6xl rounded-3xl border-2 p-8 sm:p-12" style={{ borderColor: INK }}>
          <p className="text-sm font-semibold uppercase tracking-wider text-[#4a4260]">Leads</p>
          <h2 className="mt-2 max-w-3xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Included in your subscription, not charged by the lead.</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-700">When someone asks your agency for a valuation, books a viewing or sends an enquiry from your Homeverb page or listings, it lands in your workspace. There is no fee per lead.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[['Valuation requests', 'Owners ask your agency directly from your page.'], ['Enquiries and viewings', 'From your listings, all in one inbox.'], ['Live chat', 'Visitors who start a chat, saved as an enquiry if they leave their details.']].map(([t, d]) => (
              <div key={t} className="rounded-2xl bg-[#fff6f1] p-5">
                <h3 className="text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{d}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-2xl text-sm leading-relaxed text-slate-600">We do not promise a number of leads or a conversion rate. What arrives depends on your listings and your area.</p>
        </div>
      </section>

      <section className="bg-[#fff6f1] px-4 pb-4 sm:px-6">
        <div className="mx-auto max-w-6xl rounded-3xl p-8 text-white sm:p-12" style={{ backgroundColor: INK }}>
          <h2 className="text-3xl font-semibold tracking-tight">Built to stay in your hands</h2>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-[#e4defa]">Homeverb 360 helps you keep track. It does not act on your behalf. These are the limits, in plain words.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {LIMITS.map(([t, d]) => (
              <div key={t} className="border-t-2 pt-4" style={{ borderColor: CORAL }}>
                <h3 className="text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#e4defa]">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#fff6f1] px-4 py-14 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 rounded-3xl p-8 sm:p-12" style={{ backgroundColor: CORAL, color: INK }}>
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Your first six months are free.</h2>
            <p className="mt-3 text-lg leading-relaxed">Estate and letting agents get six months free from the day a branch joins. The price after that is in the agent guide, which you can download from the 360 home page.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard/signup" className="rounded-xl px-6 py-3.5 text-base font-semibold text-white transition hover:opacity-90" style={{ backgroundColor: INK }}>Create an agent account</Link>
            <Link href="/360" className="rounded-xl border-2 px-6 py-3 text-base font-semibold transition hover:bg-black/5" style={{ borderColor: INK }}>360 home</Link>
          </div>
        </div>
      </section>
    </>
  );
}
