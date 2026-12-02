"""Build data/places.json (the City line's place names) from the GeoNames postal code files.

Run:  python3 scripts/places/build_places.py
Python 3, standard library only. Reads CLIMATE_RAW/geonames/CA.zip and US.zip (default ~/home-guide-climate-raw;
downloaded 2026-11-30, CC BY 4.0, see docs/worksheet-spec.md "Place names"), data/climate/lookup.json and
data/climate/provenance.jsonl.gz (for the province or state of postal codes GeoNames doesn't name).
Writes data/places.json and data/review/places-review.md (names the shortening rule couldn't settle, for a person
to check). Re-running gives the same result.

Rules (approved 2026-11-30):
 - Keyed by the buyer's own postal code: the FSA in Canada, the 5-digit ZIP in the US (every GeoNames ZIP, not
   only the climate lookup's ZCTAs).
 - Canada: "City (neighbourhood / neighbourhood)" keeps the city. "Region (Place)" uses the first place in the
   brackets. Words like "Downtown" are dropped. Then ", AB".
 - US: "Place, ST".
 - No GeoNames name: the province or state name, shown as "in Nunavut". Province or state comes from the other
   GeoNames rows with the same first letter (Canada), or from the climate build's state (US), or a fixed name list
   for the US territories.
"""
import csv, gzip, io, json, os, re, zipfile
from collections import Counter, defaultdict
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
RAW = Path(os.environ.get('CLIMATE_RAW', Path.home() / 'home-guide-climate-raw')) / 'geonames'
FILES = {'CA.zip': '8bb994c38dd017d7850998d99f9c8191d84387f887cccc70f3696210f1748d0f',
         'US.zip': 'eed15db228d5765a4ebdeecc09f6bec18dad13ba15d7564bd2aab92329368699'}
TERRITORIES = {'PR': 'Puerto Rico', 'VI': 'U.S. Virgin Islands', 'GU': 'Guam', 'MP': 'Northern Mariana Islands',
               'AS': 'American Samoa'}
# Fixes for names the rule couldn't settle (Dapo 2026-12-01: names that aren't real places fall back to the nearest
# real city, or the province or state if none). None = no real place: the City line says "in <province>".
OVERRIDES = {
    'H0H': (None, 'Reserved (Santa Claus): not a real place, Canada Post reserves it'),
    'M2M': ('Toronto', 'Willowdale East (Newtonbrook) is a Toronto neighbourhood'),
    'M3C': ('Toronto', 'Don Mills South (Flemingdon Park) is a Toronto neighbourhood'),
    'M3K': ('Toronto', 'Downsview East (CFB Toronto) is a Toronto neighbourhood and a former base'),
    'M5W': ('Toronto', 'Downtown Toronto Stn A PO Boxes: a post office box line, not a place'),
    'P0K': ('Iroquois Falls', '"Iroquois Falls A": the A is a postal suffix'),
    'V0T': ('Daajing Giids', 'Queen Charlotte City was renamed Daajing Giids in 2022 (Dapo 2026-12-01)'),
    'G0V': (None, '"Alouette" could not be confirmed as a place in Saguenay-Lac-St-Jean: province fallback (Dapo 2026-12-01)'),
}
# Small words inside hyphenated Quebec names are lower case (Saint-Joseph-de-Beauce); GeoNames capitalises them.
PARTICLES = re.compile(r"-(De|Du|Des|La|Le|Les|Sur|Aux|En|D'|L')(?=[-A-ZÀ-Ý])")
# Words that mark the part before the bracket as a region, not a city (approved rule: "Eastern, Central, Outer,
# Region and so on").
REGION_WORDS = re.compile(r'\b(Region|Regional|County|Counties|District|Districts|Peninsula|Island|Islands|Strait|'
                          r'Mainland|Valley|Coast|Shore|Kootenays|Territories|Municipality|Highlands|Lakes|Lake|'
                          r'Columbia|Eastern|Western|Northern|Southern|Central|Outer|Inner|Upper|Lower|'
                          r'Northeastern|Northwestern|Southeastern|Southwestern|North Central|South Central|'
                          r'East Central|West Central)\b')
# Leading or trailing words that name part of a city, dropped when what's left is a city.
CITY_PARTS = re.compile(r'^(Downtown|Central|East|West|North|South|Midtown|Old)\s+|\s+(East|West|North|South|Central|'
                        r'South Central|North Central|Southeast|Southwest|Northeast|Northwest)$')


def sha256(p):
    import hashlib
    return hashlib.sha256(p.read_bytes()).hexdigest()


def rows(name):
    p = RAW / name
    assert sha256(p) == FILES[name], f'{name} is not the file downloaded on 2026-11-30'
    z = zipfile.ZipFile(p)
    txt = name.replace('.zip', '.txt')
    return list(csv.reader(io.TextIOWrapper(z.open(txt), encoding='utf-8'), delimiter='\t'))


def shorten_ca(name, cities):
    """Returns (short name, how, needs_review)."""
    m = re.match(r'^(.*?)\s*\((.*?)\)(.*)$', name)   # text after the brackets (R3C) is dropped
    if not m:
        base = CITY_PARTS.sub('', name).strip() or name.strip()
        return base, 'no brackets' + (f' ("{name}" shortened)' if base != name.strip() else ''), False
    before, inside = m.group(1).strip(), m.group(2).strip()
    first = re.split(r'\s*/\s*|\s*,\s*', inside)[0].strip()
    base = CITY_PARTS.sub('', before).strip()
    if base in cities and not REGION_WORDS.search(base):
        return base, 'city before the brackets' + (f' ("{before}" shortened)' if base != before else ''), False
    if REGION_WORDS.search(before):
        return first, 'region before the brackets: first place in the brackets', False
    descriptor = re.search(r'\b(Includes|Enclave|Stn|PO Boxes)\b|^[A-Z]{2,4}\b', inside)
    if '/' not in inside and not descriptor:
        # One place in the brackets and an unmarked name before them: treat the name before as a region.
        return first, 'assumed region before the brackets: first place in the brackets', True
    return base, 'kept the name before the brackets (not a known city or a marked region)', True


def main():
    ca, us = rows('CA.zip'), rows('US.zip')
    lookup = json.loads((REPO / 'data/climate/lookup.json').read_text())
    prov = {}
    with gzip.open(REPO / 'data/climate/provenance.jsonl.gz', 'rt') as f:
        for line in f:
            r = json.loads(line)
            prov[r['key']] = r

    region_names = {}
    first_letter = defaultdict(Counter)
    for r in ca:
        region_names[r[4]] = r[3]
        first_letter[r[1][0]][r[4]] += 1
    for r in us:
        if r[4]:
            region_names[r[4]] = r[3]
    region_names.update(TERRITORIES)

    # A "known city" is a name before brackets that appears at least twice (Calgary, Edmonton, Mississauga ...) or a
    # name that also appears on its own without brackets.
    befores = Counter(re.match(r'^(.*?)\s*\(', r[2]).group(1).strip() for r in ca if '(' in r[2])
    plain = {r[2].strip() for r in ca if '(' not in r[2]}
    cities = {CITY_PARTS.sub('', b).strip() for b, n in befores.items() if n >= 2} | plain
    cities = {c for c in cities if not REGION_WORDS.search(c)}

    places, review, how_counts, fixes = {}, [], Counter(), []
    for r in sorted(ca, key=lambda r: (len(r[1]), r[1])):   # FSA rows first; a few rows are full postal codes
        fsa, name, code = r[1][:3], r[2], r[4]
        if fsa in places:
            continue
        short, how, check = shorten_ca(name, cities)
        if code == 'QC':
            short = PARTICLES.sub(lambda m: '-' + m.group(1).lower(), short)
        if fsa in OVERRIDES:
            fixed, why = OVERRIDES[fsa]
            how, check, short = f'fixed by hand: {why}', False, fixed
        how_counts[how.split(' (')[0].split(':')[0]] += 1
        places[fsa] = [f'{short}, {code}' if short else None, code]
        fixes.append((fsa, name, f'{short}, {code}' if short else f'in {region_names.get(code, code)}', how)) if fsa in OVERRIDES else None
        if check:
            review.append((fsa, name, f'{short}, {code}', how))
    for r in us:
        z, name, code = r[1], r[2], r[4]
        if not code:
            continue
        places[z] = [f'{name}, {code}', code]

    fallbacks = []
    for k in sorted(lookup['e']):
        if k.endswith('*') or k in places:
            continue
        if re.match(r'^[A-Z]\d[A-Z]$', k):
            letters = first_letter[k[0]].most_common()
            code = letters[0][0] if len(letters) == 1 else None
        else:
            code = (prov.get(k) or {}).get('state')
            if code is None:   # e.g. 00913: use the state the other ZIPs with the same first three digits have
                same = Counter((r.get('state')) for kk, r in prov.items() if kk[:3] == k[:3] and r.get('state'))
                code = same.most_common(1)[0][0] if same else None
        if code is None:
            fallbacks.append((k, None))
            review.append((k, '(no GeoNames name)', '(none)', 'no province or state found: needs a person'))
            continue
        places[k] = [None, code]
        fallbacks.append((k, code))

    doc = dict(
        about='Place names for the City line ("near Calgary, AB"), keyed by postal code (Canadian FSA, US ZIP). Each value is '
              '[name, province or state code]; name is null where GeoNames has no name, and the City line then says '
              '"in <region>". Built by scripts/places/build_places.py from GeoNames postal code files.',
        credit='Place names from GeoNames (https://www.geonames.org), licensed under CC BY 4.0 '
               '(https://creativecommons.org/licenses/by/4.0/). Names have been shortened.',
        source=dict(files={k: v for k, v in FILES.items()}, downloaded='2026-11-30', url='https://download.geonames.org/export/zip/'),
        regions=dict(sorted(region_names.items())),
        places=dict(sorted(places.items())))
    (REPO / 'data/places.json').write_text(json.dumps(doc, ensure_ascii=False, separators=(',', ':')))

    lines = ['# Place names: names for a person to check', '',
             'Written by `scripts/places/build_places.py` (report only). '
             f'{len(places):,} postal codes have an entry: {sum(1 for v in places.values() if v[0]):,} with a name and '
             f'{sum(1 for v in places.values() if not v[0]):,} with only a province or state ("in …").', '',
             '## How the Canadian names were shortened', '', '| Rule | Names |', '|---|---|']
    lines += [f'| {h} | {n:,} |' for h, n in how_counts.most_common()]
    lines += ['', '## Postal codes with no GeoNames name (City line says "in <province or state>")', '',
              '| Postal code | Province or state |', '|---|---|']
    lines += [f'| {k} | {c or "(unknown)"} |' for k, c in fallbacks]
    lines += ['', '## Fixed by hand', '', '| FSA | GeoNames name | Shown as | Why |', '|---|---|---|---|']
    lines += [f'| {a} | {b} | {c} | {d} |' for a, b, c, d in fixes]
    lines += ['', '## Names the rule could not settle (checked 2026-12-01: real places, kept)', '',
              'The part before the brackets is neither a known city nor a marked region. Where the brackets hold one place, '
              'the name before them was treated as a region and the place in the brackets is shown; otherwise the name '
              'before the brackets is kept. Please check each one.', '', '| FSA | GeoNames name | Shown as | Why |', '|---|---|---|---|']
    lines += [f'| {a} | {b} | {c} | {d} |' for a, b, c, d in review]
    (REPO / 'data/review/places-review.md').write_text('\n'.join(lines) + '\n')
    print(f'places: {len(places):,}; fallbacks {len(fallbacks)}; to review {len(review)}; rules {dict(how_counts)}')


if __name__ == '__main__':
    main()
