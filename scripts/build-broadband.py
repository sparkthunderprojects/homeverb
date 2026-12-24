#!/usr/bin/env python3
"""Builds static broadband data per postcode district from Ofcom's Connected Nations open data (OGL v3).

Inputs: the unzipped Ofcom "fixed postcode coverage" and "fixed postcode performance" folders.
Output: public/broadband/<DISTRICT>.json  ->  { "<inward code, e.g. 1AB>": [sfbb, ufbb, gigabit, under10, medDown] }
  sfbb/ufbb/gigabit are cumulative: % of premises that can get at least 30 / 300 / 1000 Mbit/s (Ofcom's superfast, ultrafast, gigabit).
  under10 = % of premises unable to receive 10 Mbit/s. medDown = median download speed in Mbit/s (null where Ofcom gives none).
Usage: python3 scripts/build-broadband.py <coverage_dir> <performance_dir>
"""
import csv, glob, json, os, sys, collections

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'broadband')
cov_dir, perf_dir = sys.argv[1], sys.argv[2]

def num(v, digits=0):
    v = (v or '').strip()
    if v == '': return None
    try: x = float(v)
    except ValueError: return None
    return int(round(x)) if digits == 0 else round(x, digits)

def key(pc):  # 'SL00JZ' -> ('SL0', '0JZ')
    pc = pc.replace(' ', '').upper()
    return pc[:-3], pc[-3:]

rows = collections.defaultdict(dict)  # district -> inward -> list
for f in sorted(glob.glob(os.path.join(cov_dir, '**', '*.csv'), recursive=True)):
    for r in csv.DictReader(open(f, encoding='utf-8-sig', newline='')):
        d, i = key(r['postcode'])
        v = [num(r['SFBB availability (% premises)']), num(r['UFBB availability (% premises)']),
             num(r['Gigabit availability (% premises)']), num(r['% of premises unable to receive 10Mbit/s'])]
        # a postcode with every figure at zero has no premises Ofcom could assess
        bucket = [num(r[k]) for k in r if k.startswith('% of premises with ') and k.endswith('download speed')]
        if not any(x for x in v[:3]) and not any(bucket): continue
        rows[d][i] = v + [None]

perf = 0
for f in sorted(glob.glob(os.path.join(perf_dir, '**', '*.csv'), recursive=True)):
    for r in csv.DictReader(open(f, encoding='utf-8-sig', newline='')):
        d, i = key(r['postcode'])
        md = num(r['Median download speed (Mbit/s)'])
        if md is None: continue
        row = rows[d].setdefault(i, [None, None, None, None, None])
        row[4] = md
        perf += 1

os.makedirs(OUT, exist_ok=True)
for old in glob.glob(os.path.join(OUT, '*.json')): os.remove(old)
total = 0
for d, m in rows.items():
    with open(os.path.join(OUT, f'{d}.json'), 'w') as fh:
        json.dump(m, fh, separators=(',', ':'))
    total += len(m)
print(f'{len(rows)} districts, {total} postcodes, {perf} with measured speeds')
