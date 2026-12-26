/** Shared shapes and labels for place profiles (area guides for towns, cities and villages). */
export const PLACE_SECTIONS: { key: string; label: string }[] = [
  { key: 'introduction', label: 'Introduction' },
  { key: 'history', label: 'History' },
  { key: 'geography', label: 'Where it is' },
  { key: 'economy', label: 'Economy' },
  { key: 'education', label: 'Schools and education' },
  { key: 'transport', label: 'Getting around' },
  { key: 'amenities', label: 'Shops and local services' },
  { key: 'culture', label: 'Things to see' },
  { key: 'living', label: 'Living here' },
];

export type PlaceSource = { name: string; url: string; used_for?: string[] };
export type PlaceProfile = {
  slug: string; place_id: string; name: string; place_type: string; county: string; local_authority: string;
  latitude: number | null; longitude: number | null; status: 'queued' | 'draft' | 'approved' | 'rejected'; priority: number;
  summary: string | null; sections: Record<string, string>; facts: { label: string; value: string }[];
  lists: { things_to_see?: { name: string; note?: string }[]; getting_around?: { mode: string; text: string }[]; housing?: { name: string; note?: string }[] };
  population: { figure?: string; year?: string; geography?: string; source_url?: string } | null;
  nearby: { name: string; slug?: string | null }[]; seo: { title?: string; description?: string } | null; sources: PlaceSource[];
  word_count: number; check_report: { ok: boolean; words?: number; problems: string[] } | null; review_note: string | null;
  drafted_at: string | null; approved_at: string | null; updated_at: string;
};
export const PLACE_COLS = 'slug, place_id, name, place_type, county, local_authority, latitude, longitude, status, priority, summary, sections, facts, lists, population, nearby, seo, sources, word_count, check_report, review_note, drafted_at, approved_at, updated_at';
export const paras = (t: string) => (t || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
