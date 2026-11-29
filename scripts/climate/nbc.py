"""National Building Code of Canada 2020, Division B, Appendix C, Table C-2 (climatic design data).

Reads the hourly wind pressures (1/10 and 1/50, kPa) from the free NBC 2020 PDF that Dapo saved in
CLIMATE_RAW (NR24-28-2020-eng.pdf, Volume 1). Needs pypdf (only this module).
"""
import re
from common import RAW

PDF = RAW / 'NR24-28-2020-eng.pdf'
COLS = ['elev_m', 'jan_2_5', 'jan_1', 'jul_dry', 'jul_wet', 'hdd18', 'rain15min', 'rain1day_50', 'rain_ann', 'moisture_index',
        'ppn_ann', 'driving_rain_pa', 'snow_ss', 'snow_sr', 'wind_q10', 'wind_q50']
PROVINCES = {'British Columbia', 'Alberta', 'Saskatchewan', 'Manitoba', 'Ontario', 'Quebec', 'New Brunswick', 'Nova Scotia',
             'Prince Edward Island', 'Newfoundland and Labrador', 'Yukon', 'Northwest Territories', 'Nunavut'}
NUM = re.compile(r'^-?\d+(\.\d+)?$')


PROV_CODE = {'British Columbia': '59', 'Alberta': '48', 'Saskatchewan': '47', 'Manitoba': '46', 'Ontario': '35', 'Quebec': '24',
             'New Brunswick': '13', 'Nova Scotia': '12', 'Prince Edward Island': '11', 'Newfoundland and Labrador': '10',
             'Yukon': '60', 'Northwest Territories': '61', 'Nunavut': '62'}
_current = {'prov': None}


def _locations(names):
    out = []
    for n in names:
        if n in PROVINCES:
            _current['prov'] = PROV_CODE[n]
            continue
        if n == 'Region':  # second line of a wrapped region heading, e.g. 'Toronto Metropolitan' / 'Region'
            if out:
                out.pop()
            continue
        if n in PROVINCES or n.endswith('Region'):
            continue
        if out and (n.startswith('(') or n[0].islower() or out[-1][0].count('(') > out[-1][0].count(')') or n in ('St.)', 'Ave)')):
            out[-1] = (out[-1][0] + ' ' + n, out[-1][1])
        else:
            out.append((n, _current['prov']))
    return out


def table_c2():
    import pypdf
    r = pypdf.PdfReader(str(PDF))
    rows = {}
    for i in range(600, min(len(r.pages), 720)):
        text = r.pages[i].extract_text() or ''
        if 'Table C-2' not in text or 'Hourly Wind' not in text:
            continue
        lines = [l.strip() for l in text.split('\n') if l.strip()]
        hdr = [j for j, l in enumerate(lines) if 'Wet °C' in l]
        if not hdr:
            continue
        body = lines[hdr[-1] + 1:]
        first = next((j for j, l in enumerate(body) if NUM.match(l)), None)
        if first is None:
            continue
        prov_before = _current['prov']
        locs = _locations(body[:first])
        toks = [l for l in body[first:] if NUM.match(l)]
        n = len(toks) // len(COLS)
        if n != len(locs) or len(toks) % len(COLS):
            _current['prov'] = _current['prov']  # keep province state even when the page is skipped
            continue  # page layout not understood; skipped rather than guessed
        for k, (loc, prov) in enumerate(locs):
            rows[f"{loc}|{prov}"] = {c: float(toks[ci * n + k]) for ci, c in enumerate(COLS)} | {'page': i + 1, 'name': loc, 'pruid': prov}
    return rows


EXTRACT = RAW / 'nbc2020_table_c2_v2.json'


def load():
    """Table C-2 rows, from the cached extract (made by running this file with pypdf installed)."""
    import json
    if EXTRACT.exists():
        return json.loads(EXTRACT.read_text())
    if PDF.exists():
        rows = table_c2()
        EXTRACT.write_text(json.dumps(rows, indent=1))
        return rows
    return None


if __name__ == '__main__':
    import json
    rows = table_c2()
    EXTRACT.write_text(json.dumps(rows, indent=1))
    print(len(rows), 'Table C-2 locations read ->', EXTRACT)
