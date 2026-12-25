import { unzipSync } from 'fflate';
import { decodeText, parseBlm, mapRow } from '@/lib/feeds/blm';

export type CheckIssue = { level: 'error' | 'warning' | 'info'; text: string; fix?: string; examples?: string[] };
export type CheckReport = {
  ok: boolean;
  zip: boolean;
  properties: number;
  sales: number;
  lettings: number;
  statuses: { available: number; under_offer: number; let: number; withdrawn: number };
  photos: { webAddresses: number; fromZip: number; missing: number };
  fieldsRead: string[];
  fieldsIgnored: string[];
  issues: CheckIssue[];
};

const MAX_BYTES = 25_000_000;
export const CHECK_MAX_BYTES = MAX_BYTES;
const IMG_EXT = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);
const FULL_PC = /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/;
const KNOWN = new Set(['AGENT_REF', 'BRANCH_ID', 'TRANS_TYPE_ID', 'STATUS_ID', 'PUBLISHED_FLAG', 'HIDDEN', 'PRICE', 'PRICE_QUALIFIER', 'LET_RENT_FREQUENCY', 'DISPLAY_ADDRESS', 'ADDRESS_1', 'ADDRESS_2', 'ADDRESS_3', 'ADDRESS_4', 'TOWN', 'POSTCODE1', 'POSTCODE2', 'PROPERTY_SUB_ID', 'PROP_SUB_ID', 'BEDROOMS', 'BATHROOMS', 'BATHROOM', 'LIVING_ROOMS', 'TENURE_TYPE_ID', 'LET_FURN_ID', 'LET_DATE_AVAILABLE', 'NEW_HOME_FLAG', 'DESCRIPTION', 'SUMMARY', 'MEDIA_FLOORPLAN_00', 'MEDIA_VIRTUAL_TOUR_00']);
const isKnown = (f: string) => KNOWN.has(f) || /^FEATURE([1-9]|1\d|20)$/.test(f) || /^MEDIA_IMAGE_\d\d$/.test(f) || /^MEDIA_IMAGE_TEXT_\d\d$/.test(f);
const pc = (p: string | null) => (p || '').toUpperCase().replace(/\s+/g, '');
const eg = (a: string[], n = 5) => a.slice(0, n);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

async function lookupPostcodes(codes: string[]): Promise<Set<string>> {
  const ok = new Set<string>();
  const batches: string[][] = [];
  for (let i = 0; i < codes.length; i += 100) batches.push(codes.slice(i, i + 100));
  await Promise.all(batches.map(async (batch) => {
    try {
      const r = await fetch('https://api.postcodes.io/postcodes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postcodes: batch }), signal: AbortSignal.timeout(8000) });
      if (!r.ok) return;
      const j = (await r.json()) as { result?: { query: string; result: unknown | null }[] };
      for (const it of j.result || []) if (it.result) ok.add(pc(it.query));
    } catch {}
  }));
  return ok;
}

/** Reads a feed file the way the importer does, and reports what would happen. Saves nothing. */
export async function checkFeed(bytes: Uint8Array): Promise<CheckReport> {
  const issues: CheckIssue[] = [];
  const report: CheckReport = { ok: false, zip: false, properties: 0, sales: 0, lettings: 0, statuses: { available: 0, under_offer: 0, let: 0, withdrawn: 0 }, photos: { webAddresses: 0, fromZip: 0, missing: 0 }, fieldsRead: [], fieldsIgnored: [], issues };

  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  report.zip = isZip;
  let text = '';
  const zipFiles = new Map<string, number>(); // base name (lower case) -> size
  if (isZip) {
    try {
      const blm = unzipSync(bytes, { filter: (f) => { const base = f.name.split('/').pop() || ''; if (base) zipFiles.set(base.toLowerCase(), f.originalSize); return /\.blm$/i.test(f.name); } });
      const first = Object.keys(blm)[0];
      if (!first) { issues.push({ level: 'error', text: 'There is no .blm file inside the zip.', fix: 'Put the .blm file in the zip, next to the photos.' }); return report; }
      text = decodeText(blm[first]);
    } catch {
      issues.push({ level: 'error', text: 'The zip could not be opened.', fix: 'Check the zip is not damaged or password protected.' });
      return report;
    }
  } else {
    text = decodeText(bytes);
  }

  const parsed = parseBlm(text);
  if (!parsed.rows.length && parsed.problems.length) {
    for (const p of parsed.problems) issues.push({ level: 'error', text: p, fix: /does not look like a BLM/.test(p) ? 'Send the BLM export from your software, not a spreadsheet. It needs #DEFINITION# and #DATA# sections.' : undefined });
    return report;
  }
  for (const p of parsed.problems) issues.push({ level: 'warning', text: p, fix: "The file may have been cut off, or uses a different field separator. The header should say EOF : '^' and EOR : '~'." });

  const read = parsed.fields.filter(isKnown);
  const ignored = parsed.fields.filter((f) => f && !isKnown(f));
  report.fieldsRead = read;
  report.fieldsIgnored = ignored;
  if (!parsed.fields.includes('AGENT_REF')) { issues.push({ level: 'error', text: 'The file has no AGENT_REF field, so no property can be matched or updated.', fix: 'Add AGENT_REF: your own unique reference for each property.' }); return report; }
  if (!parsed.rows.length) { issues.push({ level: 'error', text: 'The file has no properties.' }); return report; }
  if (parsed.rows.length > 3000) issues.push({ level: 'error', text: `The file has ${parsed.rows.length} properties. Homeverb accepts up to 3,000 in one file.`, fix: 'Ask the Homeverb team if you need to send more.' });

  const seen = new Map<string, number>();
  const skipped: string[] = [];
  const noPrice: string[] = [], noPostcode: string[] = [], badPostcode: string[] = [], noPhotos: string[] = [], noDesc: string[] = [], dupes: string[] = [];
  const missingPhotos: string[] = [];
  const httpPhotos: string[] = [];
  const referenced = new Set<string>();
  const postcodes = new Set<string>();
  const bigPhotos: string[] = [];
  let fileRefs = 0;

  for (const row of parsed.rows) {
    const m = mapRow(row);
    if ('skip' in m) { skipped.push(m.skip); continue; }
    report.properties++;
    if (m.listing_type === 'rent') report.lettings++; else report.sales++;
    const st = m.status as keyof CheckReport['statuses'];
    if (st in report.statuses) report.statuses[st]++;
    seen.set(m.property_id, (seen.get(m.property_id) || 0) + 1);
    if (seen.get(m.property_id) === 2) dupes.push(m.property_id);
    if (m.status !== 'withdrawn') {
      if (!m.price) noPrice.push(m.property_id);
      if (!m.description) noDesc.push(m.property_id);
    }
    const code = pc(m.postcode);
    if (!code) noPostcode.push(m.property_id);
    else if (!FULL_PC.test(code)) badPostcode.push(`${m.property_id} (${m.postcode})`);
    else postcodes.add(code);

    const imgs = m.media.images;
    if (!imgs.length && m.status !== 'withdrawn') noPhotos.push(m.property_id);
    const refs = [...imgs.map((i) => i.ref), ...(m.media.floorplan ? [m.media.floorplan] : [])];
    for (const ref of refs) {
      if (/^https?:\/\//i.test(ref)) {
        report.photos.webAddresses++;
        if (/^http:\/\//i.test(ref)) httpPhotos.push(m.property_id);
      } else {
        fileRefs++;
        const base = (ref.split('/').pop() || '').toLowerCase();
        referenced.add(base);
        if (!isZip || !zipFiles.has(base)) { report.photos.missing++; missingPhotos.push(`${m.property_id}: ${ref}`); }
        else {
          report.photos.fromZip++;
          const ext = base.split('.').pop() || '';
          if (!IMG_EXT.has(ext)) bigPhotos.push(`${ref} (type .${ext} is not supported)`);
          else if ((zipFiles.get(base) || 0) > 8_000_000) bigPhotos.push(`${ref} (over 8 MB)`);
        }
      }
    }
  }

  if (skipped.length) issues.push({ level: 'error', text: `${plural(skipped.length, 'row has', 'rows have')} no AGENT_REF and would be skipped.`, fix: 'Every property needs a unique AGENT_REF.' });
  if (dupes.length) issues.push({ level: 'warning', text: `${plural(dupes.length, 'reference appears', 'references appear')} more than once. Only the last row for each is kept.`, fix: 'AGENT_REF must be unique per property.', examples: eg(dupes) });
  if (noPrice.length) issues.push({ level: 'warning', text: `${plural(noPrice.length, 'property has', 'properties have')} no price. The listing would show "Ask the agent".`, examples: eg(noPrice) });
  if (noPostcode.length) issues.push({ level: 'warning', text: `${plural(noPostcode.length, 'property has', 'properties have')} no postcode, so cannot be placed on the map.`, fix: 'Fill POSTCODE1 and POSTCODE2.', examples: eg(noPostcode) });
  if (badPostcode.length) issues.push({ level: 'warning', text: `${plural(badPostcode.length, 'postcode is', 'postcodes are')} not a full valid postcode, so cannot be placed on the map.`, fix: 'POSTCODE1 is the outward part (for example M20) and POSTCODE2 the inward part (for example 1AA).', examples: eg(badPostcode) });
  if (noPhotos.length) issues.push({ level: 'warning', text: `${plural(noPhotos.length, 'property has', 'properties have')} no photos.`, examples: eg(noPhotos) });
  if (noDesc.length) issues.push({ level: 'info', text: `${plural(noDesc.length, 'property has', 'properties have')} no description.`, examples: eg(noDesc) });
  if (!isZip && fileRefs > 0) issues.push({ level: 'error', text: `Photos are named as files (${fileRefs}) but no zip was sent, so none would be found.`, fix: 'Send a .zip with the .blm and the photos, or use full https:// web addresses.' });
  else if (missingPhotos.length) issues.push({ level: 'warning', text: `${plural(missingPhotos.length, 'photo is', 'photos are')} named in the file but not in the zip.`, fix: 'Check the names match the files exactly (capital letters do not matter).', examples: eg(missingPhotos) });
  if (bigPhotos.length) issues.push({ level: 'warning', text: `${plural(bigPhotos.length, 'photo would', 'photos would')} be skipped.`, fix: 'Photos must be jpg, png, webp or gif, and up to 8 MB.', examples: eg(bigPhotos) });
  if (report.photos.fromZip > 600) issues.push({ level: 'warning', text: `The zip has ${report.photos.fromZip} photos. Only the first 600 are stored per upload.`, fix: 'Send photos as https:// web addresses, which have no limit.' });
  if (httpPhotos.length) issues.push({ level: 'warning', text: `${plural(httpPhotos.length, 'photo address uses', 'photo addresses use')} http:// not https://. Browsers may not show them on a secure site.`, fix: 'Use https:// addresses.', examples: eg(Array.from(new Set(httpPhotos))) });
  if (isZip) {
    const unused = Array.from(zipFiles.keys()).filter((n) => IMG_EXT.has(n.split('.').pop() || '') && !referenced.has(n));
    if (unused.length) issues.push({ level: 'info', text: `${plural(unused.length, 'photo in the zip is', 'photos in the zip are')} not named in the .blm and would be ignored.`, examples: eg(unused) });
  }

  // postcodes the real lookup does not know (checks up to 300 different postcodes)
  const list = Array.from(postcodes).slice(0, 300);
  if (list.length) {
    const known = await lookupPostcodes(list);
    if (known.size > 0) {
      const unknown = list.filter((c) => !known.has(c));
      if (unknown.length) issues.push({ level: 'warning', text: `${plural(unknown.length, 'postcode was', 'postcodes were')} not recognised, so those properties would not be placed on the map.`, fix: 'Check the postcode is current and spelt correctly.', examples: eg(unknown) });
      if (postcodes.size > 300) issues.push({ level: 'info', text: 'Only the first 300 different postcodes were checked.' });
    }
  }
  if (ignored.length) issues.push({ level: 'info', text: `${plural(ignored.length, 'field is', 'fields are')} not used by Homeverb and would be ignored. This is fine.`, examples: eg(ignored, 12) });

  issues.sort((a, b) => ({ error: 0, warning: 1, info: 2 })[a.level] - ({ error: 0, warning: 1, info: 2 })[b.level]);
  report.ok = !issues.some((i) => i.level === 'error');
  return report;
}
