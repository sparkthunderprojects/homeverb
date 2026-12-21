import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Read-only Supabase client for public pages (no cookies, anonymous).
 * Every database read is cached: in this worker's memory first, then in Cloudflare's shared cache,
 * so a popular page costs one database call per TTL instead of one per visitor.
 * If the database is slow or down it serves the last good copy instead of making visitors wait.
 */
const FRESH_MS = 120_000;       // serve from cache without asking the database
const STALE_MS = 6 * 3600_000;  // keep an old copy this long as a fallback
const ORIGIN_TIMEOUT_MS = 7000;

type Entry = { at: number; status: number; headers: [string, string][]; body: string | null };
const mem = new Map<string, Entry>();
const inflight = new Map<string, Promise<Entry | null>>();
const KEEP = ['content-type', 'content-range', 'content-profile'];

function edgeCache(): Cache | null {
  try { return (globalThis as any).caches?.default ?? null; } catch { return null; }
}
async function hash(s: string) {
  const b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const toResponse = (e: Entry) => new Response(e.body, { status: e.status, headers: e.headers });

async function fetchOrigin(req: Request): Promise<Entry | null> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ORIGIN_TIMEOUT_MS);
  try {
    const res = await fetch(req, { signal: ctl.signal });
    if (!res.ok) return null;
    const body = req.method === 'HEAD' ? null : await res.text();
    return { at: Date.now(), status: res.status, headers: KEEP.flatMap((k) => (res.headers.get(k) ? [[k, res.headers.get(k)!] as [string, string]] : [])), body };
  } catch { return null; } finally { clearTimeout(t); }
}

async function cachedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const req = new Request(input, init);
  if ((req.method !== 'GET' && req.method !== 'HEAD') || !req.url.includes('/rest/v1/')) return fetch(req);

  const key = await hash(`${req.method}|${req.url}|${req.headers.get('accept-profile') || ''}|${req.headers.get('prefer') || ''}|${req.headers.get('accept') || ''}`);
  const now = Date.now();

  let e = mem.get(key);
  if (e && now - e.at < FRESH_MS) return toResponse(e);

  const cache = edgeCache();
  const cacheReq = new Request(`https://cache.homeverb.internal/${key}`);
  if (!e && cache) {
    try {
      const hit = await cache.match(cacheReq);
      if (hit) {
        const saved = (await hit.json()) as Entry;
        mem.set(key, saved);
        e = saved;
        if (now - saved.at < FRESH_MS) return toResponse(saved);
      }
    } catch {}
  }

  // Ask the database (one request shared by everyone waiting on the same query).
  let p = inflight.get(key);
  if (!p) {
    p = fetchOrigin(req).finally(() => inflight.delete(key));
    inflight.set(key, p);
  }
  const fresh = await p;
  if (fresh) {
    mem.set(key, fresh);
    if (mem.size > 400) mem.delete(mem.keys().next().value as string);
    if (cache) {
      try { await cache.put(cacheReq, new Response(JSON.stringify(fresh), { headers: { 'Cache-Control': `public, max-age=${Math.round(STALE_MS / 1000)}` } })); } catch {}
    }
    return toResponse(fresh);
  }
  if (e && now - e.at < STALE_MS) return toResponse(e); // database slow or down: last good copy
  return fetch(req); // nothing cached: try once more without our timeout
}

let client: SupabaseClient<any, 'homeverb', any> | null = null;
export function createPublicClient(): SupabaseClient<any, 'homeverb', any> {
  if (!client) {
    client = createClient<any, 'homeverb', any>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      db: { schema: 'homeverb' },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: cachedFetch as typeof fetch },
    });
  }
  return client;
}
