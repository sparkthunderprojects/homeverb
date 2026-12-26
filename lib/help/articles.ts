import type { HelpArticle } from './types';
import { START_ARTICLES, LISTING_ARTICLES } from './articles-start';
import { FEED_ARTICLES } from './articles-feed';
import { ENQUIRY_ARTICLES, OFFER_ARTICLES, PROFILE_ARTICLES, TOOL_ARTICLES, ACCOUNT_ARTICLES, BROKER_ARTICLES } from './articles-work';

export const HELP_ARTICLES: HelpArticle[] = [
  ...START_ARTICLES, ...LISTING_ARTICLES, ...FEED_ARTICLES, ...ENQUIRY_ARTICLES, ...OFFER_ARTICLES,
  ...PROFILE_ARTICLES, ...TOOL_ARTICLES, ...ACCOUNT_ARTICLES, ...BROKER_ARTICLES,
];

export const articleBySlug = (slug: string) => HELP_ARTICLES.find((a) => a.slug === slug);

/** Which articles to suggest on each dashboard page (longest matching prefix wins). */
export const PAGE_HELP: [string, string[]][] = [
  ['/dashboard/listings/new', ['add-a-listing', 'photos', 'leasehold-details']],
  ['/dashboard/listings', ['listing-statuses', 'listing-completeness', 'delete-or-withdraw', 'reduce-a-price']],
  ['/dashboard/feeds', ['connect-your-feed', 'feed-no-file-7-days', 'feed-rejected-401', 'feed-check-your-file']],
  ['/dashboard/enquiries', ['enquiry-stages', 'response-time-badge', 'refer-to-broker']],
  ['/dashboard/viewings', ['online-viewing-times', 'confirm-a-viewing', 'calendar-basics']],
  ['/dashboard/calendar', ['calendar-basics', 'calendar-subscribe', 'running-late-text']],
  ['/dashboard/offers', ['offers-how-they-work', 'sales-progression', 'aml-checklist']],
  ['/dashboard/progression', ['sales-progression', 'offers-how-they-work']],
  ['/dashboard/referrals', ['refer-to-broker']],
  ['/dashboard/valuations', ['valuation-requests', 'calendar-basics']],
  ['/dashboard/reviews', ['reviews']],
  ['/dashboard/marketing', ['marketing-tools', 'page-views']],
  ['/dashboard/profile', ['agency-profile', 'awaiting-approval']],
  ['/dashboard/team', ['team-profiles', 'team-workload']],
  ['/dashboard/load', ['team-workload']],
  ['/dashboard/sms', ['sms-credits', 'running-late-text']],
  ['/dashboard/compliance', ['aml-checklist']],
  ['/dashboard/demand', ['buyer-demand']],
  ['/dashboard/feedback', ['viewing-feedback', 'vendor-report']],
  ['/dashboard/tasks', ['tasks-and-today']],
  ['/dashboard/today', ['tasks-and-today', 'quiet-listings']],
  ['/dashboard/claim', ['claim-your-agency', 'agency-not-listed']],
  ['/dashboard/student', ['student-listings']],
  ['/dashboard/commercial', ['commercial-listings']],
  ['/dashboard', ['getting-started-checklist', 'dashboard-guide', 'why-listings-not-public']],
  ['/broker', ['broker-sign-up', 'broker-verification', 'broker-referrals']],
  ['/feed-guide', ['connect-your-feed', 'send-feed-to-supplier', 'feed-rejected-401']],
];

export function helpForPath(path: string): string[] {
  const hit = PAGE_HELP.filter(([p]) => path === p || path.startsWith(p + '/')).sort((a, b) => b[0].length - a[0].length)[0];
  return hit ? hit[1] : ['dashboard-guide', 'contact-the-team'];
}
