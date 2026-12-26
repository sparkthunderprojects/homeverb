import type { HelpArticle } from './types';

export const ENQUIRY_ARTICLES: HelpArticle[] = [
  {
    slug: 'enquiry-stages', category: 'enquiries', audience: 'agents',
    title: 'Enquiry stages',
    summary: 'Move each enquiry through New, Replied, Viewing booked, Offer and Closed.',
    keywords: 'enquiries enquiry stages pipeline new replied viewing booked offer closed status inbox buyers',
    body: `Every enquiry from a listing arrives in Enquiries as New. Use the stage menu on each enquiry to move it along:

- New
- Replied
- Viewing booked
- Offer
- Closed

Moving an enquiry out of New records that you have responded. Offers made on your listings also appear under Offer.`,
    related: ['response-time-badge', 'buyer-details-on-enquiries', 'refer-to-broker'],
  },
  {
    slug: 'response-time-badge', category: 'enquiries', audience: 'agents',
    title: 'The "typically replies in" note on your listings',
    summary: 'How reply times are recorded and when buyers see them.',
    keywords: 'response time reply badge typically replies speed fast responded record',
    body: `Once you have replied to 3 enquiries, buyers see a "typically replies in…" note on your listings.

Replying from the Enquiries page, or marking an enquiry as replied, is what records it. If you reply by email or phone without marking it, Homeverb cannot tell.`,
    related: ['enquiry-stages'],
  },
  {
    slug: 'buyer-details-on-enquiries', category: 'enquiries', audience: 'agents',
    title: 'What buyers tell you with an enquiry',
    summary: 'Buyer position, mortgage status and timeframe.',
    keywords: 'buyer profile position mortgage timeframe ready to move chain cash enquiry details',
    body: `When a buyer chooses to share them, an enquiry can show their buying position, mortgage status and how soon they want to move. Buyers who are mortgage-ready and moving soon are marked "Ready to move".

These are what the buyer entered. Homeverb does not check them.`,
    related: ['enquiry-stages'],
  },
  {
    slug: 'online-viewing-times', category: 'enquiries', audience: 'agents',
    title: 'Let buyers book viewing times online',
    summary: 'Set the days and hours buyers can pick from.',
    keywords: 'viewing times hours online booking slots availability open book request',
    body: `On the Viewings page, under "Online booking times", choose when buyers can ask for a viewing from a listing. They pick a free time and you confirm it.

Leave every day off to take plain requests instead.`,
    related: ['confirm-a-viewing'],
  },
  {
    slug: 'confirm-a-viewing', category: 'enquiries', audience: 'agents',
    title: 'Confirm or cancel a viewing',
    summary: 'What confirming does and how to tell the buyer.',
    keywords: 'confirm viewing booking cancel reschedule buyer tell email call slot',
    body: `Confirming a viewing books the slot in your calendar. Email or call the buyer from the enquiry to let them know.

To cancel, open the viewing and cancel it. It leaves your calendar. Today's bookings also show on your overview.`,
    related: ['online-viewing-times', 'calendar-basics'],
  },
  {
    slug: 'calendar-basics', category: 'enquiries', audience: 'agents',
    title: 'Using the calendar',
    summary: 'Week, day and month views, and adding viewings, valuations and meetings.',
    keywords: 'calendar diary week day month add event viewing valuation meeting photos team member',
    body: `The Calendar has week, day and month views. Add a viewing, valuation, meeting, photo session or other event, or a task, and choose who it is with from your team.

Valuation requests waiting to be booked are listed alongside, with a Book button.`,
    related: ['calendar-subscribe', 'running-late-text', 'team-profiles'],
  },
  {
    slug: 'calendar-subscribe', category: 'enquiries', audience: 'agents',
    title: 'See your diary in Google, Outlook or Apple Calendar',
    summary: 'Subscribe to your Homeverb calendar from another app.',
    keywords: 'subscribe ical ics google calendar outlook apple sync phone link',
    body: `On the Calendar page choose Subscribe and add the link to Google Calendar, Outlook or Apple Calendar. Your viewings and events appear there too. It is read-only, and your calendar app refreshes it every few hours.

Anyone who has the link can see your agency's diary: times, addresses and the first name of each visitor. Keep it private. If it leaks, choose "Make a new link": the old one stops working.`,
    related: ['calendar-basics'],
  },
  {
    slug: 'running-late-text', category: 'enquiries', audience: 'agents',
    title: 'Text a visitor that you are running late',
    summary: 'Send an SMS from a viewing in the calendar.',
    keywords: 'running late text sms message visitor viewing send',
    body: `Open a viewing in the calendar and choose "Running late". It sends a text to the visitor. Each text uses SMS credits.`,
    related: ['sms-credits'],
  },
  {
    slug: 'sms-credits', category: 'enquiries', audience: 'agents',
    title: 'SMS credits',
    summary: 'How credits work, running low and top-ups.',
    keywords: 'sms credits text messages buy top up balance low pack failed refund pay card',
    body: `SMS credits pay for texts to visitors, for example when you are running late for a viewing.

- One credit sends one text of up to 160 characters. Longer texts use more.
- If a text fails to send, the credits come straight back.
- You are warned when the balance runs low. With no credits, texts cannot be sent.
- Buy credits on the SMS credits page. After a card payment, credits are added as soon as it is confirmed, which usually takes a few seconds. Refresh the page if the balance has not changed.

Packs and prices are shown on the SMS credits page. The page also lists your messages and every credit movement.`,
    related: ['running-late-text'],
  },
  {
    slug: 'tasks-and-today', category: 'enquiries', audience: 'agents',
    title: 'Tasks and the Today page',
    summary: 'Your to-do list and what is happening today.',
    keywords: 'tasks today to do list reminders due chase call back',
    body: `Tasks is your to-do list, for example "Chase the solicitor on 12 Oak Road". Give a task a due date so you can see what is due.

Today shows your viewings, your tasks and your quiet listings in one place.`,
    related: ['quiet-listings', 'calendar-basics'],
  },
  {
    slug: 'viewing-feedback', category: 'enquiries', audience: 'agents',
    title: 'Logging viewing feedback',
    summary: 'Record how a viewing went and copy it into a vendor update.',
    keywords: 'feedback viewing vendor update log how it went seller report',
    body: `After a viewing, open it in the calendar and log how it went. Viewing feedback gathers it all in one place, ready to copy into an update for the vendor.`,
    related: ['vendor-report'],
  },
];

export const OFFER_ARTICLES: HelpArticle[] = [
  {
    slug: 'offers-how-they-work', category: 'offers', audience: 'agents',
    title: 'How offers work',
    summary: 'Offers from buyers, what you control and the offer statuses.',
    keywords: 'offers offer make an offer accept refuse counter pass to seller reply by status buyer',
    body: `Buyers see a "Make an offer" button on your sale listings. The Offers page shows the offers sent from your listings, grouped by property.

You decide what goes to the seller. Nothing is accepted on the buyer's side until you say so.

## Offer statuses
New, Passed to seller, Countered, Accepted, Refused and Withdrawn.

## Reply-by time
You can set a reply-by time on an offer. It shows on your calendar.

## Switching offers off
Untick "Accept offers through Homeverb" to remove the button from your sale listings.

Offers also appear in your enquiries pipeline under Offer. If your ID and AML checklist has the buyer, the Offers page warns you when their checks are not finished.`,
    related: ['sales-progression', 'aml-checklist'],
  },
  {
    slug: 'sales-progression', category: 'offers', audience: 'agents',
    title: 'Sales progression',
    summary: 'Track an agreed sale through to exchange.',
    keywords: 'sales progression chain exchange completion solicitor target date accepted offer track sale notes',
    body: `Mark an offer as accepted on the Offers page and the sale appears in Sales progression. You can also choose a property to track yourself.

For each sale you keep the buyer's and seller's solicitors, notes, ticks and a target exchange date. A sale past its target exchange date is flagged.

If you stop tracking a sale, its notes and ticks are deleted.`,
    related: ['offers-how-they-work'],
  },
  {
    slug: 'valuation-requests', category: 'offers', audience: 'agents',
    title: 'Valuation requests from owners',
    summary: 'Where requests come from, the stages and what happens if a branch has not joined.',
    keywords: 'valuation requests owners instruct instructed lost booked contacted branch appraisal',
    body: `Owners can ask your agency for a valuation from your public Homeverb agency page. They appear on the Valuations page. Reply quickly: these are your next instructions.

Move each request through New, Contacted, Valuation booked, Instructed and Lost, and add a private note.

An owner can ask up to 5 nearby branches. For a branch that has not joined Homeverb, the request is held for 60 days and moves into Valuations if the branch joins and is approved.

A complete agency profile gets you more valuation requests.`,
    related: ['agency-profile', 'calendar-basics'],
  },
  {
    slug: 'refer-to-broker', category: 'offers', audience: 'agents',
    title: 'Refer a buyer to a mortgage broker',
    summary: 'How referrals work and what you can see.',
    keywords: 'refer referral mortgage broker introduce buyer adviser lead stage',
    body: `Open an enquiry and choose "Refer to a broker". A referral only goes to a broker you choose. Homeverb does not rank brokers or assign leads.

You see the stage of each referral on the Broker referrals page, never the buyer's finances.

If the list of brokers is empty, no verified, subscribed brokers are listed yet, so there is nobody to refer to.`,
    related: ['broker-referrals'],
  },
  {
    slug: 'aml-checklist', category: 'offers', audience: 'agents',
    title: 'The ID and AML checklist',
    summary: 'Your own record of client checks. Homeverb does not do the checks.',
    keywords: 'aml id checks compliance money laundering checklist client record identity',
    body: `Add a buyer or seller and tick off each check your firm has done. The Offers page warns you if a buyer's checks are not finished. Use the buyer's email so their offers can be matched.

This is your own record. Homeverb does not check anyone's identity, run AML checks or store ID documents, and the page is not legal advice. Your compliance lead decides what your firm needs for each client.`,
    related: ['offers-how-they-work'],
  },
];

export const PROFILE_ARTICLES: HelpArticle[] = [
  {
    slug: 'agency-profile', category: 'profile', audience: 'agents',
    title: 'Set up your agency page',
    summary: 'What goes on your public page and how to get it right.',
    keywords: 'agency profile page logo cover photo description about fees memberships redress areas video photos public page',
    body: `Your agency profile is the page buyers, sellers and landlords see when they look you up on Homeverb. A complete profile gets you more valuation requests.

- About your agency: at least 80 characters.
- Cover photo: wide photos of your office front or a local street work best.
- Office and team photos: up to 8 photos, 5 MB each. The first is shown largest.
- How you sell, and your fees.
- Memberships and redress scheme: only tick what is true. Sellers and landlords look for these.
- Areas covered: separate with commas. Towns, districts or postcode areas.
- Introduction video: a YouTube or Vimeo link. Other links are not shown.
- Contact and social, and an email for enquiries.

Choose "View your public page" to see it as visitors do. Your page is not public until your agency is approved.`,
    related: ['awaiting-approval', 'team-profiles', 'valuation-requests'],
  },
  {
    slug: 'team-profiles', category: 'profile', audience: 'agents',
    title: 'Add team members',
    summary: 'Public profiles for your negotiators, linked to listings.',
    keywords: 'team members negotiators staff profile add edit delete named agent photo languages qualifications',
    body: `Each person gets their own public page. Link them to listings so buyers see a real name and face, and so each agent can be found in search.

Add a team member under Team. Include a photo, role, areas covered, languages and qualifications. Tick "Show this profile publicly" to publish it. If you have not made a profile for yourself, add one and tick "This is my own profile".

On a listing, choose the person as the Named agent. If you delete a profile, listings linked to it simply have no named agent.`,
    related: ['team-workload', 'agency-profile'],
  },
  {
    slug: 'team-workload', category: 'profile', audience: 'agents',
    title: 'Team workload',
    summary: 'Viewings per person for the week.',
    keywords: 'team workload viewings per person week driving time balance',
    body: `Team workload shows viewings per person for the week. To move one, open it in the calendar and change who it is with.

Driving time is a straight-line estimate between back-to-back viewings on the same day, not a routed journey. Valuations are not counted because they are not assigned to a person yet. Only your agency sees this page.`,
    related: ['team-profiles', 'calendar-basics'],
  },
  {
    slug: 'reviews', category: 'profile', audience: 'agents',
    title: 'Get reviews from your clients',
    summary: 'Make a one-time link, send it, and reply to reviews.',
    keywords: 'reviews review link client customer rating invite reply remove edit trust',
    body: `Reviews are the first thing sellers and landlords read. Each one comes from a link you send, so every review is from someone you invited.

1. On Reviews, make a one-time link. Choose whether it is for the agency as a whole or for a team member, and add who it is for. Only you see that note.
2. Send the link by email or text to a client. It works once. You can make up to 50 a day.
3. The review appears straight away.

You can reply publicly to a review but not edit or remove it. That is what makes reviews believable.`,
    related: ['agency-profile'],
  },
];

export const TOOL_ARTICLES: HelpArticle[] = [
  {
    slug: 'marketing-tools', category: 'tools', audience: 'agents',
    title: 'Marketing tools',
    summary: 'Poster, links, email signature and showing your listings on your website.',
    keywords: 'marketing poster qr code links email signature embed website widget share social newsletter',
    body: `The Marketing page has links and tools to send buyers and sellers to your Homeverb pages. They are available once your agency is approved.

- Your public agency page, with a link for your email signature and social profiles. It shows your listings, team and a valuation request form.
- An A4 poster with a QR code to your page, to stick in the window.
- Direct links to your live properties, ready for social posts and newsletters.
- An embed to show your listings on your own website.
- Email signature link: paste the HTML into your email signature settings.`,
    related: ['page-views'],
  },
  {
    slug: 'page-views', category: 'tools', audience: 'agents',
    title: 'How your agency page is doing',
    summary: 'What the page views and button counts on Marketing mean.',
    keywords: 'page views stats analytics visits clicks how page doing last 30 days traffic',
    body: `"How your page is doing" on the Marketing page covers the last 30 days. It is counted when someone opens your page or taps a button on it.

Only you see these numbers. They are not shown to other agencies or to the public.`,
    related: ['marketing-tools'],
  },
  {
    slug: 'buyer-demand', category: 'tools', audience: 'agents',
    title: 'Buyer demand in your area',
    summary: 'What people have set alerts for where you list.',
    keywords: 'buyer demand alerts saved searches areas price bedrooms patch what buyers want insight',
    body: `Buyer demand shows what people on Homeverb have set alerts for in your patch. Your patch is the postcode districts and towns of your live listings, plus the areas in your agency profile. Add a listing or fill in your areas to see it.

An alert is a saved search by someone who asked for emails when homes match. One person can save several, so these are searches, not people. You see counts only, with no names or contact details. Only your agency sees this page; it is never shown publicly or to other agencies.`,
    related: ['agency-profile'],
  },
];

export const ACCOUNT_ARTICLES: HelpArticle[] = [
  {
    slug: 'prices-and-billing', category: 'account', audience: 'agents',
    title: 'Prices, plans and billing',
    summary: 'Where to ask about prices and invoices.',
    keywords: 'price pricing cost plan fee billing invoice subscription charge pay how much contract cancel',
    body: `Prices, plans, billing and contracts are not published in this help centre. Ask the Homeverb team: open the Help button, ask your question, and choose "Send to the Homeverb team" if it cannot be answered.

SMS credits are a separate purchase on the SMS credits page.`,
    related: ['contact-the-team', 'sms-credits'],
  },
  {
    slug: 'contact-the-team', category: 'account', audience: 'agents',
    title: 'How to contact the Homeverb team',
    summary: 'Ask the assistant first, then send your question to a person.',
    keywords: 'contact support help team email talk to human question message reach',
    body: `1. Open "Help and support" at the bottom right of the dashboard and ask your question. The assistant answers from the Homeverb guide.
2. If it cannot answer, choose "Send to the Homeverb team". Your name, email and the conversation are sent so you do not need to repeat yourself.
3. The team replies to the email address you gave.

Please do not send passwords or your private feed address in a message.`,
    related: ['prices-and-billing'],
  },
  {
    slug: 'what-homeverb-does-not-do', category: 'account', audience: 'agents',
    title: 'What Homeverb does not do',
    summary: 'Limits worth knowing before you ask.',
    keywords: 'limits advice legal compliance ranking league tables leads certified supplier identity checks',
    body: `- Homeverb does not give legal, tax, financial or compliance advice.
- It does not check anyone's identity or run AML checks.
- It does not rank agencies or brokers and does not assign leads.
- It has not been certified by any software supplier and does not name supported suppliers.
- The support assistant explains how Homeverb works. It cannot change anything in your account.`,
    related: ['aml-checklist', 'send-feed-to-supplier'],
  },
];

export const BROKER_ARTICLES: HelpArticle[] = [
  {
    slug: 'broker-sign-up', category: 'brokers', audience: 'brokers',
    title: 'How a mortgage broker joins Homeverb',
    summary: 'Create an account and complete setup.',
    keywords: 'broker mortgage adviser join sign up signup register firm listed setup profile',
    body: `Create an account at brokers.homeverb.co.uk/signup, then complete Setup with your firm details. Sign in at brokers.homeverb.co.uk/login.

The broker area has Today, Leads, Cases, Referrals, Appointments, Renewals, Calendar, Advisers and Profile.`,
    related: ['broker-verification', 'broker-referrals', 'broker-plans'],
  },
  {
    slug: 'broker-verification', category: 'brokers', audience: 'brokers',
    title: 'How your firm is checked',
    summary: 'The FCA Register check before a firm is listed.',
    keywords: 'broker verification fca register check approved listed verify firm authorised',
    body: `Homeverb checks the firm against the FCA Register before it is listed. The check is assisted and a person at Homeverb decides. No review time is promised.

The broker area is the broker's own record. Homeverb does not give mortgage advice or judge suitability.`,
    related: ['broker-sign-up'],
  },
  {
    slug: 'broker-referrals', category: 'brokers', audience: 'brokers',
    title: 'Referrals from estate agents',
    summary: 'How agents refer buyers to you.',
    keywords: 'broker referrals agents refer buyers leads stage cases ranking assign',
    body: `Agents can refer a buyer to a broker. A referral only goes to a broker the agent chooses. Homeverb does not rank brokers or assign leads.

The agent sees only the stage of the case, never the buyer's finances. You manage the case in Referrals and Cases.`,
    related: ['refer-to-broker', 'broker-sign-up'],
  },
  {
    slug: 'broker-plans', category: 'brokers', audience: 'brokers',
    title: 'Broker subscription plans and billing',
    summary: 'Where to ask about plans and prices.',
    keywords: 'broker subscription plan price billing pay cost listing active past due',
    body: `Subscription plans and prices are not published in this help centre. Ask the Homeverb team from the Help button for anything about plans, pricing or billing.`,
    related: ['contact-the-team'],
  },
];
