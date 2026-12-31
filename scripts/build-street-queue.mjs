// Builds public/streets/queue.json: the order streets are added to the sitemap (street pages at /street/<district>/<street>).
// Order: streets with a live listing first (from a JSON file of {o, address_line_1}), then streets with a recent sale,
// taking one street from each postcode district in turn (biggest districts first) so the first batches are spread across the country.
// Usage: node scripts/build-street-queue.mjs [listings.json] [max=35000]
import fs from 'node:fs';
const B = process.env.SOLD_DATA_URL || 'https://pub-b356dc9eaac14e7bad01d83078aa6b76.r2.dev';
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const max = Number(process.argv[3] || 35000);
const listings = process.argv[2] && fs.existsSync(process.argv[2]) ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : [];
const idx = await (await fetch(B + '/meta/outcodes.json')).json();
const outs = Object.entries(idx).sort((a, b) => b[1][0] - a[1][0]).map((e) => e[0]);
const metas = new Map(); let i = 0;
async function w() { while (i < outs.length) { const o = outs[i++]; try { metas.set(o, await (await fetch(`${B}/o/${o}.json`)).json()); } catch {} } }
await Promise.all(Array.from({ length: 6 }, w));
const queue = [], seen = new Set();
const add = (o, name) => { const k = `${o}/${slug(name)}`; if (!seen.has(k) && queue.length < max) { seen.add(k); queue.push(k); } };
// 1. streets with a live listing (strip a flat or house number from the start of the address)
for (const l of listings) {
  const o = String(l.o || '').toUpperCase(); const m = metas.get(o); if (!m) continue;
  const street = String(l.address_line_1 || '').replace(/^["'\s]+|["',\s]+$/g, '').split(',').pop().trim().replace(/^[0-9]+[a-z]?\s+/i, '').trim();
  const name = Object.keys(m.streets).find((s) => slug(s) === slug(street));
  if (name) add(o, name);
}
const live = queue.length;
// 2. streets with a recent sale, one per district in turn
const per = new Map();
for (const o of outs) { const m = metas.get(o); if (!m) continue; const names = []; const sn = new Set(); for (const r of m.recent || []) { const n = r[8]; if (n && m.streets[n] && !sn.has(n)) { sn.add(n); names.push(n); } } per.set(o, names); }
for (let r = 0; queue.length < max; r++) { let any = false; for (const o of outs) { const n = per.get(o)?.[r]; if (n) { any = true; add(o, n); } } if (!any) break; }
fs.mkdirSync('public/streets', { recursive: true });
fs.writeFileSync('public/streets/queue.json', JSON.stringify(queue));
console.log({ districts: metas.size, live, total: queue.length, bytes: JSON.stringify(queue).length });
