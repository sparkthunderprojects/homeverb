#!/usr/bin/env python3
"""Builds the places-of-worship map layers (churches, Hindu temples, Sikh gurdwaras, synagogues, Buddhist temples, other faiths)
from OpenStreetMap place_of_worship data fetched with Overpass (JSON elements with center and tags). Open data, ODbL, credit OpenStreetMap contributors.
Mosques come from build-mosques.py (MuslimsInBritain.org), not from here.
Only named places are kept. Rows: [lat, lng, name, address, tradition code]. Usage: python3 scripts/build-worship.py file1.json [file2.json ...]
"""
import json, math, os, re, sys, collections
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'places'); CELL = 0.5
KIND = {'christian': 'churches', 'hindu': 'hindu', 'sikh': 'sikh', 'jewish': 'jewish', 'buddhist': 'buddhist', 'jain': 'otherfaiths', 'bahai': 'otherfaiths'}
# denomination tag -> short code (labels live in lib/places.ts)
DENOM = [
 (r'anglican|church_of_england|church_in_wales|episcopal', 'anglican'), (r'roman_catholic|catholic', 'catholic'),
 (r'methodist', 'methodist'), (r'baptist', 'baptist'), (r'presbyterian|church_of_scotland|free_church|reformed|united_reformed', 'presbyterian'),
 (r'pentecostal|assemblies_of_god|elim|apostolic|charismatic', 'pentecostal'), (r'orthodox|coptic|greek|russian|serbian|romanian|ethiopian', 'orthodox'),
 (r'evangelical|free_evangelical|independent|non_denominational|nondenominational|christian_brethren|brethren|community', 'evangelical'),
 (r'quaker|friends', 'quaker'), (r'salvation_army', 'salvationarmy'), (r'jehovah', 'jehovah'), (r'mormon|latter', 'ldsc'), (r'lutheran', 'lutheran'),
 (r'seventh', 'adventist'), (r'unitarian', 'unitarian'),
]
cells = {k: collections.defaultdict(list) for k in set(KIND.values())}
seen = set(); stats = collections.Counter()
def address(t):
    a = ' '.join(x for x in (t.get('addr:housenumber') or t.get('addr:housename'), t.get('addr:street')) if x)
    return ', '.join(x for x in (a, t.get('addr:city') or t.get('addr:town') or t.get('addr:village'), t.get('addr:postcode')) if x)[:110]
for path in sys.argv[1:]:
    for e in json.load(open(path)):
        t = e.get('tags') or {}
        lat = e.get('lat') or (e.get('center') or {}).get('lat'); lng = e.get('lon') or (e.get('center') or {}).get('lon')
        kind = KIND.get(t.get('religion'))
        if not kind or lat is None: continue
        if not (49 < lat < 61 and -9 < lng < 2.5): continue
        name = re.sub(r'\s+', ' ', t.get('name', '')).strip()
        if not name: stats['unnamed'] += 1; continue
        if t.get('abandoned') == 'yes' or t.get('ruins') == 'yes' or t.get('building') == 'ruins' or t.get('disused') == 'yes': stats['closed'] += 1; continue
        key = (kind, name.lower(), round(lat * 800), round(lng * 800))   # same place as a node and a way
        if key in seen: stats['dup'] += 1; continue
        seen.add(key)
        den = (t.get('denomination') or '').lower().replace(' ', '_')
        code = ''
        if kind == 'churches' and den:
            for rx, c in DENOM:
                if re.search(rx, den): code = c; break
            else: code = 'other'
        if kind == 'otherfaiths': code = t['religion']
        cells[kind][f'{math.floor(lat / CELL)}_{math.floor(lng / CELL)}'].append([round(lat, 5), round(lng, 5), name[:90], address(t), code])
        stats[kind] += 1
print(dict(stats))
ip = os.path.join(OUT, 'index.json'); idx = json.load(open(ip))
for kind, cs in cells.items():
    d = os.path.join(OUT, kind); os.makedirs(d, exist_ok=True)
    for f in os.listdir(d): os.remove(os.path.join(d, f))
    for k, v in cs.items(): json.dump(v, open(os.path.join(d, k + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    idx['kinds'][kind] = sorted(cs.keys()); print(kind, len(cs), 'cells')
json.dump(idx, open(ip, 'w'), separators=(',', ':'))
