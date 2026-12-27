#!/usr/bin/env python3
"""Builds public/geo/places.json: towns/cities and counties for search suggestions and the search footer.
Usage: build-places-index.py <pp-YYYY.csv from HM Land Registry> <towns.json from R2 meta/towns.json>
Towns come from the sold-prices index (names and slugs match /sold-prices); county, district and position come from the Price Paid file
(town, district and county columns) and our own postcode centroids."""
import csv, json, math, re, sys, collections, os

pp, towns_path = sys.argv[1], sys.argv[2]
OUT = re.compile(r'^([A-Z]{1,2}[0-9][A-Z0-9]?) [0-9][A-Z]{2}$')
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
SMALL = {'and', 'of', 'upon', 'on', 'the', 'in', 'with', 'under', 'le', 'de', 'cum'}
def nice(s):
    out = []
    for i, w in enumerate(re.split(r'(\s+|-)', s.lower())):
        out.append(w if (w.strip() == '' or w == '-' or (w in SMALL and i)) else w[:1].upper() + w[1:])
    t = ''.join(out)
    return re.sub(r"\bSt\b\.?", "St", t).replace("'S", "'s")

town_cty = collections.defaultdict(collections.Counter)
town_dist = collections.defaultdict(collections.Counter)
town_out = collections.defaultdict(collections.Counter)
out_cty = collections.defaultdict(collections.Counter)
with open(pp, newline='', encoding='utf-8', errors='replace') as fh:
    for r in csv.reader(fh):
        if len(r) < 14: continue
        m = OUT.match(r[3].strip())
        if not m: continue
        t, d, c = r[11].strip(), r[12].strip(), r[13].strip()
        town_cty[t][c] += 1; town_dist[t][d] += 1; town_out[t][m.group(1)] += 1; out_cty[m.group(1)][c] += 1

def centroid(o):
    p = f'public/postcodes/{o}.json'
    if not os.path.exists(p): return None
    b = json.load(open(p))['b']
    return b[0] / 1e5, b[1] / 1e5

towns = []
for name, s, n in json.load(open(towns_path)):
    c = town_cty.get(name)
    outs = town_out.get(name)
    if not c:
        # not sold in this file: take the county of the town's own postcode areas from the sold index
        continue
    county = c.most_common(1)[0][0]
    dist = town_dist[name].most_common(1)[0][0]
    pts = [(centroid(o), k) for o, k in outs.most_common(6)]
    pts = [(p, k) for p, k in pts if p]
    if not pts: continue
    w = sum(k for _, k in pts)
    lat = sum(p[0] * k for p, k in pts) / w; lng = sum(p[1] * k for p, k in pts) / w
    towns.append({'n': nice(name), 's': s, 'k': n, 'c': county, 'd': nice(dist), 'o': [o for o, _ in outs.most_common(3)], 'la': round(lat, 3), 'ln': round(lng, 3)})

# counties
cty = collections.defaultdict(lambda: {'k': 0, 'lat': 0.0, 'lng': 0.0, 'w': 0})
for t in towns:
    c = cty[t['c']]; c['k'] += t['k']; c['lat'] += t['la'] * t['k']; c['lng'] += t['ln'] * t['k']; c['w'] += t['k']
counties = []
for name, c in cty.items():
    if not name or c['w'] == 0: continue
    counties.append({'n': nice(name), 's': slug(name), 'raw': name, 'k': c['k'], 'la': round(c['lat'] / c['w'], 3), 'ln': round(c['lng'] / c['w'], 3)})
def miles(a, b):
    dl = (a['la'] - b['la']) * 69; dg = (a['ln'] - b['ln']) * 69 * math.cos(math.radians(a['la']))
    return math.hypot(dl, dg)
for c in counties:
    c['near'] = [x['s'] for x in sorted((x for x in counties if x is not c), key=lambda x: miles(c, x))[:5]]
    c['within'] = [t['s'] for t in sorted((t for t in towns if t['c'] == c['raw']), key=lambda t: -t['k'])[:8]]
    del c['raw']
for t in towns:
    t['c'] = slug(t['c'])
json.dump({'towns': towns, 'counties': counties}, open('public/geo/places.json', 'w'), separators=(',', ':'))
print(len(towns), 'towns', len(counties), 'counties')
