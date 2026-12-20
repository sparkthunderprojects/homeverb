// One-off import of data/estate-agents-uk-onegtm-sample.csv into homeverb.agency_directory.
// Usage: SUPABASE_URL=https://xxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... node scripts/import-agencies.mjs
// Safe to re-run: rows are upserted on source_id.
import { readFileSync } from 'node:fs';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}
const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);

const [head, ...body] = parseCsv(readFileSync(new URL('../data/estate-agents-uk-onegtm-sample.csv', import.meta.url), 'utf8'));
const used = new Set();
const records = body.filter((r) => r.length > 5).map((r) => {
  const o = Object.fromEntries(head.map((h, i) => [h, r[i] ?? '']));
  let slug = slugify(`${o.name}-${o.city}`) || 'agent';
  if (used.has(slug)) slug = `${slug}-${o.overture_id.slice(0, 6)}`;
  used.add(slug);
  const n = (v) => (v === '' ? null : Number(v));
  const t = (v) => (v === '' ? null : v);
  return {
    source_id: o.overture_id, slug, name: o.name, category: t(o.category), website: t(o.website), email: t(o.email), phone: t(o.phone),
    facebook_url: t(o.facebook_url), linkedin_url: t(o.linkedin_url), street: t(o.street), city: t(o.city), region: t(o.region),
    postcode: t(o.postal_code), latitude: n(o.latitude), longitude: n(o.longitude), confidence: n(o.confidence),
  };
});

for (let i = 0; i < records.length; i += 200) {
  const res = await fetch(`${url}/rest/v1/agency_directory?on_conflict=source_id`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Content-Profile': 'homeverb', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(records.slice(i, i + 200)),
  });
  if (!res.ok) throw new Error(`Batch ${i}: ${res.status} ${await res.text()}`);
  console.log(`Imported ${Math.min(i + 200, records.length)} / ${records.length}`);
}
