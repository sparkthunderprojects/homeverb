#!/usr/bin/env python3
"""Builds public/geo/villages.json: villages (civil parishes) for the search footer's Nearby lists.
Usage: build-villages.py <ONSPD zip>      Needs public/geo/places.json first (scripts/build-places-index.py).
Source: ONS Postcode Directory (parish column) and its parish names file. England and Wales only (no parish data elsewhere).
Each parish: name, average position of its live postcodes, number of live postcodes (a size guide), nearest town. Server-side only."""
import csv, io, json, math, re, sys, zipfile, collections
z = zipfile.ZipFile(sys.argv[1])
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
names = {}
with z.open('Documents/Parish_NCP names and codes EW as at 12_21.csv') as f:
    rd = csv.reader(io.TextIOWrapper(f, encoding='utf-8-sig')); next(rd)
    for r in rd:
        if len(r) >= 2: names[r[0].strip()] = r[1].strip()
agg = {}
with z.open('Data/ONSPD_FEB_2025_UK.csv') as f:
    rd = csv.reader(io.TextIOWrapper(f, encoding='utf-8'))
    h = next(rd); i = {k: n for n, k in enumerate(h)}
    ip, ipa, id_, ila, ilo = i['pcds'], i['parish'], i['doterm'], i['lat'], i['long']
    for r in rd:
        if r[id_]: continue
        pa = r[ipa]
        if pa not in names: continue
        la = float(r[ila])
        if la >= 99: continue
        a = agg.setdefault(pa, [0, 0.0, 0.0])
        a[0] += 1; a[1] += la; a[2] += float(r[ilo])
idx = json.load(open('public/geo/places.json'))
towns = idx['towns']
def miles(la1, ln1, la2, ln2):
    return math.hypot((la1 - la2) * 69, (ln1 - ln2) * 69 * math.cos(math.radians(la1)))
out = []
for pa, (k, la, ln) in agg.items():
    if k < 25: continue
    la, ln = la / k, ln / k
    t = min(towns, key=lambda t: miles(la, ln, t['la'], t['ln']))
    out.append({'n': names[pa], 's': slug(names[pa]), 'k': k, 'la': round(la, 3), 'ln': round(ln, 3), 't': t['s'], 'c': t['c']})
json.dump(out, open('public/geo/villages.json', 'w'), separators=(',', ':'))
print(len(out), 'villages (parishes)')
