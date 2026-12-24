#!/usr/bin/env python3
"""Builds public/council-tax/index.json from CouncilData's open API (CC BY 4.0, https://councildata.co.uk).

Keyed by ONS/GSS council code. Keeps each record's verification date and source link, as CouncilData's fair-usage page asks.
Usage: python3 scripts/build-council-tax.py   (re-run each April, or when CouncilData's changes feed shows updates)
"""
import json, os, urllib.request

URL = 'https://councildata.co.uk/api/v1/council-tax/2026-27.json'
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'council-tax')

# CouncilData lists three councils under codes that are not current ONS codes. Corrected here (codes confirmed via postcodes.io and ONS).
FIX = {'E07000002': 'E06000055', 'E07000025': 'E06000053', 'E07000056': 'E06000047'}  # Bedford, Isles of Scilly, County Durham

req = urllib.request.Request(URL, headers={'User-Agent': 'homeverb-build/1.0 (+https://homeverb.co.uk)'})
data = json.load(urllib.request.urlopen(req, timeout=60))
out = {}
for c in data['results']:
    if c.get('status') != 'verified' or not c.get('gss') or not c.get('bands'):
        continue
    letters = sorted(c['bands'].keys())
    out[FIX.get(c['gss'], c['gss'])] = {
        'n': c['council'], 'nat': c['nation'], 'p': c['period'],
        'l': letters, 'b': [c['bands'][k] for k in letters],
        'inc': c.get('includes') or '', 'note': c.get('area_note') or '',
        'v': c.get('verified_date') or '', 'src': [c.get('source_title') or '', c.get('source_url') or ''],
        'pg': c.get('page') or '', 'yoy': c.get('pct_change_yoy'),
    }
os.makedirs(OUT, exist_ok=True)
json.dump(out, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(out), 'councils', os.path.getsize(os.path.join(OUT, 'index.json')), 'bytes')
