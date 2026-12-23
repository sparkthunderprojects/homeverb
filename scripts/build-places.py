#!/usr/bin/env python3
"""Builds the static "places" data used by the map layers and the nearby box.

Sources (all open data):
  schools   DfE Get Information about Schools (all-establishments CSV)
  stations  DfT NaPTAN (rail, underground, tram/metro)
  gps       NHS Organisation Data Service (GP practices), positions via postcodes.io
  hospitals NHS Organisation Data Service (NHS trust sites with 'hospital' in the name)

Output: public/places/<kind>/<cell>.json (0.5 degree cells) and public/places/index.json
Usage: python3 scripts/build-places.py <gias.csv> <naptan.csv>
"""
import csv, json, math, os, re, sys, time, urllib.request, urllib.parse, collections
from concurrent.futures import ThreadPoolExecutor

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'places')
CELL = 0.5
cells = {k: collections.defaultdict(list) for k in ('schools', 'stations', 'gps', 'hospitals')}

def put(kind, lat, lng, row):
    if not (49 < lat < 61 and -9 < lng < 2.5): return
    cells[kind][f'{math.floor(lat / CELL)}_{math.floor(lng / CELL)}'].append([round(lat, 5), round(lng, 5)] + row)

def title(s):
    s = re.sub(r'\s+', ' ', s.strip().lower())
    out = re.sub(r"(^|[\s\-/(])([a-z])", lambda m: m.group(1) + m.group(2).upper(), s)
    out = re.sub(r"\b(Nhs|Gp|Pcn|Ltd|Llp|Uk)\b", lambda m: m.group(1).upper(), out)
    return re.sub(r"'S\b", "'s", out)

# ---------- schools ----------
def schools(path):
    from pyproj import Transformer
    tr = Transformer.from_crs('EPSG:27700', 'EPSG:4326', always_xy=True)
    n = 0
    with open(path, encoding='latin-1', newline='') as f:
        for r in csv.DictReader(f):
            if r['EstablishmentStatus (name)'] != 'Open': continue
            try: e, no = float(r['Easting']), float(r['Northing'])
            except ValueError: continue
            lng, lat = tr.transform(e, no)
            lo, hi = r.get('StatutoryLowAge', ''), r.get('StatutoryHighAge', '')
            pupils = r.get('NumberOfPupils', '')
            put('schools', lat, lng, [
                r['EstablishmentName'].strip(),
                r['PhaseOfEducation (name)'] if r['PhaseOfEducation (name)'] != 'Not applicable' else '',
                r['TypeOfEstablishment (name)'],
                int(pupils) if pupils.isdigit() else 0,
                r['Gender (name)'] if r['Gender (name)'] in ('Boys', 'Girls') else '',
                f'{lo}-{hi}' if lo and hi else '',
                int(r['URN']),
            ])
            n += 1
    print('schools', n)

# ---------- stations ----------
def stations(path):
    import pandas as pd
    df = pd.read_csv(path, usecols=['CommonName', 'StopType', 'Longitude', 'Latitude', 'Status'], low_memory=False)
    df = df[(df.Status == 'active') & df.StopType.isin(['RSE', 'TMU', 'MET', 'PLT'])].dropna(subset=['Latitude', 'Longitude'])
    def kind(r):
        if r.StopType == 'RSE': return 'rail'
        if r.StopType == 'PLT': return 'tram'
        return 'underground' if 'Underground' in r.CommonName else 'tram'
    df['kind'] = df.apply(kind, axis=1)
    # RSE and TMU are station entrances: keep one point per station name per kind
    merged = {}
    for r in df.itertuples():
        name = re.sub(r'\s+', ' ', r.CommonName.strip())
        key = (r.kind, name.lower())
        merged.setdefault(key, []).append((r.Latitude, r.Longitude, name))
    n = 0
    for (k, _), pts in merged.items():
        # cluster entrances within ~600 m of the first point; others with the same name elsewhere stay separate
        clusters = []
        for lat, lng, name in pts:
            for c in clusters:
                if abs(c[0][0] - lat) < 0.006 and abs(c[0][1] - lng) < 0.01: c.append((lat, lng, name)); break
            else: clusters.append([(lat, lng, name)])
        for c in clusters:
            lat = sum(p[0] for p in c) / len(c); lng = sum(p[1] for p in c) / len(c)
            put('stations', lat, lng, [c[0][2], k]); n += 1
    print('stations', n)

# ---------- NHS ----------
def http_json(url, data=None):
    headers = {'Accept': '*/*', 'User-Agent': 'homeverb-data-build'}
    if data: headers['Content-Type'] = 'application/json'
    req = urllib.request.Request(url, data=data, headers=headers)
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
        except Exception as e:
            if attempt == 3: raise
            time.sleep(2 * (attempt + 1))

def ods(role):
    out, off = [], 1
    while True:
        url = 'https://directory.spineservices.nhs.uk/ORD/2-0-0/organisations?' + urllib.parse.urlencode({'Roles': role, 'Status': 'Active', 'Limit': 1000, 'Offset': off})
        orgs = http_json(url).get('Organisations', [])
        out += orgs
        if len(orgs) < 1000: break
        off += 1000
    return out

def geocode(postcodes):
    pcs = sorted(set(p for p in postcodes if p))
    res = {}
    def batch(chunk):
        j = http_json('https://api.postcodes.io/postcodes', json.dumps({'postcodes': chunk}).encode())
        return {x['query']: x['result'] for x in j['result'] if x['result']}
    chunks = [pcs[i:i + 100] for i in range(0, len(pcs), 100)]
    with ThreadPoolExecutor(3) as ex:
        for d in ex.map(batch, chunks): res.update(d)
    return res

def nhs():
    gp = [o for o in ods('RO76') if o.get('PostCode')]
    hosp = [o for o in ods('RO198') if o.get('PostCode') and re.search(r'hospital|infirmary', o['Name'], re.I)]
    print('GP practices', len(gp), 'hospital sites', len(hosp))
    geo = geocode([o['PostCode'] for o in gp + hosp])
    # Many records share one hospital site (wards, clinics, departments): keep one per postcode,
    # preferring a plain "... Hospital" name over "X Unit - Y Hospital" style entries.
    by_pc = {}
    for o in hosp: by_pc.setdefault(o['PostCode'].strip(), []).append(o)
    def plain(o):
        n = o['Name']
        return (bool(re.search(r' - |\(|unit|service|clinic|ward|dept|department|hub|team|opd|a&e|mental|diabetes|screening', n, re.I)), len(n))
    hosp = [sorted(v, key=plain)[0] for v in by_pc.values()]
    print('hospital sites after de-duplication', len(hosp))
    for kind, orgs in (('gps', gp), ('hospitals', hosp)):
        n = 0
        for o in orgs:
            g = geo.get(o['PostCode'])
            if not g or g['latitude'] is None: continue
            put(kind, g['latitude'], g['longitude'], [title(o['Name']), o['PostCode'].strip(), o['OrgId']]); n += 1
        print(kind, n)

def write():
    index = {}
    for kind, cs in cells.items():
        d = os.path.join(OUT, kind); os.makedirs(d, exist_ok=True)
        for f in os.listdir(d): os.remove(os.path.join(d, f))
        for key, rows in cs.items():
            with open(os.path.join(d, key + '.json'), 'w') as f: json.dump(rows, f, ensure_ascii=False, separators=(',', ':'))
        index[kind] = sorted(cs.keys())
        print(kind, len(cs), 'cells')
    with open(os.path.join(OUT, 'index.json'), 'w') as f: json.dump({'cell': CELL, 'kinds': index, 'built': time.strftime('%Y-%m-%d')}, f, separators=(',', ':'))

if __name__ == '__main__':
    schools(sys.argv[1]); stations(sys.argv[2]); nhs(); write()
