// Helpers for school pages. School data is built by scripts/build-places.py into public/places (cells for the map,
// public/places/sd for each school's own record). Ids are a nation letter plus that nation's own school number.
import { SITE_URL } from '@/lib/site';

export const SCHOOLS_SNAPSHOT = '24 December 2026';

export type SchoolRecord = {
  n: string; k: 'e' | 's' | 'w' | 'n'; c: string; t: string; p: string; a: string; u: number; lat: number; lng: number; pc: string;
  cap?: number; g?: string; r?: string; ad?: string; tr?: string; la?: string; w?: string; tel?: string;
  /** 1 or 0 only where the source says yes or no; absent when the nation's data does not cover it */
  six?: 0 | 1; nur?: 0 | 1; brd?: 0 | 1;
  ad1?: string[];
};

export function slugify(s: string) {
  return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
export const schoolPath = (name: string, id: string) => `/schools/${slugify(name)}-${id}`;
export function idFromSlug(slug: string): string | null {
  const m = /-([eswn]\d{1,9})$/.exec(slug);
  return m ? m[1] : null;
}
export const bucketOf = (id: string) => id.slice(1).padStart(3, '0').slice(-3);

export const NATIONS = {
  e: { name: 'England', source: 'Get Information about Schools, Department for Education' },
  s: { name: 'Scotland', source: 'Scottish School Roll and Locations, Scottish Government' },
  w: { name: 'Wales', source: 'Maintained schools data, Welsh Government' },
  n: { name: 'Northern Ireland', source: 'Department of Education (Northern Ireland)' },
} as const;

/** Each nation has its own inspectorate. England and Wales link straight to the school; Scotland and Northern Ireland to the search. */
export function inspectionLink(id: string): { label: string; href: string } | null {
  const code = id.slice(1);
  switch (id[0]) {
    case 'e': return { label: 'Ofsted inspection reports', href: `https://reports.ofsted.gov.uk/provider/21/${code}` };
    case 'w': return { label: 'Estyn inspection reports', href: `https://www.estyn.gov.wales/provider/${code}` };
    case 's': return { label: 'Education Scotland inspection reports (search for this school)', href: 'https://education.gov.scot/inspection-and-review/find-an-inspection-report/' };
    case 'n': return { label: 'Education and Training Inspectorate reports', href: 'https://www.etini.gov.uk/' };
    default: return null;
  }
}

/** Server-side read of a school's record from the static files. Cached for a day. */
export async function loadSchool(id: string): Promise<SchoolRecord | null> {
  try {
    const res = await fetch(`${SITE_URL}/places/sd/${bucketOf(id)}.json`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(5000) } as RequestInit);
    if (!res.ok) return null;
    const j = (await res.json()) as Record<string, SchoolRecord>;
    return j[id] || null;
  } catch {
    return null;
  }
}

/** Nearby schools for the "other schools" list, read from the static map cells on the server. */
export async function loadNearbySchools(lat: number, lng: number, selfId: string, n = 8) {
  const keys = new Set<string>();
  for (const dl of [-0.12, 0, 0.12]) for (const dg of [-0.18, 0, 0.18]) keys.add(`${Math.floor((lat + dl) / 0.5)}_${Math.floor((lng + dg) / 0.5)}`);
  const rows = (
    await Promise.all(
      Array.from(keys).map((k) =>
        fetch(`${SITE_URL}/places/schools/${k}.json`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(5000) } as RequestInit)
          .then((r) => (r.ok ? (r.json() as Promise<any[][]>) : []))
          .catch(() => [] as any[][]),
      ),
    )
  ).flat();
  const R = 3958.8;
  const rad = (d: number) => (d * Math.PI) / 180;
  return rows
    .filter((r) => r[8] !== selfId)
    .map((r) => {
      const h = Math.sin(rad(r[0] - lat) / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(r[0])) * Math.sin(rad(r[1] - lng) / 2) ** 2;
      return { name: r[2] as string, phase: r[3] as string, type: r[4] as string, id: r[8] as string, miles: 2 * R * Math.asin(Math.sqrt(h)) };
    })
    .filter((r) => r.miles <= 3)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, n);
}

// ---------- school profiles (claimed pages) ----------
export type SchoolEvent = { title: string; date: string; time?: string; note?: string; link?: string };
export type SchoolProfile = {
  about?: string; clubs?: string; facilities?: string;
  admissions_email?: string; admissions_phone?: string; admissions_url?: string; prospectus_url?: string;
  events?: SchoolEvent[];
};
export type SchoolImage = { id: string; url: string; kind: 'logo' | 'photo'; caption: string | null; status?: 'pending' | 'approved' | 'rejected' };

/** Only ever put http(s) links in an href. */
export const safeUrl = (u?: string | null) => (u && /^https?:\/\/[^\s<>"]+$/i.test(u) ? u : null);

/** The domain of an address, ignoring a leading www. */
export const domainOf = (s?: string | null) => {
  if (!s) return '';
  try { return new URL(/^https?:\/\//i.test(s) ? s : `http://${s}`).hostname.replace(/^www\./i, '').toLowerCase(); } catch { return ''; }
};

/** Does the email's domain belong to the school's website? (a subdomain of the school's site counts too) */
export function emailMatchesSchool(email: string, website?: string | null) {
  const e = (email.split('@')[1] || '').toLowerCase();
  const w = domainOf(website);
  if (!e || !w) return false;
  return e === w || e.endsWith(`.${w}`);
}

export const upcomingEvents = (events?: SchoolEvent[]) => {
  const today = new Date().toISOString().slice(0, 10);
  return (events || []).filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
};
