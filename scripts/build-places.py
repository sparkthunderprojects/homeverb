#!/usr/bin/env python3
"""Builds the static "places" data used by the map layers and the nearby box.

Sources (all open data):
  schools   DfE Get Information about Schools (England), Scottish School Roll and Locations (Scottish Government),
            Welsh Government maintained schools (DataMapWales), optional Northern Ireland Schools+ export
  stations  DfT NaPTAN (rail, underground, tram/metro)
  gps       NHS Organisation Data Service (GP practices), positions via postcodes.io
  hospitals NHS Organisation Data Service (NHS trust sites with 'hospital' in the name)
  dentists  NHS Organisation Data Service (general and private dental practices, roles RO110 and RO65), positions via postcodes.io

Output: public/places/<kind>/<cell>.json (0.5 degree cells) and public/places/index.json
Usage: python3 scripts/build-places.py <gias.csv> <naptan.csv> [--scotland sco.json] [--wales wales.json] [--ni ni.csv]
  scotland: JSON list of the attribute rows from the ScotGov ScottishSchoolRoll MapServer layer; wales: the WFS GeoJSON of geonode:maintained_schools_wg
"""
import csv, json, math, os, re, sys, time, urllib.request, urllib.parse, collections
from concurrent.futures import ThreadPoolExecutor

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'places')
CELL = 0.5
cells = {k: collections.defaultdict(list) for k in ('schools', 'stations', 'gps', 'hospitals', 'dentists')}

def put(kind, lat, lng, row):
    if not (49 < lat < 61 and -9 < lng < 2.5): return
    cells[kind][f'{math.floor(lat / CELL)}_{math.floor(lng / CELL)}'].append([round(lat, 5), round(lng, 5)] + row)

def title(s):
    s = re.sub(r'\s+', ' ', s.strip().lower())
    out = re.sub(r"(^|[\s\-/(])([a-z])", lambda m: m.group(1) + m.group(2).upper(), s)
    out = re.sub(r"\b(Nhs|Gp|Pcn|Ltd|Llp|Uk)\b", lambda m: m.group(1).upper(), out)
    return re.sub(r"'S\b", "'s", out)

# ---------- schools ----------
# One school list for the whole UK. Every school gets a short row in the map cells
#   [lat, lng, name, phase, type, pupils, gender, ages, id, religion, flags]
# and a fuller record in public/places/sd/<last three digits of the id>.json for its own page.
# id = nation letter + the nation's own school number (e England URN, s Scotland SEED code, w Wales school code, n Northern Ireland).
# flags: S selective, 6 has a sixth form, N has nursery classes, B boarding. A flag is only ever set when the source says so;
# a nation whose data does not cover a detail simply leaves it out, it is never shown as "no".
import unicodedata
details = {}
NO_RELIGION = {'', 'does not apply', 'none', 'not applicable', '---', 'not available', 'non-denominational'}

def slugify(s):
    s = unicodedata.normalize('NFKD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r'(^-|-$)', '', re.sub(r'[^a-z0-9]+', '-', s))

def clean_web(w):
    w = (w or '').strip()
    if not w or w.lower() in ('n/a', 'none'): return ''
    if not re.match(r'^https?://', w, re.I): w = 'http://' + w
    return w if re.match(r'^https?://[^\s"<>]+\.[^\s"<>]+$', w, re.I) else ''

def add_school(nation, code, lat, lng, d):
    """d: name, type, phase, lo, hi, pupils, cap, gender, religion, adm, six, nur, brd, trust, la, addr (list), pc, web, tel"""
    sid = f'{nation}{code}'
    name = re.sub(r'\s+', ' ', d['name']).strip()
    flags = ('S' if d.get('adm') == 'Selective' else '') + ('6' if d.get('six') else '') + ('N' if d.get('nur') else '') + ('B' if d.get('brd') else '')
    religion = d.get('religion', '').strip()
    if religion.lower() in NO_RELIGION: religion = ''
    ages = f"{d['lo']}-{d['hi']}" if d.get('lo') not in (None, '') and d.get('hi') not in (None, '') else ''
    pupils = d.get('pupils') or 0
    put('schools', lat, lng, [name, d.get('phase', ''), d.get('type', ''), pupils, d.get('gender', ''), ages, sid, religion, flags])
    rec = {'n': name, 'k': nation, 'c': str(code), 't': d.get('type', ''), 'p': d.get('phase', ''), 'a': ages, 'u': pupils,
           'lat': round(lat, 5), 'lng': round(lng, 5), 'pc': (d.get('pc') or '').strip()}
    for key, val in (('cap', d.get('cap')), ('g', d.get('gender')), ('r', religion), ('ad', d.get('adm')), ('tr', d.get('trust')),
                     ('la', d.get('la')), ('w', clean_web(d.get('web'))), ('tel', (d.get('tel') or '').strip())):
        if val: rec[key] = val
    for key in ('six', 'nur', 'brd'):
        if d.get(key) is not None: rec[key] = 1 if d[key] else 0   # 0 only where the source says "no"
    addr = [x for x in (d.get('addr') or []) if x and x.strip()]
    if addr: rec['ad1'] = addr
    details[sid] = rec
    return sid

def england(path):
    from pyproj import Transformer
    tr = Transformer.from_crs('EPSG:27700', 'EPSG:4326', always_xy=True)
    n = 0
    skip = {'Universities', 'Online provider', 'Other types', 'Welsh schools'}   # Welsh schools come from the Welsh Government list
    with open(path, encoding='latin-1', newline='') as f:
        for r in csv.DictReader(f):
            if r['EstablishmentStatus (name)'] != 'Open': continue
            grp, phase = r['EstablishmentTypeGroup (name)'], r['PhaseOfEducation (name)']
            if grp in skip or (grp == 'Colleges' and phase != '16 plus'): continue
            try: e, no = float(r['Easting']), float(r['Northing'])
            except ValueError: continue
            lng, lat = tr.transform(e, no)
            pup, cap = r['NumberOfPupils'], r['SchoolCapacity']
            yn = lambda v, yes, no_: True if v == yes else (False if v == no_ else None)
            trust = r['Trusts (name)'].strip()
            add_school('e', int(r['URN']), lat, lng, dict(
                name=r['EstablishmentName'], type=r['TypeOfEstablishment (name)'],
                phase=phase if phase != 'Not applicable' else '',
                lo=r['StatutoryLowAge'], hi=r['StatutoryHighAge'],
                pupils=int(pup) if pup.isdigit() else 0, cap=int(cap) if cap.isdigit() else 0,
                gender=r['Gender (name)'] if r['Gender (name)'] in ('Boys', 'Girls') else '',
                religion=r['ReligiousCharacter (name)'],
                adm=r['AdmissionsPolicy (name)'] if r['AdmissionsPolicy (name)'] in ('Selective', 'Non-selective') else '',
                six=yn(r['OfficialSixthForm (name)'], 'Has a sixth form', 'Does not have a sixth form'),
                nur=yn(r['NurseryProvision (name)'], 'Has Nursery Classes', 'No Nursery Classes'),
                brd=yn(r['Boarders (name)'], 'Boarding school', 'No boarders'),
                trust=trust, la=r['LA (name)'],
                addr=[r['Street'], r['Locality'], r['Town']], pc=r['Postcode'], web=r['SchoolWebsite'], tel=r['TelephoneNum']))
            n += 1
    print('england schools', n)

def scotland(path):
    n = 0
    seen = set()   # a few SEED codes are shared by two schools; the second gets its own number so each has its own page
    for a in json.load(open(path)):
        lat, lng = a.get('latitude'), a.get('longitude')
        if not lat or not lng or not a.get('schoolname'): continue
        pr = a.get('pupilroll')
        code = int(a['seedcode'])
        if code in seen: code = 90000000 + int(a['objectid'])
        seen.add(code)
        add_school('s', code, lat, lng, dict(
            name=a['schoolname'], type=('Grant-aided school' if a.get('centretype') == 'Grant Aided' else 'Local authority school'),
            phase=a['schooltype'] if a['schooltype'] in ('Primary', 'Secondary') else '',
            pupils=int(pr) if pr else 0, religion=a.get('denomination') or '', la=a.get('laname'),
            addr=[a.get('addressline1'), a.get('addressline2'), title(a['addressline3']) if a.get('addressline3') else ''],
            pc=a.get('postcode'), web=a.get('website'), tel=a.get('phone')))
        n += 1
    print('scottish schools', n)

WELSH_PHASE = {'Cynradd': 'Primary', 'Uwchradd': 'Secondary', 'Canol': 'All-through', 'Meithrin': 'Nursery', 'Arbennig': ''}
def wales(path):
    n = 0
    for ft in json.load(open(path))['features']:
        p, g = ft['properties'], ft['geometry']
        if not g or not p.get('school_name'): continue
        lng, lat = g['coordinates']
        t = p.get('school_type') or ''
        add_school('w', int(p['school_code']), lat, lng, dict(
            name=p['school_name'], type=(p.get('governance') or '') + (' school' if p.get('governance') else ''),
            phase=WELSH_PHASE.get(p.get('sector'), ''), pupils=int(p['pupils']) if p.get('pupils') else 0,
            religion=p.get('religious_character') or '', la=p.get('local_authority'),
            addr=[p.get('address_1'), p.get('address_2'), p.get('address_3')], pc=p.get('postcode'), tel=p.get('phone_number')))
        n += 1
    print('welsh schools', n)

def northern_ireland(path):
    """Optional: a Department of Education Schools+ export (CSV). Columns are matched by name; postcodes are geocoded with postcodes.io."""
    rows = list(csv.DictReader(open(path, encoding='utf-8-sig', newline='')))
    def col(r, *names):
        for k in r:
            if k and k.strip().lower() in names: return (r[k] or '').strip()
        return ''
    geo = geocode([col(r, 'postcode', 'post code') for r in rows])
    n = 0
    for r in rows:
        pc, name, ref = col(r, 'postcode', 'post code'), col(r, 'institution name', 'school name', 'name'), col(r, 'de ref', 'deref', 'de reference', 'institution reference number', 'reference')
        g = geo.get(pc)
        if not (pc and name and ref.isdigit() and g and g['latitude']): continue
        low = col(r, 'institution type', 'type', 'school type').lower()
        if 'nursery' in low and 'primary' not in low: phase = 'Nursery'
        elif 'primary' in low or 'prep' in low: phase = 'Primary'
        elif 'post' in low or 'secondary' in low or 'grammar' in low: phase = 'Secondary'
        else: phase = ''
        pup = re.sub(r'\D', '', col(r, 'enrolment', 'total enrolment', 'pupils'))
        add_school('n', int(ref), g['latitude'], g['longitude'], dict(
            name=name, type=col(r, 'management type', 'management', 'institution type', 'type'), phase=phase,
            pupils=int(pup) if pup else 0, religion='', la='',
            addr=[col(r, 'address line 1', 'address 1', 'street'), col(r, 'address line 2', 'address 2'), col(r, 'town', 'address line 3', 'address 3')],
            pc=pc, web=col(r, 'website'), tel=col(r, 'telephone', 'phone')))
        n += 1
    print('northern ireland schools', n)

def write_school_files():
    d = os.path.join(OUT, 'sd'); os.makedirs(d, exist_ok=True)
    for f in os.listdir(d): os.remove(os.path.join(d, f))
    buckets = collections.defaultdict(dict)
    for sid, rec in details.items(): buckets[sid[1:].zfill(3)[-3:]][sid] = rec
    for k, v in buckets.items():
        with open(os.path.join(d, k + '.json'), 'w') as f: json.dump(v, f, ensure_ascii=False, separators=(',', ':'))
    day = time.strftime('%Y-%m-%d')
    with open(os.path.join(OUT, '..', 'sitemap-schools.xml'), 'w') as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
        for sid, rec in sorted(details.items()):
            f.write(f'<url><loc>https://homeverb.co.uk/schools/{slugify(rec["n"])}-{sid}</loc><lastmod>{day}</lastmod></url>\n')
        f.write('</urlset>\n')
    print('school pages', len(details), 'in', len(buckets), 'files')

# ---------- stations ----------
def stations(path):
    import pandas as pd
    df = pd.read_csv(path, usecols=['CommonName', 'StopType', 'Longitude', 'Latitude', 'Status'], low_memory=False)
    df = df[(df.Status == 'active') & df.StopType.isin(['RSE', 'RLY', 'TMU', 'MET', 'PLT'])].dropna(subset=['Latitude', 'Longitude'])
    def kind(r):
        if r.StopType in ('RSE', 'RLY'): return 'rail'
        if r.StopType == 'PLT': return 'tram'
        return 'underground' if 'Underground' in r.CommonName else 'tram'
    df['kind'] = df.apply(kind, axis=1)
    # RSE and TMU are station entrances and RLY is the station itself (some big stations only have an active RLY record, for example Bolton and Manchester Piccadilly): keep one point per station name per kind
    merged = {}
    for r in df.itertuples():
        name = re.sub(r'\s+', ' ', r.CommonName.strip())
        key = (r.kind, re.sub(r'\s+(rail |underground )?station$', '', name.lower()))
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
            shown = next((p[2] for p in c if p[2].lower().endswith('rail station')), c[0][2])
            put('stations', lat, lng, [shown, k]); n += 1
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

def dentists():
    seen, orgs = set(), []
    for role in ('RO110', 'RO65'):
        for o in ods(role):
            if o.get('PostCode') and o['OrgId'] not in seen:
                seen.add(o['OrgId']); orgs.append(o)
    print('dental practices', len(orgs))
    geo = geocode([o['PostCode'] for o in orgs])
    n = 0
    for o in orgs:
        g = geo.get(o['PostCode'])
        if not g or g['latitude'] is None: continue
        put('dentists', g['latitude'], g['longitude'], [title(o['Name']), o['PostCode'].strip(), o['OrgId']]); n += 1
    print('dentists', n)

def write():
    index = {}
    old = os.path.join(OUT, 'index.json')
    if os.path.exists(old): index = json.load(open(old)).get('kinds', {})   # kinds not rebuilt this time keep their files
    for kind, cs in cells.items():
        if not cs: continue
        d = os.path.join(OUT, kind); os.makedirs(d, exist_ok=True)
        for f in os.listdir(d): os.remove(os.path.join(d, f))
        for key, rows in cs.items():
            with open(os.path.join(d, key + '.json'), 'w') as f: json.dump(rows, f, ensure_ascii=False, separators=(',', ':'))
        index[kind] = sorted(cs.keys())
        print(kind, len(cs), 'cells')
    with open(os.path.join(OUT, 'index.json'), 'w') as f: json.dump({'cell': CELL, 'kinds': index, 'built': time.strftime('%Y-%m-%d')}, f, separators=(',', ':'))

if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('gias', nargs='?'); ap.add_argument('naptan', nargs='?'); ap.add_argument('--dentists-only', action='store_true', help='rebuild only the dentist layer and leave every other kind as it is')
    ap.add_argument('--stations-only', action='store_true', help='rebuild only the stations layer'); ap.add_argument('--schools-only', action='store_true', help='leave stations, GPs, hospitals and dentists as they are'); ap.add_argument('--scotland'); ap.add_argument('--wales'); ap.add_argument('--ni')
    a = ap.parse_args()
    if a.dentists_only:
        dentists(); write(); sys.exit(0)
    if a.stations_only:
        stations(a.naptan); write(); sys.exit(0)
    england(a.gias)
    if a.scotland: scotland(a.scotland)
    if a.wales: wales(a.wales)
    if a.ni: northern_ireland(a.ni)
    if not a.schools_only: stations(a.naptan); nhs(); dentists()
    write(); write_school_files()
