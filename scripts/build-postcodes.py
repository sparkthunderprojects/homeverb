#!/usr/bin/env python3
"""Builds public/postcodes/<OUTCODE>.json and public/postcodes/la.json from the ONS Postcode Directory (ONSPD).
Usage: python3 scripts/build-postcodes.py /path/to/ONSPD_FEB_2025.zip
Live postcodes only (no termination date) that have coordinates. One file per postcode district, columnar:
  {"o":"RG14","b":[lat0,lng0],"u":["5AB",...],"a":[dLat,...],"n":[dLng,...],"l":[laIndex,...]}  (degrees x 100000; a and n are offsets from b)
la.json: {"codes":[...],"names":[...]} where l indexes into codes."""
import csv, io, json, os, sys, zipfile, collections
zpath = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), '..', 'public', 'postcodes')
os.makedirs(out, exist_ok=True)
z = zipfile.ZipFile(zpath)
names = {}
with z.open('Documents/LA_UA names and codes UK as at 04_23.csv') as f:
    rd = csv.reader(io.TextIOWrapper(f, encoding='utf-8-sig'))
    next(rd)
    for r in rd:
        if len(r) >= 2: names[r[0].strip()] = r[1].strip()
codes, cidx = [], {}
by = collections.defaultdict(list)
with z.open('Data/ONSPD_FEB_2025_UK.csv') as f:
    rd = csv.reader(io.TextIOWrapper(f, encoding='utf-8'))
    h = next(rd); i = {k: n for n, k in enumerate(h)}
    ip, id_, il, ila, ilo = i['pcds'], i['doterm'], i['oslaua'], i['lat'], i['long']
    for r in rd:
        if r[id_]: continue
        la = float(r[ila])
        if la >= 99: continue
        pcds = r[ip]
        if ' ' not in pcds: continue
        o, inn = pcds.split(' ', 1)
        c = r[il]
        if c not in cidx: cidx[c] = len(codes); codes.append(c)
        by[o].append((inn, round(la * 1e5), round(float(r[ilo]) * 1e5), cidx[c]))
tot = 0
for o, rows in by.items():
    rows.sort()
    b0, b1 = rows[0][1], rows[0][2]
    d = {'o': o, 'b': [b0, b1], 'u': [x[0] for x in rows], 'a': [x[1] - b0 for x in rows], 'n': [x[2] - b1 for x in rows], 'l': [x[3] for x in rows]}
    with open(os.path.join(out, o + '.json'), 'w') as fo: json.dump(d, fo, separators=(',', ':'))
    tot += len(rows)
with open(os.path.join(out, 'la.json'), 'w') as fo:
    json.dump({'codes': codes, 'names': [names.get(c, '') for c in codes]}, fo, separators=(',', ':'))
print(len(by), 'districts', tot, 'postcodes', len(codes), 'local authorities')
