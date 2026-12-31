# Agents dashboard: feature and function inventory

Written 30 Dec 2026, **before** the Apple-style re-skin, from the code on `main` (`b50eff4`). It is the checklist for the review after the re-skin: every box must be ticked on the new look, and nothing may be missing, renamed away or unreachable.

**Rule for the re-skin:** skin only. No route, link, button, form, filter, badge or setting is removed or moved out of reach. If something has to move, it is listed under 'Moved' at the bottom with the reason and the owner's sign-off.

**How to review:** open the new look, go through each section, tick the box once you have seen the item work. Run `node scripts/agent-look-tests/links.test.mjs` for the automatic link check.

## 1. Shell (on every page)

- [ ] Left sidebar with all 46 links in 3 groups (section 2); active page highlighted; scrolls on its own
- [ ] Agency block at the top of the sidebar: agency logo (or initials), agency name, branch name, links to Overview
- [ ] HOMEVERB logo and 'AGENTS' tag at the top, links to Overview
- [ ] Number badges on: Enquiries, Valuations, Viewings, Offers, Tasks, Lettings dates (counts refresh on each page load)
- [ ] Link at the foot of the sidebar: 'See the public agent directory' (/estate-agents)
- [ ] Mobile: 'Menu' button opens the sidebar as a drawer, with a Close link
- [ ] Top bar 'Jump to a page' search box over all 46 links; Ctrl K / Cmd K focuses it; Enter opens the first match; Escape clears; shows up to 6 matches
- [ ] Top bar: Help link (/360/help)
- [ ] Top bar: 'New listing' button (/dashboard/listings/new)
- [ ] Top bar: Light / Dark / Match my device toggle (remembered in the browser)
- [ ] Top bar: signed-in email (wide screens)
- [ ] Top bar: Sign out (returns to /dashboard/login)
- [ ] Dark theme works on every page
- [ ] Support chat bubble for agents (bottom corner, every page)
- [ ] Print views (brochure, window card, sign-in sheet, poster, area pack) print cleanly with the shell hidden

## 2. Pages, in sidebar order

### Day to day

#### 1. Overview  
`/dashboard`
- [ ] Opens and loads with no error
- Uses: feed-alerts, get-started, perf-chart, price-line
- Database functions: agent_daily_stats, agent_listing_stats, agent_pricing_signal, agent_response_stats, ensure_my_feed
- Reads/writes: agent_profiles, blm_feeds, feed_attempts, properties, property_questions
- Buttons, fields and links to find on the page:
  - [ ] Add your first listing
  - [ ] Assign
  - [ ] Book one
  - [ ] Complete profile
  - [ ] Diary
  - [ ] Done
  - [ ] Edit listing
  - [ ] Feed guide
  - [ ] Feed settings
  - [ ] Getting started
  - [ ] Manage
  - [ ] Manage all listings
  - [ ] Move enquiries on
  - [ ] Needs you today
  - [ ] Open Property feed
  - [ ] Open in my email
  - [ ] Open the inbox
  - [ ] Period
  - [ ] Set up your feed address
  - [ ] To do
  - [ ] Views and enquiries
  - [ ] Your average asking price against the market average

#### 2. Today  
`/dashboard/today`
- [ ] Opens and loads with no error (heading: "Today")
- Reads/writes: agent_events, properties
- Buttons, fields and links to find on the page:
  - [ ] Enquiries waiting for a reply
  - [ ] Tasks due
  - [ ] Your diary

#### 3. Calendar  
`/dashboard/calendar`
- [ ] Opens and loads with no error
- Uses: calendar-app
- Reads/writes: agent_profiles, properties
- Calls: /api/calendar/notify
- Buttons, fields and links to find on the page:
  - [ ] Agent workspace
  - [ ] Back to the workspace overview
  - [ ] Needs attention
  - [ ] Next
  - [ ] Next month
  - [ ] Previous
  - [ ] Previous month
  - [ ] Search
  - [ ] Search the calendar
  - [ ] Send text
  - [ ] Show
  - [ ] Team
  - [ ] View

#### 4. Tasks  
`/dashboard/tasks`
- [ ] Opens and loads with no error (heading: "Tasks")
- Purpose on screen: Things to do that are not appointments. Tasks with a date also show on the calendar.
- Uses: tasks-manager
- Reads/writes: agent_profiles, agent_tasks, agent_users, agents, enquiries, lettings_compliance, offers, valuation_requests, viewings
- Buttons, fields and links to find on the page:
  - [ ] Add a task
  - [ ] Add task
  - [ ] Chase the solicitor on 12 Oak Road
  - [ ] Done
  - [ ] Due
  - [ ] For
  - [ ] Task

#### 5. Contacts  
`/dashboard/contacts`
- [ ] Opens and loads with no error (heading: "Contacts")
- Purpose on screen: Your vendors, landlords, buyers and tenants in one list, with notes. Only people in your agency can see it. Homeverb does not contact anyone on this list.
- Uses: contacts-manager
- Reads/writes: agent_contacts
- Buttons, fields and links to find on the page:
  - [ ] Email
  - [ ] Name
  - [ ] Notes (only your team sees these)
  - [ ] Notes (optional)
  - [ ] Phone
  - [ ] Search contacts
  - [ ] Search name, email, phone or notes
  - [ ] Type

#### 6. Applicants  
`/dashboard/applicants`
- [ ] Opens and loads with no error (heading: "Applicants")
- Uses: applicants-manager
- Reads/writes: applicants
- Buttons, fields and links to find on the page:
  - [ ] Areas (towns or postcode districts, separated by
  - [ ] Bedrooms (at least)
  - [ ] Email
  - [ ] Looking to
  - [ ] Name
  - [ ] Newbury, RG14, RG20
  - [ ] Notes (optional)
  - [ ] Phone
  - [ ] Search applicants
  - [ ] Search name, email, area or notes
  - [ ] Type

#### 7. Enquiries  
`/dashboard/enquiries`
- [ ] Opens and loads with no error (heading: "Enquiries")
- Uses: enquiry-rows
- Database functions: agent_response_stats
- Reads/writes: agent_contacts, agent_profiles, agent_tasks, agent_users, agents, enquiries, lettings_compliance, offers, properties, reply_templates, valuation_requests, viewings
- Calls: /api/agent-draft
- Buttons, fields and links to find on the page:
  - [ ] Handled by
  - [ ] Private note (only your team sees this)
  - [ ] Remind me to follow up
  - [ ] Reply with a template
  - [ ] Stage

#### 8. Live chat  
`/dashboard/chat`
- [ ] Opens and loads with no error
- Uses: chat-inbox
- Database functions: chat_agent_assign, chat_agent_close, chat_agent_join, chat_agent_send, chat_heartbeat
- Reads/writes: branches, chat_messages, chat_presence, chat_sessions, chat_settings, properties, reply_templates
- Calls: /api/chat/attach
- Buttons, fields and links to find on the page:
  - [ ] Add or change replies
  - [ ] Add to viewings
  - [ ] Attach a PDF or photo
  - [ ] Attach a PDF or photo (10 MB at most)
  - [ ] Close chat
  - [ ] First name
  - [ ] Save
  - [ ] Send
  - [ ] Type your reply
  - [ ] Viewing date and time
  - [ ] Your name in chats
  - [ ] Your reply

#### 9. Viewings  
`/dashboard/viewings`
- [ ] Opens and loads with no error (heading: "Viewings")
- Purpose on screen: Book and track viewings. Today&apos;s bookings also show on your overview.
- Uses: viewings-manager
- Reads/writes: agent_tasks, agent_users, agents, enquiries, lettings_compliance, offers, properties, valuation_requests, viewings
- Buttons, fields and links to find on the page:
  - [ ] Date and time
  - [ ] Notes (optional)
  - [ ] Phone (optional)
  - [ ] Property
  - [ ] Visitor name

#### 10. Open houses  
`/dashboard/open-house`
- [ ] Opens and loads with no error (heading: "Open houses")
- Purpose on screen: Print a sign with a QR code. Visitors sign in on their own phone, and you get the list afterwards.
- Uses: open-house-manager
- Reads/writes: open_house_checkins, open_house_events, properties
- Buttons, fields and links to find on the page:
  - [ ] Download list
  - [ ] Ends
  - [ ] Listing
  - [ ] Print the sign
  - [ ] Starts

#### 11. Offers  
`/dashboard/offers`
- [ ] Opens and loads with no error (heading: "Offers")
- Purpose on screen: Offers sent from your listings, grouped by property. You decide what goes to the seller. Nothing is accepted on the buyer&apos;s side until you say so.
- Uses: offers-manager
- Reads/writes: agent_tasks, agent_users, agents, aml_checks, enquiries, lettings_compliance, offers, properties, sales_progress, valuation_requests, viewings
- Buttons, fields and links to find on the page:
  - [ ] Offer status
  - [ ] Private note
  - [ ] Reply to the buyer by

#### 12. Sales progression  
`/dashboard/progression`
- [ ] Opens and loads with no error (heading: "Sales progression")
- Purpose on screen: Track each sale from accepted offer to completion, and see at a glance which ones have gone quiet.
- Uses: progression-board
- Reads/writes: properties, sales_progress
- Buttons, fields and links to find on the page:
  - [ ] Agreed price (£)
  - [ ] Buyer
  - [ ] Buyer&apos;s solicitor
  - [ ] Chain
  - [ ] Notes
  - [ ] Property
  - [ ] Seller&apos;s solicitor
  - [ ] Stage
  - [ ] Start tracking
  - [ ] Target exchange
  - [ ] Track a sale
  - [ ] View sale timeline
  - [ ] e.g. buyer is chain-free

#### 13. Lettings dates  
`/dashboard/lettings`
- [ ] Opens and loads with no error (heading: "Lettings dates")
- Uses: lettings-manager
- Reads/writes: properties
- Buttons, fields and links to find on the page:
  - [ ] Address
  - [ ] Done
  - [ ] Due date
  - [ ] Note (optional)
  - [ ] Property
  - [ ] What

#### 14. Maintenance jobs  
`/dashboard/maintenance`
- [ ] Opens and loads with no error (heading: "Maintenance jobs")
- Purpose on screen: A simple record of repairs on the homes you manage: the issue, who is doing it, the cost and a note for the landlord. It does not take payments or contact contractors, and notes are not sent to anyone.
- Uses: maintenance-manager
- Reads/writes: maintenance_jobs, properties
- Buttons, fields and links to find on the page:
  - [ ] Address
  - [ ] Contractor
  - [ ] Cost (£)
  - [ ] Due
  - [ ] Issue
  - [ ] Leaking tap in kitchen
  - [ ] Note for the landlord (kept here, not sent)
  - [ ] Property
  - [ ] Status

#### 15. Sellers and landlords  
`/dashboard/vendors`
- [ ] Opens and loads with no error (heading: "Sellers and landlords")
- Purpose on screen: Every live listing with its private seller link. Open one to copy the link, write a note the seller will see, or print the report. Homeverb sends nothing to sellers: you pass on the link yourself.
- Database functions: agent_listing_stats
- Reads/writes: properties, vendor_updates
- Buttons, fields and links to find on the page:
  - [ ] Open seller page

#### 16. Area pack  
`/dashboard/area-pack`
- [ ] Opens and loads with no error (heading: "Area pack")
- Uses: print-button
- Reads/writes: hpi_latest
- Buttons, fields and links to find on the page:
  - [ ] Make pack
  - [ ] Postcode, for example LS6 1AB

#### 17. Branch comparison  
`/dashboard/branch-board`
- [ ] Opens and loads with no error (heading: "Branch comparison")
- Uses: branch-board-switch
- Database functions: agent_branch_board, set_branch_board

#### 18. Emails  
`/dashboard/emails`
- [ ] Opens and loads with no error (heading: "Emails")
- Uses: email-switches
- Database functions: set_agency_emails

#### 19. Broker referrals  
`/dashboard/referrals`
- [ ] Opens and loads with no error (heading: "Broker referrals")
- Purpose on screen: Buyers you have introduced to a mortgage broker. You see the stage only, never the buyer&apos;s finances. Refer a buyer from the Enquiries page.
- Reads/writes: broker_referrals

#### 20. Listings  
`/dashboard/listings`
- [ ] Opens and loads with no error
- Purpose on screen: Manage your property listings and BLM feeds
- Uses: status-badge
- Database functions: agent_listing_stats
- Reads/writes: blm_feeds, branches, properties
- Buttons, fields and links to find on the page:
  - [ ] Agent directory
  - [ ] Commercial agent profile
  - [ ] Edit
  - [ ] Last 30 days
  - [ ] Student lets
  - [ ] View
  - [ ] View listing

#### 21. Listing checks  
`/dashboard/listing-checks`
- [ ] Opens and loads with no error (heading: "Listing checks")
- Purpose on screen: A to-do list for your live homes. Homes with plenty of photos, a floorplan, an EPC rating and a full description are easier for buyers to judge. Click a home to fix it.
- Reads/writes: properties

#### 22. Bulk edit  
`/dashboard/bulk`
- [ ] Opens and loads with no error (heading: "Bulk edit")
- Uses: bulk-listings
- Database functions: bulk_update_properties, duplicate_property
- Reads/writes: properties
- Buttons, fields and links to find on the page:
  - [ ] Duplicate
  - [ ] Select all

#### 23. Quiet listings  
`/dashboard/quiet`
- [ ] Opens and loads with no error (heading: "Quiet listings")
- Reads/writes: properties
- Buttons, fields and links to find on the page:
  - [ ] Edit

#### 24. Past clients  
`/dashboard/past-clients`
- [ ] Opens and loads with no error (heading: "Past clients")
- Uses: past-clients
- Reads/writes: agent_contacts
- Buttons, fields and links to find on the page:
  - [ ] Email

#### 25. Day route  
`/dashboard/route`
- [ ] Opens and loads with no error (heading: "Day route")
- Uses: smart-day, print-button
- Reads/writes: properties
- Calls: /api/route-times?from=
- Buttons, fields and links to find on the page:
  - [ ] Show day
  - [ ] Map of the day with the road route, numbered stops
  - [ ] Timeline with drive time, spare time, Tight / Clash warnings, finish time
  - [ ] Open in Google Maps; Copy route
  - [ ] Running late: text the next visitor (uses SMS credits; asks to confirm)
  - [ ] Print button prints the timeline (the old plain table was replaced by it: same time, visitor, home, drive time, Directions via Google Maps)

#### 26. Viewing rota  
`/dashboard/rota`
- [ ] Opens and loads with no error (heading: "Viewing rota")
- Purpose on screen: Who is covering viewings over the next two weeks. Booked viewings that fall outside any shift are listed below so you can fill the gap. Only your team sees this.
- Uses: rota-manager
- Reads/writes: agent_profiles, properties, rota_shifts
- Buttons, fields and links to find on the page:
  - [ ] Add shift
  - [ ] Day
  - [ ] From
  - [ ] Note
  - [ ] Open viewings
  - [ ] Who
  - [ ] optional

#### 27. Student lets  
`/dashboard/student`
- [ ] Opens and loads with no error (heading: "Student lets")
- Purpose on screen: List student houses, individual rooms or purpose-built halls. Students search by university and see rent per person, per week.
- Uses: student-agent-form
- Buttons, fields and links to find on the page:
  - [ ] Add a student listing

### Winning instructions

#### 28. Buyer demand  
`/dashboard/demand`
- [ ] Opens and loads with no error (heading: "Buyer demand")
- Purpose on screen: What people on Homeverb have set alerts for in the places you list in. Counts only, with no names or contact details. Only your agency sees this page; it is never shown publicly or to other agencies.
- Database functions: agent_listing_stats, alert_match_params
- Reads/writes: properties
- Buttons, fields and links to find on the page:
  - [ ] To buy, by price
  - [ ] To rent, by monthly rent

#### 29. Valuations  
`/dashboard/valuations`
- [ ] Opens and loads with no error (heading: "Valuation requests")
- Purpose on screen: Owners who asked your agency for a valuation from your Homeverb page. Reply quickly: these are your next instructions.
- Uses: valuation-list
- Reads/writes: agent_profiles, agent_tasks, agent_users, agents, enquiries, lettings_compliance, offers, valuation_requests, viewings
- Buttons, fields and links to find on the page:
  - [ ] Private note
  - [ ] Stage
  - [ ] Comparables link on each request (`/dashboard/valuations/[id]/comparables`): map of sold prices nearby, radius / period / type filters, summary, print

#### 30. Viewing feedback  
`/dashboard/feedback`
- [ ] Opens and loads with no error (heading: "Viewing feedback")
- Purpose on screen: Feedback you log after viewings is gathered here, ready to copy into an update for the vendor.
- Uses: feedback-summary
- Reads/writes: properties, viewing_feedback

#### 31. Reviews  
`/dashboard/reviews`
- [ ] Opens and loads with no error (heading: "Customer reviews")
- Purpose on screen: Reviews are the first thing sellers and landlords read. Each one comes from a link you send, so every review is from someone you invited.
- Uses: reviews-manager
- Database functions: create_review_invite, reply_to_review
- Reads/writes: agency_reviews, agent_profiles
- Buttons, fields and links to find on the page:
  - [ ] About
  - [ ] Mrs Patel, 14 Elm Road
  - [ ] Public reply
  - [ ] Reply publicly (optional)
  - [ ] They were a
  - [ ] Who is it for? (only you see this)

#### 32. Where enquiries come from  
`/dashboard/leads`
- [ ] Opens and loads with no error (heading: "Where enquiries come from")
- Purpose on screen: A private report on the enquiries sent to your agency through Homeverb. Only your team sees it. It is not compared with other agents and is not shown publicly.
- Database functions: agent_lead_sources, agent_leads_by_branch

#### 33. Reply templates  
`/dashboard/templates`
- [ ] Opens and loads with no error (heading: "Reply templates")
- Uses: templates-manager
- Reads/writes: reply_templates
- Buttons, fields and links to find on the page:
  - [ ] Cancel
  - [ ] Name
  - [ ] Reply text

#### 34. Marketing  
`/dashboard/marketing`
- [ ] Opens and loads with no error (heading: "Marketing")
- Purpose on screen: Links and tools to send buyers and sellers to your Homeverb pages.
- Uses: copy-field
- Database functions: agent_profile_stats
- Reads/writes: properties
- Buttons, fields and links to find on the page:
  - [ ] Add one
  - [ ] Link
  - [ ] Open the poster
  - [ ] Property feed

### Agency

#### 35. Agency profile  
`/dashboard/profile`
- [ ] Opens and loads with no error (heading: "Your agency profile")
- Purpose on screen: This is the page buyers, sellers and landlords see when they look you up on Homeverb. A complete profile gets you more valuation requests.
- Uses: agency-profile-form
- Reads/writes: properties
- Buttons, fields and links to find on the page:
  - [ ] 1.2% including VAT, no sale no fee
  - [ ] 1998
  - [ ] About your agency
  - [ ] Add photos
  - [ ] Areas you cover
  - [ ] Chelsea, Fulham, Kensington, SW3, SW10
  - [ ] Email for enquiries
  - [ ] Facebook
  - [ ] Feature one listing at the top of your page
  - [ ] Fee for letting
  - [ ] Fee for selling
  - [ ] Full management 10% including VAT
  - [ ] Independent estate agents in Chelsea since 1998
  - [ ] Instagram
  - [ ] Introduction video (YouTube or Vimeo link)
  - [ ] LinkedIn
  - [ ] Phone
  - [ ] Tagline
  - [ ] Upload cover photo
  - [ ] Upload logo
  - [ ] View your public page
  - [ ] Website
  - [ ] Year founded
  - [ ] https://www.youtube.com/watch?v=…
  - [ ] www.youragency.co.uk

#### 36. Team  
`/dashboard/team`
- [ ] Opens and loads with no error (heading: "Your team")
- Purpose on screen: Each person gets their own public page. Link them to listings so buyers see a real name and face, and so each agent can be found in search.
- Reads/writes: agent_profiles, properties
- Buttons, fields and links to find on the page:
  - [ ] Edit
  - [ ] View

#### 37. Team workload  
`/dashboard/load`
- [ ] Opens and loads with no error (heading: "Team workload")
- Purpose on screen: Viewings per person for the week. To move one, open it in the calendar and change who it is with.
- Reads/writes: agent_profiles, properties
- Buttons, fields and links to find on the page:
  - [ ] Next week
  - [ ] Previous week
  - [ ] This week
  - [ ] Week

#### 38. ID and AML checklist  
`/dashboard/compliance`
- [ ] Opens and loads with no error (heading: "ID and AML checklist")
- Purpose on screen: Tick off each client&apos;s checks. The Offers page warns you if a buyer&apos;s checks are not finished.
- Uses: aml-manager
- Reads/writes: aml_checks
- Buttons, fields and links to find on the page:
  - [ ] Add a client
  - [ ] Add client
  - [ ] Client name
  - [ ] Email (used to match their offers)
  - [ ] Notes
  - [ ] Notes, for example where the documents are kept
  - [ ] Role
  - [ ] Search clients

#### 39. SMS credits  
`/dashboard/sms`
- [ ] Opens and loads with no error (heading: "SMS credits")
- Purpose on screen: Text visitors from the calendar, for example when you are running late for a viewing.
- Uses: sms-manager
- Reads/writes: agency_sms, sms_ledger, sms_messages, sms_packs
- Buttons, fields and links to find on the page:
  - [ ] Balance
  - [ ] Buy credits
  - [ ] Credit history
  - [ ] Texts sent

#### 40. Property feed  
`/dashboard/feeds`
- [ ] Opens and loads with no error (heading: "Property Feed")
- Purpose on screen: Manage your BLM property feed connection.
- Uses: feed-alerts, feed-key, subscription-actions, feed-checker
- Database functions: ensure_my_feed, my_agency_billing, rotate_feed_token
- Reads/writes: blm_feeds, feed_attempts, properties
- Calls: /api/feed-check, /api/feed/
- Buttons, fields and links to find on the page:
  - [ ] Feed guide
  - [ ] Open Property feed
  - [ ] Read the feed guide
  - [ ] Subscription
  - [ ] What it costs and how it works

#### 41. Subscription  
`/dashboard/subscription`
- [ ] Opens and loads with no error (heading: "Subscription")
- Purpose on screen: How your agency pays for Homeverb, and how to set up or change the Direct Debit.
- Uses: subscription-actions
- Database functions: my_agency_billing

#### 42. Export your data  
`/dashboard/export`
- [ ] Opens and loads with no error (heading: "Export your data")
- Purpose on screen: Your data is yours. Download any of it as a spreadsheet (CSV) whenever you like. It opens in Excel, Numbers or Google Sheets.
- Buttons, fields and links to find on the page:
  - [ ] Download CSV

#### 44. Patch map (added Dec 2026)
`/dashboard/map`
- [ ] Opens and loads with no error (heading: "Patch map")
- [ ] Every live listing shown as a price pin, coloured by status (available, under offer, let agreed)
- [ ] Tabs: All, For sale, To let, Under offer; search by address; branch filter (when more than one branch)
- [ ] Click a pin: card with photo, price, address, enquiries / views / saves (30 days), View and Edit links
- [ ] "In this view" list follows the map; clicking a row flies to the pin
- [ ] Listings with no position are counted as "without a position"

#### 45. Sold prices (added Dec 2026)
`/dashboard/sold-prices`
- [ ] Opens and loads with no error (heading: "Sold prices")
- [ ] Search box suggests addresses, streets and postcodes as you type; picking one shows the sales on that street or postcode
- [ ] Same filters as the public page: property type, min and max price, sold from and to, tenure, new build, sort; Clear filters; 50 per page with Previous and Next
- [ ] Town search shows its postcode districts; a district (for example M20) shows latest sales, its sectors and streets
- [ ] Sales list newest first with change since the previous sale at that address; link to each home's history page
- [ ] Price summary (median, average, lowest, highest, by type), median price by year chart, local 12-month trend; Land Registry credit line; "not a valuation" wording; Print
- [ ] "Near your listings": sales this year in each live listing's postcode sector
- [ ] Each address opens its history inside the dashboard (`/dashboard/sold-prices/home/[pc]/[addr]`): every sale with change and chart, other sales on the street (type and period chips), middle price by year, Print; no jump to the public site

#### 43. Your questions  
`/dashboard/questions`
- [ ] Opens and loads with no error (heading: "Your questions")
- Purpose on screen: Questions you sent to the Homeverb team from the Help panel, and the replies. Replies are also emailed to the address you used.
- Database functions: my_support_requests

#### 46. Control panel (added Dec 2026)
`/dashboard/control`
- [ ] Opens and loads with no error (heading: "Control panel")
- [ ] Agency header: logo or initials, name, branches, feed state, homes; shortcut tiles for Subscription and Team
- [ ] Tools tab: a tile for every tool page, grouped; red badges for waiting enquiries, viewing requests, offers, valuations, tasks due
- [ ] Settings tab: Agency, Messages and Your data tiles
- [ ] Search box filters tiles across both tabs; Enter opens the first match
- [ ] "All tools" link in the top bar and "Control panel" link in the sidebar

### Slide-out panels (new look, added Dec 2026)
- [ ] Enquiries: click a row, the full enquiry card (stage, reply with template, draft a reply, remind me, save contact, handled by, refer to broker) opens in a slide-out; Esc, X or click outside closes it
- [ ] Listings: click a card, image, title or View: slide-out with photo, price, 30-day stats, details, tools (matching applicants, window card, brochure, documents, open viewing sign-in, bulk edit), Edit listing, View public page, Open full page; Ctrl or Cmd click still opens the full page
- [ ] Viewings: click a viewing: details, Day route link, listing link, Running late text (confirm first, 1 SMS credit), Confirm / Decline / Done / No show / Cancel, Open in calendar
- [ ] Applicants: click a person: details, mark contacted, pause, done, delete in a slide-out; "+ New applicant" opens the add form as a slide-out
- [ ] Offers: click an offer: status, buyer position, conditions, reply, reply-by time, private note in a slide-out (AML and sales-tracking prompts unchanged)
- [ ] Valuations: click a request: stage, contact, reason, note, Sold prices nearby link in a slide-out
- [ ] Tasks: click a task: edit title, notes, due date and who it is for; mark done; delete (the quick add form stays on the page)
- [ ] All slide-outs are frosted glass; Esc, X or click outside closes
- [ ] Sold prices: click an address: quick history, chart, street median, Open full history, Print, All sales on this street

### Pages not in the sidebar (reached by a link from another page)

- [ ] `/dashboard/claim` (Find your agency) – functions: claim_agency, create_agency, waiting_valuation_count
- [ ] `/dashboard/commercial` (Commercial agent profile)
- [ ] `/dashboard/listings/[id]/brochure` (Brochure and social posts)
- [ ] `/dashboard/listings/[id]/documents` (Document pack) – functions: set_doc_link
- [ ] `/dashboard/listings/[id]/edit` (Edit commercial listing) – functions: alert_match_params
- [ ] `/dashboard/listings/[id]/matches` (Matching applicants) – functions: applicant_matches
- [ ] `/dashboard/listings/[id]` – functions: agent_listing_stats, feature_property, schedule_listing
- [ ] `/dashboard/listings/[id]/report` (Vendor report) – functions: get_report_token, set_offer_seller_visible, vendor_offers_by_token, vendor_report_by_token, vendor_updates_by_token
- [ ] `/dashboard/listings/[id]/sign-in`
- [ ] `/dashboard/listings/[id]/window-card`
- [ ] `/dashboard/listings/new-commercial` (Add a commercial listing)
- [ ] `/dashboard/listings/new-student` (Add a student listing)
- [ ] `/dashboard/listings/new` (Add a listing)
- [ ] `/dashboard/login` (signed-out pages: sign in / sign up, no shell)
- [ ] `/dashboard/marketing/poster`
- [ ] `/dashboard/open-house/[id]/sign` (Welcome to)
- [ ] `/dashboard/progression/[id]`
- [ ] `/dashboard/signup` (signed-out pages: sign in / sign up, no shell)
- [ ] `/dashboard/team/[id]`
- [ ] `/dashboard/team/new` (Add a team member)
- [ ] `/dashboard/university` (List your university’s accommodation) – functions: claim_university

## 3. API and file routes the dashboard depends on

- [ ] `/dashboard/export/[kind]` : CSV/data downloads from 'Export your data'
- [ ] `/api/feed/[token]` : the BLM property feed upload (now returns 402 when subscriptions are on and the agency is locked)
- [ ] `/api/feed-check` : feed checker
- [ ] `/api/agent-draft` : AI draft replies
- [ ] `/api/auth/dashboard-login`, `/api/auth/dashboard-signup` : sign-in and sign-up

## 4. Subscription and Direct Debit (new this week)

- [ ] Sidebar link 'Subscription' (Agency group)
- [ ] Subscription page: status, branch count, price (£255 + VAT per branch per month), free-until date, how Direct Debit works
- [ ] 'Subscriptions are not switched on yet' message while the switch is off
- [ ] 'Set up Direct Debit' opens the embedded form inside the page (hosted Stripe fallback if no publishable key)
- [ ] 'Manage billing' opens the Stripe portal
- [ ] Property feed page: amber locked panel with the same actions, only when switch is on and agency is locked
- [ ] Property feed page: 'Subscription' link when switch is on and not locked
- [ ] Admin area (not the agents dashboard): Agent subscriptions page and its sidebar link

## 5. Settings and behaviours that are easy to lose

- [ ] Dark theme choice remembered between visits
- [ ] Badge counts on the sidebar
- [ ] Ctrl K jump search
- [ ] Keyboard focus rings and tab order on forms
- [ ] Every form still saves and shows its success or error message
- [ ] Every table still sorts, filters, searches and paginates as before
- [ ] Every empty state still shows its guidance text
- [ ] Print and PDF outputs unchanged
- [ ] Mobile layout: sidebar drawer, tables scroll sideways rather than hiding columns
- [ ] Signed-out redirect to /dashboard/login still works
- [ ] Links in emails and texts that point into the dashboard still land on the right page

## 6. Moved, renamed or removed in the re-skin

None so far. Anything listed here needs the owner's sign-off first.

## 7. Review log

| Date | Section | Result | Notes |
|---|---|---|---|
| | | | |
