import { HELP_ARTICLES } from './articles';
import type { HelpArticle } from './types';

const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'is', 'are', 'my', 'me', 'i', 'we', 'it', 'how', 'do', 'does', 'can', 'what', 'why', 'where', 'when', 'with', 'have', 'has', 'not', 'this', 'that', 'you', 'your', 'be', 'at', 'from', 'but', 'get', 'there', 'they', 'our']);
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, '');
const tokens = (q: string) => Array.from(new Set(q.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)).map(stem))).filter(Boolean);

/** Rank articles for a question. Plain word matching, no AI and no database. */
export function searchHelp(q: string, audience?: 'agents' | 'brokers', limit = 3): HelpArticle[] {
  const ts = tokens(q);
  if (!ts.length) return [];
  const scored = HELP_ARTICLES.filter((a) => !audience || a.audience === audience).map((a) => {
    const title = a.title.toLowerCase(), kw = a.keywords.toLowerCase(), sum = a.summary.toLowerCase(), body = a.body.toLowerCase();
    let s = 0;
    for (const t of ts) {
      if (title.includes(t)) s += 4;
      if (kw.includes(t)) s += 3;
      if (sum.includes(t)) s += 2;
      if (body.includes(t)) s += 1;
    }
    return { a, s };
  }).filter((x) => x.s >= 4).sort((x, y) => y.s - x.s);
  return scored.slice(0, limit).map((x) => x.a);
}

export const toText = (a: HelpArticle) => `# ${a.title} (https://homeverb.co.uk/360/help/${a.slug})\n${a.body}`;
