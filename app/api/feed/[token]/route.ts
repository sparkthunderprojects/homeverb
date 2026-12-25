export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { unzipSync } from 'fflate';
import { createPublicClient, forgetVersion } from '@/lib/supabase/public';
import { imagesBucket } from '@/lib/r2';
import { IMAGES_URL } from '@/lib/images';
import { decodeText, parseBlm, mapRow, type MappedProperty } from '@/lib/feeds/blm';

/**
 * Agencies (or their software supplier) send their Rightmove-format BLM feed here:
 *   POST https://homeverb.co.uk/api/feed/<private key>
 * The body can be the .blm file, a .zip containing the .blm and its photos, or a form upload with a "file" field.
 * The private key identifies the agency; nothing else is needed.
 */
const MAX_BYTES = 90_000_000;
const MAX_IMAGES = 600;
const MAX_IMAGE_BYTES = 8_000_000;
const TYPES: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

// ---- map positions: BLM files carry none, so work them out from the postcode ----
const FULL_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/;
const compactPostcode = (pc: string | null | undefined) => (pc || '').toUpperCase().replace(/\s+/g, '');

/** Looks postcodes up in batches of 100. Never throws: a failed batch just leaves those postcodes without a position. */
async function placePostcodes(codes: string[]): Promise<Map<string, { lat: number; lng: number }>> {
  const found = new Map<string, { lat: number; lng: number }>();
  const unique = Array.from(new Set(codes.filter((c) => FULL_POSTCODE.test(c)))).slice(0, 1500);
  const batches: string[][] = [];
  for (let i = 0; i < unique.length; i += 100) batches.push(unique.slice(i, i + 100));
  for (let i = 0; i < batches.length; i += 3) {
    await Promise.all(batches.slice(i, i + 3).map(async (batch) => {
      try {
        const r = await fetch('https://api.postcodes.io/postcodes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ postcodes: batch }),
          signal: AbortSignal.timeout(8000),
        });
        if (!r.ok) return;
        const j = (await r.json()) as { result?: { query: string; result: { latitude: number | null; longitude: number | null } | null }[] };
        for (const item of j.result || []) {
          const lat = item.result?.latitude, lng = item.result?.longitude;
          if (lat != null && lng != null) found.set(compactPostcode(item.query), { lat, lng });
        }
      } catch {}
    }));
  }
  return found;
}

export async function GET() { return fail('Send your feed with POST.', 405); }

async function handle(req: Request, { params }: { params: { token: string } }) {
  const token = params.token;
  if (!/^[a-f0-9]{64}$/.test(token)) return fail('That feed key is not valid.', 401);

  const supabase = createPublicClient();
  const { data: feed } = await supabase.rpc('feed_by_token', { p_token: token });
  if (!feed?.agency_id) return fail('That feed key is not valid, or the feed has been switched off.', 401);

  const len = Number(req.headers.get('content-length') || 0);
  if (len > MAX_BYTES) return fail('That file is too large (limit 90 MB).', 413);

  // ---- read the body: raw file, zip, or form upload ----
  let bytes: Uint8Array;
  let filename: string | null = null;
  const ctype = req.headers.get('content-type') || '';
  if (ctype.includes('multipart/form-data')) {
    const form = await req.formData();
    const f = form.get('file') || Array.from(form.values()).find((v) => typeof v !== 'string');
    if (!f || typeof f === 'string') return fail('No file was attached. Send it in a field called "file".', 400);
    filename = (f as File).name || null;
    bytes = new Uint8Array(await (f as File).arrayBuffer());
  } else {
    bytes = new Uint8Array(await req.arrayBuffer());
  }
  if (!bytes.length) return fail('The upload was empty.', 400);
  if (bytes.length > MAX_BYTES) return fail('That file is too large (limit 90 MB).', 413);

  // ---- find the BLM text (and the photos, if it is a zip) ----
  const notes: string[] = [];
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  let blmText = '';
  let entries: Record<string, Uint8Array> = {};
  let names: string[] = [];
  if (isZip) {
    try {
      const blm = unzipSync(bytes, { filter: (f) => { names.push(f.name); return /\.blm$/i.test(f.name); } });
      const first = Object.keys(blm)[0];
      if (!first) return fail('There is no .blm file inside that zip.', 400);
      blmText = decodeText(blm[first]);
      filename = filename || first;
    } catch {
      return fail('That zip could not be opened.', 400);
    }
  } else {
    blmText = decodeText(bytes);
  }

  const parsed = parseBlm(blmText);
  notes.push(...parsed.problems);
  if (!parsed.rows.length) {
    await supabase.rpc('ingest_feed', { p_token: token, p_rows: [], p_filename: filename, p_notes: notes });
    return fail(notes[0] || 'The file had no properties.', 422);
  }

  const mapped: MappedProperty[] = [];
  for (const r of parsed.rows) {
    const m = mapRow(r);
    if ('skip' in m) notes.push(m.skip); else mapped.push(m);
  }

  // ---- photos: web addresses are used as they are; file names are taken from the zip and stored in our image storage ----
  const wanted = new Set<string>();
  const isUrl = (s: string) => /^https?:\/\//i.test(s);
  for (const p of mapped) {
    for (const i of p.media.images) if (i.ref && !isUrl(i.ref)) wanted.add(i.ref.toLowerCase());
    if (p.media.floorplan && !isUrl(p.media.floorplan)) wanted.add(p.media.floorplan.toLowerCase());
  }
  const urlFor = new Map<string, string>();
  if (wanted.size && isZip) {
    try {
      const byLower = new Map(names.map((n) => [n.split('/').pop()!.toLowerCase(), n]));
      const need = new Set<string>();
      for (const w of Array.from(wanted)) { const full = byLower.get(w); if (full) need.add(full); }
      entries = unzipSync(bytes, { filter: (f) => need.has(f.name) });
    } catch { notes.push('Some photos could not be read from the zip.'); }
    const bucket = imagesBucket();
    if (!bucket) notes.push('Photo storage is not connected, so photos sent as files were skipped.');
    else {
      const jobs: { lower: string; key: string; data: Uint8Array; type: string }[] = [];
      for (const [full, data] of Object.entries(entries)) {
        const base = full.split('/').pop()!;
        const ext = base.split('.').pop()!.toLowerCase();
        const type = TYPES[ext];
        if (!type || data.length > MAX_IMAGE_BYTES) continue;
        if (jobs.length >= MAX_IMAGES) { notes.push(`Only the first ${MAX_IMAGES} photos were stored from this file.`); break; }
        const safe = base.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
        jobs.push({ lower: base.toLowerCase(), key: `${feed.agency_id}/feed/${data.length}-${safe}`, data, type });
      }
      for (let i = 0; i < jobs.length; i += 8) {
        await Promise.all(jobs.slice(i, i + 8).map(async (j) => {
          try {
            await bucket.put(j.key, j.data, { httpMetadata: { contentType: j.type, cacheControl: 'public, max-age=31536000, immutable' } });
            urlFor.set(j.lower, `${IMAGES_URL}/${j.key}`);
          } catch {}
        }));
      }
    }
  }
  const resolve = (ref: string) => (isUrl(ref) ? ref : urlFor.get(ref.toLowerCase()) || null);

  const places = await placePostcodes(mapped.map((p) => compactPostcode(p.postcode)));
  const rows = mapped.map(({ media, ...p }) => {
    const spot = places.get(compactPostcode(p.postcode));
    return {
      ...p,
      latitude: spot ? spot.lat : null,
      longitude: spot ? spot.lng : null,
      images: media.images.map((i) => ({ url: resolve(i.ref), caption: i.caption })).filter((i) => i.url),
      floorplan_url: media.floorplan ? resolve(media.floorplan) : null,
    };
  });
  const unplaced = mapped.filter((p) => p.postcode && !places.has(compactPostcode(p.postcode))).length;
  if (unplaced) notes.push(`${unplaced} propert${unplaced > 1 ? 'ies' : 'y'} could not be placed on the map (postcode not recognised or lookup unavailable).`);
  const missing = mapped.reduce((n, p) => n + p.media.images.filter((i) => !resolve(i.ref)).length, 0);
  if (missing) notes.push(`${missing} photo${missing > 1 ? 's were' : ' was'} named in the file but not found.`);

  const { data: result, error } = await supabase.rpc('ingest_feed', { p_token: token, p_rows: rows, p_filename: filename, p_notes: notes });
  if (error || !result?.ok) return fail(error?.message || result?.error || 'The feed could not be saved.', 500);

  // public pages re-read the database once
  try { const b = imagesBucket(); if (b) { await b.put('_cache/version', String(Date.now())); forgetVersion(); } } catch {}

  return NextResponse.json({ ...result, notes: notes.slice(0, 10) });
}

export async function POST(req: Request, ctx: { params: { token: string } }) {
  let res: Response;
  try { res = await handle(req, ctx); } catch (e: any) { res = fail(e?.message || 'Something went wrong.', 500); }
  // Remember rejected uploads for a real feed key, so the agency (and support) can see what was received and why it failed
  if (res.status >= 400 && res.status !== 401 && /^[a-f0-9]{64}$/.test(ctx.params.token)) {
    try {
      const j = (await res.clone().json().catch(() => null)) as { error?: string } | null;
      await createPublicClient().rpc('log_feed_attempt', { p_token: ctx.params.token, p_status: res.status, p_error: String(j?.error || ''), p_bytes: Number(req.headers.get('content-length') || 0) || null, p_filename: null });
    } catch {}
  }
  return res;
}
export const PUT = POST;
