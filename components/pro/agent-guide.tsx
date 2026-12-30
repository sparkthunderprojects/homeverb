'use client';
import { useState } from 'react';
import Link from 'next/link';

const INK = '#1c1033';
const CORAL = '#ff8a6b';

const SCREENS = [
  { name: 'Live chat', path: 'dashboard/chat', img: '/360/guide/chat.webp', w: 1200, h: 843, alt: 'Live chat inbox with two open chats, a conversation and quick replies', title: 'Chat with buyers while they browse', line: 'Visitors on your agency page and listings can start a chat. You answer from one inbox.', points: ['See which listing the visitor was looking at, and how long they have been waiting.', 'Quick replies fill the reply box. Nothing is sent until you press Send.', 'Hand a chat to a colleague, add it to viewings, or close it. If the visitor leaves a name or number, it is saved as an enquiry.', 'Switch yourself online or offline, and set opening hours.'] },
  { name: 'Calendar', path: 'dashboard/calendar', img: '/360/guide/calendar.webp', w: 1388, h: 820, alt: 'Week calendar with viewings for the team and a needs attention panel', title: 'One calendar for the whole branch', line: 'Viewings, valuations and tasks for everyone, in day, week, month or agenda view.', points: ['Each colleague has their own colour, and you can show or hide anyone.', 'A needs-attention panel: unconfirmed viewings, clashes, a second negotiator, keys not returned and valuations to book.', 'Drive times between viewings, so you can see when a day is too tight.', 'Subscribe from your phone’s calendar app.'] },
  { name: 'Enquiries', path: 'dashboard/enquiries', img: '/360/guide/enquiries.webp', w: 1200, h: 843, alt: 'Enquiries list showing buyer details and reply buttons', title: 'Never leave an enquiry waiting', line: 'Every enquiry in one list, with your reply count and typical reply time at the top.', points: ['See the buyer’s position, mortgage status and timeframe at a glance.', 'Reply, call, draft a reply or reply from a saved template, which opens in your email app for you to send.', 'Refer a buyer to a mortgage broker, assign it to a colleague, set a reminder or add a private note.'] },
  { name: 'Offers', path: 'dashboard/offers', img: '/360/guide/offers.webp', w: 1200, h: 843, alt: 'Offers on one property, ranked, with the highest marked', title: 'Offers, grouped by property', line: 'You see every offer and decide what goes to the seller.', points: ['The highest offer is marked, with how far each is under asking.', 'Set a date to reply by and it shows on your calendar.', 'Pass an offer to the seller when you choose. Nothing is accepted on the buyer’s side until you say so.'] },
  { name: 'Sales progression', path: 'dashboard/progression', img: '/360/guide/progression.webp', w: 1200, h: 663, alt: 'Sales progression board with sales by stage', title: 'From accepted offer to completion', line: 'Every sale on one board, so the ones that have stalled stand out.', points: ['Stages from offer accepted to exchanged, completed or fell through.', 'Days in each stage, and how many of the four checks are done.', 'A warning when a sale is past its target exchange date.'] },
];

const GROUPS = [
  { title: 'Run your day', line: 'One place to start, and one inbox that shows how long each enquiry has been waiting.', items: [
    ['Today', 'Your starting page: today’s viewings and what needs your attention.'],
    ['Enquiries', 'Every enquiry in one list, with how long it has waited, so nothing sits unanswered.'],
    ['Reply templates', 'Save the replies you send again and again. Choose one on an enquiry and it opens in your email app with the buyer’s name and the address filled in. You read it and send it yourself.'],
    ['Calendar', 'Viewings and dated tasks together in one calendar.'],
    ['Tasks', 'Things to do that are not appointments. A task with a date also shows on the calendar.'],
    ['SMS credits', 'Text visitors from the calendar, for example when you are running late for a viewing.'],
    ['Where enquiries come from', 'See which sources your enquiries arrive from over a period you choose.'] ] },
  { title: 'List and keep homes sharp', line: 'Feed your listings in, or add them by hand, then keep each one in good shape.', items: [
    ['Listings', 'Add and edit homes by hand, with photos, prices and status.'],
    ['Property feed', 'Connect a BLM property feed and listings, photos, prices and status changes arrive automatically, without duplicates.'],
    ['Bulk edit', 'Tick several homes and change them together: reduce prices, pause, resume or mark under offer. Duplicate one to start a similar listing as a paused draft.'],
    ['Listing checks', 'A to-do list for your live homes: photos, floorplan, EPC rating and a full description. Click a home to fix it.'],
    ['Quiet listings', 'Live homes with no enquiry and no viewing booked for a while. Only you see it, and nothing is compared with other agencies.'],
    ['Open houses', 'Print a sign with a QR code. Visitors sign in on their own phone and you get the list afterwards.'],
    ['Area pack', 'A summary for a postcode, built from the sales Homeverb holds for it.'] ] },
  { title: 'Book and cover viewings', line: 'Book them, plan the day, spread the load and capture what people said.', items: [
    ['Viewings', 'Book and track viewings. Today’s bookings also show on your overview.'],
    ['Day route', 'Booked viewings in time order, with typical drive times between them.'],
    ['Viewing rota', 'Who is covering viewings over the next two weeks, with any booked viewing outside a shift listed so you can fill the gap.'],
    ['Team workload', 'Viewings per person for the week, so you can see who is stretched.'],
    ['Viewing feedback', 'Log feedback after viewings and gather it here, ready to copy into an update for the vendor.'] ] },
  { title: 'From offer to completion', line: 'Keep every sale moving, and know which ones have gone quiet.', items: [
    ['Offers', 'Offers sent from your listings, grouped by property. You decide what goes to the seller; nothing is accepted on the buyer’s side until you say so.'],
    ['Sales progression', 'Track each sale from accepted offer to completion and see at a glance which ones have gone quiet.'],
    ['ID and AML checklist', 'Tick off each client’s checks. The Offers page warns you if a buyer’s checks are not finished.'],
    ['Sellers and landlords', 'Every live listing with its private seller link. Copy the link, write a note the seller will see, or print the report.'],
    ['Broker referrals', 'Buyers you have introduced to a mortgage broker. You see the stage only, never the buyer’s finances.'] ] },
  { title: 'Win more instructions', line: 'Be easy to find, easy to trust and ready when a seller asks.', items: [
    ['Valuation requests', 'Owners ask your agency for a valuation from your Homeverb page. Each request lands in its own list.'],
    ['Your agency page', 'A public page with your homes, reviews and contact buttons, and a 30-day count of views and taps to call, email or visit your website.'],
    ['Reviews', 'Reviews of your agency appear on your public page, and you can read them in your workspace.'],
    ['Buyer demand', 'What people have set alerts for in the places you list in. Counts only: no names or contact details, and only your agency sees it.'],
    ['Applicants', 'Your own register of people looking to buy or rent. When a new listing fits someone’s price, bedrooms and areas, the listing page shows who to tell.'],
    ['Marketing links', 'Ready-made links and an email signature line that send buyers and sellers to your Homeverb pages.'] ] },
  { title: 'Look after relationships', line: 'Your contacts and your team, kept in one place only your agency can see.', items: [
    ['Contacts', 'Vendors, landlords, buyers and tenants in one list, with notes. Homeverb does not contact anyone on it.'],
    ['Past clients', 'Sellers and landlords added about a year ago or more and not checked in with this year. Email opens your own email app with a short message to edit.'],
    ['Automatic emails', 'Emails Homeverb can send for you, such as a weekly summary. Every one is off until you switch it on.'],
    ['Your team', 'Each colleague gets their own public page, linked to listings so buyers see a real name and face.'] ] },
  { title: 'Beyond sales', line: 'For branches that let, manage or list for students.', items: [
    ['Lettings dates', 'Safety records, EPCs, deposits and tenancy ends in one place, showing what is overdue or coming up.'],
    ['Maintenance jobs', 'A simple record of repairs on managed homes: the issue, who is doing it, the cost and a note for the landlord.'],
    ['Student lets', 'List student houses, rooms or halls. Students search by university and see rent per person, per week.'],
    ['Commercial profile', 'A profile for commercial agents.'] ] },
  { title: 'Your data and control', line: 'It is your data, and your agency decides who sees what.', items: [
    ['Export your data', 'Download any of it as a spreadsheet (CSV) whenever you like. It opens in Excel, Numbers or Google Sheets.'],
    ['Branch comparison', 'For the owner or a manager of the agency only.'],
    ['Your agency profile', 'Your name, contact details and the information shown on your public page.'],
    ['Ask the Homeverb team', 'Send a question from the Help panel and read the reply there. Replies are also emailed to you.'] ] },
];

const LIMITS = [
  ['We send nothing to your sellers', 'You pass the private seller link on yourself.'],
  ['Emails are off until you say', 'Every automatic email starts off. Replies and the summary go to your agency address.'],
  ['No payments, no contractors', 'Maintenance and lettings pages keep records and dates. They do not take money or contact anyone.'],
  ['Private by default', 'Contacts, applicants, demand and quiet listings are for your agency only, and never compared with other agencies.'],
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
