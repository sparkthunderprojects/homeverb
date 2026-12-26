import type { HelpArticle } from './types';

export const START_ARTICLES: HelpArticle[] = [
  {
    slug: 'claim-your-agency', category: 'start', audience: 'agents',
    title: 'How to claim your agency',
    summary: 'Create an account, confirm your email and link your account to your branch.',
    keywords: 'claim agency branch sign up signup register account link approve approved email domain',
    body: `1. Create an account at agents.homeverb.co.uk/signup and confirm your email.
2. Search for your agency by name, town or postcode and choose "This is my agency".
3. If your agency is not listed, choose "Can't find your agency? Add it" and fill in the form.

## Approval
If your confirmed email address is on the same domain as your agency's website (or matches the email in the directory), the claim is approved straight away.

Otherwise a person at Homeverb checks the claim by hand. No review time is promised. Your listings stay private until the agency is approved.

## Good to know
- One account links to one agency.
- A branch that has already been claimed cannot be claimed again.
- An agency that is added rather than claimed is also checked before its listings appear publicly.`,
    related: ['agency-not-listed', 'awaiting-approval', 'why-listings-not-public'],
  },
  {
    slug: 'agency-not-listed', category: 'start', audience: 'agents',
    title: 'My agency is not in the list',
    summary: 'Add your agency yourself when the search cannot find it.',
    keywords: 'cannot find agency missing not listed add new agency branch directory search',
    body: `Search by agency name, then by town, then by postcode, because a branch is sometimes listed under a slightly different name.

If it is still not there, choose "Can't find your agency? Add it" and fill in the form. An agency you add is checked by Homeverb before its listings appear publicly.

Your listings stay private until the agency is approved.`,
    related: ['claim-your-agency', 'awaiting-approval'],
  },
  {
    slug: 'awaiting-approval', category: 'start', audience: 'agents',
    title: 'My agency is waiting for approval',
    summary: 'What you can do while the claim is checked, and what stays private.',
    keywords: 'pending approval awaiting waiting review approved how long listings private not public',
    body: `While your agency is waiting for approval, the dashboard shows a notice that your listings are not public yet.

## What you can do now
- Set up your agency profile and team.
- Add listings, or connect your property feed.
- Look round the dashboard.

## What waits
Nothing you add is shown to the public until the agency is approved. No review time is promised.

Claims are approved straight away when your confirmed email matches your agency website. If yours is not, a person at Homeverb checks it. If you think yours has been waiting too long, send a question to the Homeverb team from the Help button.`,
    related: ['claim-your-agency', 'why-listings-not-public'],
  },
  {
    slug: 'why-listings-not-public', category: 'start', audience: 'agents',
    title: 'Why are my listings not showing on Homeverb?',
    summary: 'The usual reasons a listing is not public, and how to check each one.',
    keywords: 'listings not showing missing not appearing hidden private not public disappeared where is my listing',
    body: `Work down this list.

1. Is the agency approved? Listings stay private until it is. The dashboard overview shows a notice while it is waiting.
2. What is the listing's status? Only Available and Under offer listings are shown. Withdrawn listings are hidden.
3. Did it come from a feed? If it is missing from the latest file, or marked unpublished or hidden in the file, Homeverb takes it off. Send the full file every time.
4. Did the last file arrive? The Property feed page shows each import and any rejected upload, with the reason.
5. Is the postcode valid? A property with an unrecognised postcode can be missing from the map.

If none of these explains it, send the listing's address to the Homeverb team from the Help button.`,
    related: ['listing-statuses', 'feed-listing-taken-off', 'feed-not-on-map', 'awaiting-approval'],
  },
  {
    slug: 'dashboard-guide', category: 'start', audience: 'agents',
    title: 'What each part of the dashboard is for',
    summary: 'A short tour of every section in the agent dashboard menu.',
    keywords: 'dashboard menu sections overview tour what is where find navigation',
    body: `## Every day
- Overview: how your listings and enquiries are doing, and a Getting started checklist for new agencies.
- Today: viewings, tasks and quiet listings for today.
- Calendar: week, day and month views of viewings, valuations and other events.
- Tasks: your to-do list, for example a call back or a document to chase.
- Enquiries: every buyer or tenant enquiry, in stages.
- Viewings: book and track viewings.

## Sales and lettings
- Offers: offers sent from your listings.
- Sales progression: track a sale through to exchange.
- Broker referrals: buyers you have introduced to a mortgage broker.
- Listings: add and edit sale, lettings, commercial and student listings.
- Valuations: owners who asked your agency for a valuation.
- Viewing feedback: feedback you log after viewings.

## Your presence
- Reviews: invite clients to review you.
- Marketing: poster, links, website embed and page views.
- Agency profile: the page buyers, sellers and landlords see.
- Team: public profiles for your negotiators.
- Buyer demand: what people have set alerts for in your areas.

## Admin
- Team workload: viewings per person for the week.
- ID and AML checklist: your own record of client checks.
- SMS credits: texts to visitors.
- Property feed: your feed address and imports.`,
    related: ['getting-started-checklist'],
  },
  {
    slug: 'getting-started-checklist', category: 'start', audience: 'agents',
    title: 'The Getting started checklist',
    summary: 'What each step on the overview checklist means.',
    keywords: 'getting started checklist overview setup steps new agency onboarding',
    body: `New agencies see a checklist on the dashboard overview until they are approved, have listings and a complete agency page.

- Your account is linked to your agency. Done when you claim or add an agency.
- Your listings can go public. Done when the agency is approved.
- Your public page has a logo, cover photo and description. Set these on the Agency profile page.
- Set up your feed address. Your private feed address is ready. Use "Copy message for my supplier" to send the details to your software supplier, or upload a file yourself.

Claims are approved straight away when your confirmed email matches your agency website. Otherwise they are checked by hand, and your listings stay private until then.`,
    related: ['claim-your-agency', 'send-feed-to-supplier', 'agency-profile'],
  },
];

export const LISTING_ARTICLES: HelpArticle[] = [
  {
    slug: 'add-a-listing', category: 'listings', audience: 'agents',
    title: 'How to add a listing by hand',
    summary: 'Create a sale or lettings listing in the dashboard.',
    keywords: 'add listing new property create upload manually form price features',
    body: `Go to Listings and choose Add a listing. Fill in the address, price, property details and a description, and put key features one per line.

- For a sale price you can tick "Offers in region of".
- For a leasehold home, add the years left on the lease, ground rent and service charge.
- Add up to 20 photos on the form. The first is the main photo. You can add more later from the edit page.

If you also send a feed, make changes to feed listings in your software so the next file does not undo them.

Commercial and student listings have their own forms.`,
    related: ['listing-completeness', 'photos', 'leasehold-details', 'commercial-listings', 'student-listings'],
  },
  {
    slug: 'listing-statuses', category: 'listings', audience: 'agents',
    title: 'Listing statuses explained',
    summary: 'Available, Under offer, Sold or Let, and Withdrawn.',
    keywords: 'status available under offer sold let withdrawn hidden mark change',
    body: `Change a listing's status on its edit page.

- Available: shown to the public.
- Under offer: shown as under offer.
- Sold (for sales) or Let (for lettings): the property is no longer for sale or to let.
- Withdrawn (hidden): hidden from the public but kept in your dashboard, with its enquiries.

From a feed, STATUS_ID 0 is Available, 1 to 4 are shown as Under offer, and 5 is Let. PUBLISHED_FLAG 0 or HIDDEN 1 takes the property off.`,
    related: ['delete-or-withdraw', 'why-listings-not-public'],
  },
  {
    slug: 'reduce-a-price', category: 'listings', audience: 'agents',
    title: 'How to reduce a price',
    summary: 'Lowering the price adds a Reduced badge with the old price.',
    keywords: 'reduce price reduced badge lower change price drop old price',
    body: `Open the listing from Listings and change the price. Lowering the price shows buyers a "reduced" badge with the old price.

If the listing comes from a feed, change the price in your software. The next file updates it.`,
    related: ['add-a-listing'],
  },
  {
    slug: 'listing-completeness', category: 'listings', audience: 'agents',
    title: 'The listing completeness checklist',
    summary: 'What the checklist asks for and why gaps cost you views.',
    keywords: 'completeness complete listing score checklist floor area epc tenure council tax photos floor plan description quality',
    body: `The edit page shows "Listing completeness" as a count, for example 6 of 8. Buyers can filter to complete listings, so gaps cost you views.

It checks for:
- Floor area
- EPC rating
- Tenure
- Council tax band
- 5 or more photos
- A floor plan
- A full description (200 characters or more)

For a leasehold home it also checks lease length, ground rent and service charge.`,
    related: ['photos', 'draft-description', 'leasehold-details'],
  },
  {
    slug: 'delete-or-withdraw', category: 'listings', audience: 'agents',
    title: 'Delete a listing or withdraw it?',
    summary: 'Why a listing cannot be deleted and what to do instead.',
    keywords: 'delete remove listing withdraw withdrawn cannot delete enquiries attached',
    body: `Deleting is permanent and cannot be undone. If a listing has enquiries attached, it cannot be deleted.

To keep a record, or if delete does not work, set the status to Withdrawn. It is hidden from the public and stays in your dashboard.`,
    related: ['listing-statuses'],
  },
  {
    slug: 'photos', category: 'listings', audience: 'agents',
    title: 'Adding and changing photos',
    summary: 'Add photos, choose the main one and remove photos.',
    keywords: 'photos photo images pictures main photo change remove add upload gallery',
    body: `On the new listing form you can add up to 20 photos. On a listing's edit page you can add more photos, make a different photo the main one, or remove one. The first photo is the main photo. New photos are added after the existing ones.

Five or more photos count towards listing completeness.

If the listing comes from a feed, photos come from the file. See "Photos missing from feed listings".`,
    related: ['listing-completeness', 'feed-photos-missing'],
  },
  {
    slug: 'draft-description', category: 'listings', audience: 'agents',
    title: 'Draft a description from the details',
    summary: 'A starting description built only from facts you have entered.',
    keywords: 'description draft write text generate summary listing wording',
    body: `On the edit page, choose "Draft from the details". You are asked to confirm because it replaces the current description. You can edit it afterwards.

The draft only uses facts you have entered. Add what makes the home special in your own words.`,
    related: ['listing-completeness'],
  },
  {
    slug: 'leasehold-details', category: 'listings', audience: 'agents',
    title: 'Leasehold details',
    summary: 'Years left on the lease, ground rent and service charge.',
    keywords: 'leasehold lease years ground rent service charge tenure freehold',
    body: `Set the tenure to leasehold and the form asks for the years left on the lease, ground rent (£ a year) and service charge (£ a year).

All three count towards listing completeness. A leasehold listing without them is counted as less complete.

From a feed, tenure comes from TENURE_TYPE_ID (1 freehold, 2 leasehold).`,
    related: ['listing-completeness'],
  },
  {
    slug: 'commercial-listings', category: 'listings', audience: 'agents',
    title: 'Commercial listings',
    summary: 'Where commercial listings are added and your commercial profile.',
    keywords: 'commercial listing office retail industrial shop unit add commercial profile',
    body: `Commercial properties have their own form: choose Add a commercial listing from Listings. The Commercial page in the dashboard holds your commercial agent profile.

Commercial listings are shown in the commercial section of Homeverb, separate from homes.`,
    related: ['add-a-listing'],
  },
  {
    slug: 'student-listings', category: 'listings', audience: 'agents',
    title: 'Student lets and university accommodation',
    summary: 'List student rooms and homes, or university accommodation.',
    keywords: 'student let rooms pbsa university accommodation halls add student listing',
    body: `Agents and operators of purpose-built student accommodation use the Student lets page, and Add a student listing, to list rooms and homes.

Universities have their own page: List your university's accommodation.`,
    related: ['add-a-listing'],
  },
  {
    slug: 'vendor-report', category: 'listings', audience: 'agents',
    title: 'The vendor report',
    summary: 'A one-page summary you can send to a seller.',
    keywords: 'vendor report seller landlord update views summary private link print',
    body: `Each listing has a vendor report: a one-page summary for the seller. Send them the private link, or print it.

The link shows only that listing's figures and is not listed anywhere. Views are counted on Homeverb only, and your home may also be advertised elsewhere, so this is part of the picture.`,
    related: ['quiet-listings'],
  },
  {
    slug: 'quiet-listings', category: 'listings', audience: 'agents',
    title: 'Quiet listings',
    summary: 'The Today page flags listings with no recent interest.',
    keywords: 'quiet listing no interest no viewings no enquiries stale today vendor call',
    body: `The Today page lists quiet listings: no viewing or enquiry in the last 14 days. Only you see this. Ring the vendor before they ask you why it is quiet.`,
    related: ['vendor-report', 'tasks-and-today'],
  },
];
