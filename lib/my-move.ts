/** My move: the stages and checklist a buyer ticks off themselves. Nothing here is worked out from other data, and nothing is advice. */
export const MOVE_STAGES: { key: string; label: string }[] = [
  { key: 'searching', label: 'Searching' },
  { key: 'viewing', label: 'Viewing' },
  { key: 'offer_made', label: 'Offer made' },
  { key: 'offer_accepted', label: 'Offer accepted' },
  { key: 'legal', label: 'Legal work' },
  { key: 'exchange', label: 'Exchange' },
  { key: 'completion', label: 'Completion' },
];
export const MOVE_STAGE_KEYS = MOVE_STAGES.map((s) => s.key);

export type MoveItem = { key: string; title: string; links: { label: string; href: string }[] };
export const MOVE_ITEMS: MoveItem[] = [
  { key: 'costs', title: 'Work out the costs of buying', links: [{ label: 'Stamp duty calculator', href: '/stamp-duty-calculator' }, { label: 'Buying checklist', href: '/buying-checklist' }] },
  { key: 'mortgage', title: 'Get a mortgage agreement in principle', links: [{ label: 'Mortgage calculator', href: '/mortgage-calculator' }, { label: 'Mortgage brokers', href: '/mortgage-brokers' }] },
  { key: 'viewings', title: 'Book viewings', links: [{ label: 'Search homes for sale', href: '/properties?listing_type=sale' }] },
  { key: 'offer', title: 'Make an offer', links: [] },
  { key: 'conveyancer', title: 'Choose a conveyancer', links: [{ label: 'Conveyancers', href: '/conveyancers' }] },
];
export const MOVE_ITEM_KEYS = MOVE_ITEMS.map((i) => i.key);

export const OFFER_LABEL: Record<string, string> = { new: 'Sent to the agent', passed_on: 'Passed to seller', countered: 'Countered', accepted: 'Accepted', rejected: 'Refused', withdrawn: 'Withdrawn' };
export const VIEWING_LABEL: Record<string, string> = { requested: 'Requested', booked: 'Booked', cancelled: 'Cancelled', completed: 'Viewed', no_show: 'Missed' };
