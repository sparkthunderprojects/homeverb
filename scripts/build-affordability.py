#!/usr/bin/env python3
"""Builds public/affordability/<local authority code>.json from the ONS "How affordable are homes in your neighbourhood?" download (Open Government Licence v3.0).

England and Wales only (Scotland and Northern Ireland are not in the file). One file per local authority, keyed by its GSS code, the same code the house-price and council-tax data use.
Each file: n name, reg region, cn country, e median full-time earnings of people working in the council area (GBP), hp council median sale price (GBP),
r median price / earnings, rl lower-quartile price / earnings, rr region ratio, cr country ratio, y data year,
a neighbourhoods (MSOAs), A to Z: [name, MSOA code, median sale price, ratio, lower-quartile ratio]. Missing figures are null.
Usage: python3 scripts/build-affordability.py <path to the ONS datadownload.csv>
Download from https://www.ons.gov.uk/peoplepopulationandcommunity/housing/articles/howaffordablearehomesinyourneighbourhood/2026-03-26 ("Download all data"). Re-run when ONS publishes a new year."""
import csv, json, os, sys, collections

src = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), '..', 'public', 'affordability')
os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    if f.endswith('.json'): os.remove(os.path.join(out, f))

def num(v, nd=None):
    v = (v or '').strip()
    if not v or v == '[x]': return None
    try: x = float(v)
    except ValueError: return None
    return round(x, nd) if nd is not None else (int(x) if x == int(x) else x)

with open(src, encoding='utf-8-sig', newline='') as f:
    rows = list(csv.reader(f))
# the file has three note lines under the title, then the column names
hi = next(i for i, r in enumerate(rows) if 'MSOA code' in r)
h = {k: n for n, k in enumerate(rows[hi])}
by = collections.OrderedDict()
for r in rows[hi + 1:]:
    if len(r) < len(h) or not r[h['MSOA code']].startswith(('E02', 'W02')): continue
    la = r[h['Local authority code']]
    d = by.setdefault(la, {'n': r[h['Local authority name']], 'reg': r[h['Region name']], 'cn': r[h['Country Name']],
        'e': num(r[h['median_earnings_la']]), 'hp': num(r[h['all_median_la_hp']]), 'r': num(r[h['all_median_la_ratio']], 2), 'rl': num(r[h['all_lq_la_ratio']], 2),
        'rr': num(r[h['all_median_regions_ratio']], 2), 'cr': num(r[h['all_median_country_ratio']], 2), 'y': 2025, 'a': []})
    d['a'].append([r[h['MSOA name']], r[h['MSOA code']], num(r[h['all_median_msoa_hp']]), num(r[h['all_median_msoa_ratio']], 2), num(r[h['all_lq_msoa_ratio']], 2)])
tot = 0
for la, d in by.items():
    d['a'].sort(key=lambda x: x[0].lower())
    tot += len(d['a'])
    with open(os.path.join(out, la + '.json'), 'w') as fo: json.dump(d, fo, separators=(',', ':'), ensure_ascii=False)
print(len(by), 'local authorities,', tot, 'neighbourhoods')
