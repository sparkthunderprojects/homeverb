/**
 * Reads a Rightmove-format BLM file (the property feed most UK agency software can send) and turns each row into a Homeverb listing.
 * Pure functions only, so it can be tested without a server.
 *
 * A BLM file looks like:
 *   #HEADER#  Version : 3 / EOF : '^' / EOR : '~'
 *   #DEFINITION#  FIELD_ONE^FIELD_TWO^...^~
 *   #DATA#  value^value^...^~  (one row per property)
 *   #END#
 */

export type BlmFile = { header: Record<string, string>; fields: string[]; rows: Record<string, string>[]; problems: string[] };

/** Decode bytes as UTF-8, falling back to Windows-1252 (common in older agency software). */
export function decodeText(bytes: Uint8Array): string {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, ''); }
  catch { return new TextDecoder('windows-1252').decode(bytes); }
}

export function parseBlm(text: string): BlmFile {
  const problems: string[] = [];
  const t = text.replace(/\r\n?/g, '\n');
  const iHead = t.indexOf('#HEADER#');
  const iDef = t.indexOf('#DEFINITION#');
  const iData = t.indexOf('#DATA#');
  if (iDef < 0 || iData < 0) return { header: {}, fields: [], rows: [], problems: ['This does not look like a BLM file (no #DEFINITION# or #DATA# section).'] };

  const header: Record<string, string> = {};
  if (iHead >= 0) {
    for (const line of t.slice(iHead + 8, iDef).split('\n')) {
      const m = line.match(/^\s*([^:]+?)\s*:\s*(.*?)\s*$/);
      if (m) header[m[1].trim().toUpperCase()] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
  const eof = header['EOF'] || '^';
  const eor = header['EOR'] || '~';

  const defText = t.slice(iDef + 12, iData).trim();
  const fields = defText.split(eor)[0].split(eof).map((s) => s.trim().toUpperCase());
  while (fields.length && !fields[fields.length - 1]) fields.pop();
  if (!fields.length) return { header, fields, rows: [], problems: ['The field list in the file is empty.'] };

  const iEnd = t.indexOf('#END#', iData);
  const dataText = t.slice(iData + 6, iEnd >= 0 ? iEnd : undefined);
  const rows: Record<string, string>[] = [];
  let bad = 0;
  for (const rawRow of dataText.split(eor)) {
    if (!rawRow.trim()) continue;
    const parts = rawRow.replace(/^\n+/, '').split(eof);
    if (parts.length < Math.min(fields.length, 5)) { bad++; continue; }
    const row: Record<string, string> = {};
    fields.forEach((f, i) => { row[f] = (parts[i] ?? '').trim(); });
    rows.push(row);
  }
  if (bad) problems.push(`${bad} row${bad > 1 ? 's were' : ' was'} too short to read and skipped.`);
  return { header, fields, rows, problems };
}

// ---- code tables (Rightmove BLM) ----
const QUALIFIER: Record<string, string> = { '2': 'Guide price', '3': 'Fixed price', '4': 'Offers in excess of', '5': 'Offers in the region of', '10': 'Offers over' };
const TYPE: Record<string, string> = {
  '1': 'terraced', '2': 'terraced', '3': 'semi-detached', '4': 'detached',
  '8': 'flat', '9': 'flat', '10': 'flat', '11': 'flat',
  '12': 'bungalow', '13': 'bungalow', '14': 'bungalow', '15': 'bungalow',
};
const FURN: Record<string, string> = { '0': 'Furnished', '1': 'Part furnished', '2': 'Unfurnished' };
const TENURE: Record<string, string> = { '1': 'freehold', '2': 'leasehold' };

function num(v: string | undefined): number | null {
  if (!v) return null;
  const n = Number(String(v).replace(/[£,\s]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

function cleanText(v: string): string {
  return v.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

function isoDate(v: string): string | null {
  if (!v) return null;
  let m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

export type MappedProperty = {
  property_id: string; reference: string; branch_id: string | null; listing_type: 'sale' | 'rent'; status: string;
  price: number | null; price_qualifier: string | null; title: string | null; description: string | null;
  address_line_1: string | null; address_line_2: string | null; town: string | null; county: string | null; postcode: string | null;
  property_type: string | null; bedrooms: number | null; bathrooms: number | null; reception_rooms: number | null;
  tenure: string | null; furnished: string | null; available_from: string | null; features: string[]; new_home: boolean | null;
  virtual_tour_url: string | null;
  /** images and floorplan as they appear in the file: a web address, or a file name inside the zip */
  media: { images: { ref: string; caption: string }[]; floorplan: string | null };
};

export function mapRow(r: Record<string, string>): MappedProperty | { skip: string } {
  const id = r['AGENT_REF'];
  if (!id) return { skip: 'A row had no AGENT_REF (the agent reference) and was skipped.' };
  const rent = r['TRANS_TYPE_ID'] === '2';

  // status: 0 available, 1/2 sold subject to contract, 3 under offer, 4 reserved, 5 let agreed. Unpublished or hidden listings are taken off.
  let status = 'available';
  const sid = r['STATUS_ID'];
  // 1/2 are "sold subject to contract": still on the market, so shown as under offer (not as a completed sale)
  if (sid === '1' || sid === '2' || sid === '3' || sid === '4') status = 'under_offer';
  else if (sid === '5') status = 'let';
  if (r['PUBLISHED_FLAG'] === '0' || r['HIDDEN'] === '1' || /^y/i.test(r['HIDDEN'] || '')) status = 'withdrawn';

  // rent is stored per month
  let price = num(r['PRICE']);
  if (rent && price) {
    const f = r['LET_RENT_FREQUENCY'];
    if (f === '0') price = Math.round((price * 52) / 12);
    else if (f === '2') price = Math.round(price / 3);
    else if (f === '3') price = Math.round(price / 12);
  }

  const features: string[] = [];
  for (let i = 1; i <= 20; i++) { const v = r['FEATURE' + i]; if (v) features.push(cleanText(v)); }

  const images: { ref: string; caption: string }[] = [];
  for (let i = 0; i < 60; i++) {
    const k = String(i).padStart(2, '0');
    const v = r['MEDIA_IMAGE_' + k];
    if (v) images.push({ ref: v, caption: cleanText(r['MEDIA_IMAGE_TEXT_' + k] || '') });
  }

  const pc = [r['POSTCODE1'], r['POSTCODE2']].filter(Boolean).join(' ').toUpperCase().trim();
  const sub = r['PROPERTY_SUB_ID'] || r['PROP_SUB_ID'] || '';
  const tour = r['MEDIA_VIRTUAL_TOUR_00'] || '';
  const desc = cleanText(r['DESCRIPTION'] || r['SUMMARY'] || '');
  const nh = (r['NEW_HOME_FLAG'] || '').toUpperCase();

  return {
    property_id: id, reference: id, branch_id: r['BRANCH_ID'] || null, listing_type: rent ? 'rent' : 'sale', status,
    price, price_qualifier: rent ? null : QUALIFIER[r['PRICE_QUALIFIER']] || null,
    title: cleanText(r['DISPLAY_ADDRESS'] || '') || [r['ADDRESS_1'], r['TOWN']].filter(Boolean).join(', ') || null, description: desc || null,
    address_line_1: r['ADDRESS_1'] || null, address_line_2: r['ADDRESS_2'] || null, town: r['TOWN'] || r['ADDRESS_3'] || null, county: r['ADDRESS_4'] || null,
    postcode: pc || null, property_type: TYPE[sub] || null,
    bedrooms: r['BEDROOMS'] !== '' && r['BEDROOMS'] != null ? Number(r['BEDROOMS']) || 0 : null,
    bathrooms: num(r['BATHROOMS'] || r['BATHROOM']), reception_rooms: num(r['LIVING_ROOMS']),
    tenure: TENURE[r['TENURE_TYPE_ID']] || null, furnished: rent ? FURN[r['LET_FURN_ID']] || null : null,
    available_from: rent ? isoDate(r['LET_DATE_AVAILABLE'] || '') : null,
    features, new_home: nh === 'Y' || nh === '1' || nh === 'TRUE' ? true : nh === 'N' || nh === '0' || nh === 'FALSE' ? false : null,
    virtual_tour_url: /^https?:\/\//i.test(tour) ? tour : null,
    media: { images, floorplan: r['MEDIA_FLOORPLAN_00'] || null },
  };
}
