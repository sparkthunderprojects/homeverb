#!/usr/bin/env python3
"""Builds public/rents/index.json from the ONS Price Index of Private Rents (PIPR) workbook (Open Government Licence v3.0).

Keyed by ONS/GSS area code (England and Wales local authorities; Scotland is published by Broad Rental Market Area, which a postcode lookup cannot reach, so it is left out).
Each record: n name, m month (YYYY-MM), a average rent all homes, b [1 bed, 2 bed, 3 bed, 4+ bed], t [detached, semi-detached, terraced, flat or maisonette].
Usage: python3 scripts/build-rent-data.py <path to priceindexofprivaterentsukmonthlypricestatistics.xlsx>
Download the latest workbook from https://www.ons.gov.uk/economy/inflationandpriceindices/datasets/priceindexofprivaterentsukmonthlypricestatistics (re-run monthly, or whenever you want the figures refreshed).
"""
import json, os, sys
import openpyxl

src = sys.argv[1]
wb = openpyxl.load_workbook(src, read_only=True, data_only=True)
rows = wb['Table 1'].iter_rows(values_only=True)
next(rows); next(rows)
hdr = list(next(rows))
col = {h: i for i, h in enumerate(hdr)}
want = ['Rental price', 'Rental price one bed', 'Rental price two bed', 'Rental price three bed', 'Rental price four or more bed',
        'Rental price detached', 'Rental price semidetached', 'Rental price terraced', 'Rental price flat maisonette']
latest, best = {}, None
for r in rows:
    if r[0] is None or not r[1]:
        continue
    code = str(r[1])
    if not (code.startswith(('E06', 'E07', 'E08', 'E09', 'W06'))):
        continue
    if code not in latest or r[0] > latest[code][0]:
        latest[code] = r
    best = r[0] if best is None or r[0] > best else best
num = lambda v: int(v) if isinstance(v, (int, float)) else None
out = {}
for code, r in latest.items():
    if r[0] != best:  # skip areas that have dropped out of the latest month
        continue
    v = [num(r[col[w]]) for w in want]
    out[code] = {'n': r[col['Area name']], 'm': r[0].strftime('%Y-%m'), 'a': v[0], 'b': v[1:5], 't': v[5:9]}
dest = os.path.join(os.path.dirname(__file__), '..', 'public', 'rents')
os.makedirs(dest, exist_ok=True)
json.dump(out, open(os.path.join(dest, 'index.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(out), 'areas, month', best.strftime('%Y-%m'))
