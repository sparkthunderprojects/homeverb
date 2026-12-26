export type HelpCategory = 'start' | 'listings' | 'feed' | 'enquiries' | 'offers' | 'profile' | 'tools' | 'account' | 'brokers';

/**
 * body is a small markup, blocks separated by a blank line:
 *   "## Heading"   a sub heading
 *   "- item"       lines starting with "- " make a bullet list
 *   "1. item"      lines starting with "1. " make a numbered list
 *   anything else  a paragraph
 * Write only what the product really does. No prices, no promised times, no legal or tax advice.
 */
export type HelpArticle = {
  slug: string;
  category: HelpCategory;
  audience: 'agents' | 'brokers';
  title: string;
  summary: string;
  keywords: string;
  body: string;
  related?: string[];
};

export const HELP_CATEGORIES: { key: HelpCategory; label: string; blurb: string; audience: 'agents' | 'brokers' }[] = [
  { key: 'start', label: 'Getting started', blurb: 'Claim your agency, get approved and find your way round.', audience: 'agents' },
  { key: 'listings', label: 'Listings', blurb: 'Add, edit, reduce, withdraw and complete your listings.', audience: 'agents' },
  { key: 'feed', label: 'Property feed', blurb: 'Send your listings from your software, and fix problems.', audience: 'agents' },
  { key: 'enquiries', label: 'Enquiries and viewings', blurb: 'Replies, viewings, the calendar and text messages.', audience: 'agents' },
  { key: 'offers', label: 'Offers and sales', blurb: 'Offers, sales progression, valuations and referrals.', audience: 'agents' },
  { key: 'profile', label: 'Your agency page and team', blurb: 'Your public page, team profiles and reviews.', audience: 'agents' },
  { key: 'tools', label: 'Marketing and insight', blurb: 'Posters, links, page views and buyer demand.', audience: 'agents' },
  { key: 'account', label: 'Account and billing', blurb: 'Prices, billing and how to reach the Homeverb team.', audience: 'agents' },
  { key: 'brokers', label: 'Mortgage brokers', blurb: 'Joining, verification, referrals and the broker area.', audience: 'brokers' },
];
