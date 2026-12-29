/**
 * Keyword box and "include / exclude / show only" switches, shared by the search page,
 * the filter drawer and the saved-search matcher so they always agree.
 *
 * Keywords: words are all required; "double garage" in quotes is one phrase;
 * a leading minus (-studio or -"top floor") excludes homes that mention it.
 * Commas still work as separators, as they did before.
 */

export interface KeywordTerms {
  include: string[];
  exclude: string[];
}

const MAX_EACH = 5;
const MAX_LEN = 40;

const clean = (s: string) => s.replace(/[,()%*\\"_]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_LEN);

export function parseKeywords(raw: string | null | undefined): KeywordTerms {
  const out: KeywordTerms = { include: [], exclude: [] };
  const text = String(raw ?? '').slice(0, 300);
  // -"quoted phrase" | "quoted phrase" | -word | word
  const re = /(-?)"([^"]*)"|(-?)([^\s,"]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const neg = (m[1] || m[3]) === '-';
    const term = clean((m[2] ?? m[4] ?? '').toLowerCase());
    if (term.length < 2) continue;
    const list = neg ? out.exclude : out.include;
    if (list.length < MAX_EACH && !list.includes(term)) list.push(term);
  }
  return out;
}

/** How a switch row can be set. 'include' means the switch is not used. */
export type Mode = 'include' | 'exclude' | 'only';

/** URL value: 1 = show only, 0 = exclude, anything else (or missing) = include. */
export function modeFromParam(v: string | null | undefined): Mode {
  return v === '1' ? 'only' : v === '0' ? 'exclude' : 'include';
}

export function modeToParam(m: Mode): '1' | '0' | null {
  return m === 'only' ? '1' : m === 'exclude' ? '0' : null;
}

/**
 * Homes carry a yes/no column for new builds. The other three have no column, so they are found by
 * the wording in the title and description (agents choose their own words).
 */
export const TEXT_SWITCHES = {
  shared_ownership: { label: 'Shared ownership', terms: ['shared ownership'] },
  retirement: { label: 'Retirement homes', terms: ['retirement', 'over 55'] },
  auction: { label: 'Auction', terms: ['auction'] },
} as const;

export type TextSwitch = keyof typeof TEXT_SWITCHES;
export const TEXT_SWITCH_KEYS = Object.keys(TEXT_SWITCHES) as TextSwitch[];

/** Same wording test the search page runs in the database, for matching a single home in code. */
export function mentionsAny(p: { title?: unknown; description?: unknown }, terms: readonly string[]): boolean {
  const text = `${String(p.title ?? '')} ${String(p.description ?? '')}`.toLowerCase();
  return terms.some((t) => text.includes(t));
}
