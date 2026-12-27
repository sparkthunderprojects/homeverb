export type Article = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  topic: string;
  sort_order: number;
  scope: string;
  intro: string;
  summary: string[];
  body: string;
  faqs: { q: string; a: string }[];
  sources: { title: string; url: string }[];
  related: string[];
  cover_url: string | null;
  status: 'draft' | 'published';
  checked_on: string;
  published_at: string | null;
  author: string | null;
  created_at: string;
  updated_at: string;
};

export const ARTICLE_COLUMNS =
  'id,slug,title,description,category,topic,sort_order,scope,intro,summary,body,faqs,sources,related,cover_url,status,checked_on,published_at,author,created_at,updated_at';
export const ARTICLE_LIST_COLUMNS = 'slug,title,description,category,topic,sort_order,cover_url,checked_on,published_at';

export const DEFAULT_CATEGORIES = ['Buying', 'Selling', 'Renting', 'Mortgages', 'News'];

const strip = (s: string) =>
  s.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*#>|`_-]/g, ' ');

export function readMinutes(a: Pick<Article, 'body' | 'intro'>): number {
  const words = strip(`${a.intro} ${a.body}`).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export const longDate = (iso: string) =>
  new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });

export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
