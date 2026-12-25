#!/usr/bin/env python3
"""Builds the mosques map layer from the MuslimsInBritain.org list (CSV: longitude, latitude, "*[tags]Name. Address. Phone").
Only full-time places are kept: no Republic of Ireland, no student rooms, no hospital/airport/shopping multi-faith rooms,
no hired Friday-only halls, nothing marked unsure. Phone numbers are NOT written to the output. The tradition tag(s) the directory gives (Arab, Deob, Maud, Salf, Shia, Brel, Sufi) are kept as a fifth column, as the directory states them.
Output: public/places/mosques/<cell>.json rows [lat, lng, name, address, traditions]; updates public/places/index.json.
Usage: python3 scripts/build-mosques.py MosquesDec26.csv
"""
import csv, html, json, math, os, re, sys, collections
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'places'); CELL = 0.5
src = sys.argv[1]
rows = list(csv.reader(open(src, encoding='cp1252', errors='replace')))
cells = collections.defaultdict(list); stats = collections.Counter()
def tidy(s):
    s = html.unescape(re.sub(r'<br\s*/?>', ' ', s or '')); return re.sub(r'\s+', ' ', s).strip(' .')
def roi(lat, lng, text):
    if '+353' in text: return True
    return (lng < -5.9 and lat < 54.05) or (lng < -7.5 and lat >= 54.9)   # south of the border, and Donegal
for r in rows:
    try: lng, lat, txt = float(r[0]), float(r[1]), r[2]
    except Exception: stats['bad'] += 1; continue
    m = re.match(r'^\s*([*?]?)((?:\[[^\]]*\])*)\s*(.*)$', txt, re.S)
    prefix, tags, rest = m.group(1), m.group(2), m.group(3)
    blocks = re.findall(r'\[([^\]]*)\]', tags)
    first = blocks[0] if blocks else ''
    unsure = any('unsure' in b.lower() for b in blocks) or bool(re.match(r'^\s*\[unsure\]', rest, re.I))
    rest = re.sub(r'^\s*\[unsure\]\s*', '', rest, flags=re.I)
    if roi(lat, lng, txt): stats['ireland'] += 1; continue
    if 'Stdnt' in first or 'multi' in first: stats['student/multifaith'] += 1; continue
    parts = [tidy(p) for p in re.split(r'\.\s+', html.unescape(rest))]
    name = parts[0] if parts else ''
    address = parts[1] if len(parts) > 1 else ''
    if re.search(r"jumu.?ah|prayer room|quiet room|faith room|chaplaincy|musalla|musallah\b|private\)", name, re.I) and not re.search(r'mosque|masjid', name, re.I): stats['hired/rooms'] += 1; continue
    if unsure: stats['unsure'] += 1; continue
    if not name or (re.search(r'madr[ae]s|medressa|educat|learning|academy|school|trust|foundation|uloom|ulum|alum|institute|welcome centre', name, re.I) and not re.search(r'mosque|masjid|jam[ie]|jaame', name, re.I)): stats['school-like'] += 1; continue
    # a lone J means "Friday prayers only" in a hired space
    core = re.sub(r'^\d+', '', first)
    if re.match(r'^(W|NoW)?J$', core) or core.startswith('J') and not core.startswith('Jm'): stats['friday-only'] += 1; continue
    if not (49 < lat < 61 and -9 < lng < 2.5): stats['outside'] += 1; continue
    address = re.sub(r'\.\.\.*$', '', address).strip()
    if re.fullmatch(r'(not known|n/a|not connected)', address, re.I): address = ''
    trad = ' '.join(t for t in re.findall(r'Arab|Deob|Maud|Salf|Shia|Brel|Sufi', first))
    cells[f'{math.floor(lat / CELL)}_{math.floor(lng / CELL)}'].append([round(lat, 5), round(lng, 5), name[:90], address[:110], trad])
    stats['kept'] += 1
print(dict(stats))
d = os.path.join(OUT, 'mosques'); os.makedirs(d, exist_ok=True)
for f in os.listdir(d): os.remove(os.path.join(d, f))
for k, v in cells.items(): json.dump(v, open(os.path.join(d, k + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
ip = os.path.join(OUT, 'index.json'); idx = json.load(open(ip)); idx['kinds']['mosques'] = sorted(cells.keys())
json.dump(idx, open(ip, 'w'), separators=(',', ':'))
print(len(cells), 'cells')
