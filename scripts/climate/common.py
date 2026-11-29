"""Shared settings and helpers for the climate build (Python standard library only).

Raw downloads are cached outside the repo, in CLIMATE_RAW (default ~/home-guide-climate-raw).
Every download is logged with its size; the build stops if the running total passes the cap
(300 MB, Dapo's limit from Step 7d) so we can ask before going further.
"""
import hashlib, json, math, os, time, urllib.parse, urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
RAW = Path(os.environ.get('CLIMATE_RAW', Path.home() / 'home-guide-climate-raw'))
RAW.mkdir(parents=True, exist_ok=True)
LOG = RAW / 'download_log.json'
CAP_BYTES = 300 * 1024 * 1024  # Dapo: 100 MB (Step 7), 200 MB (Step 7b), 300 MB (Step 7d)
UA = 'Mozilla/5.0'

PERIOD = (1991, 2020)
# Station matching (Dapo, Step 7): within 50 km and 150 m of elevation, widening to 100 km and 300 m.
TIERS = [(50, 150), (100, 300)]
# A year counts for an element if at least 90% of its days have a value; an element needs 20 such years.
YEAR_COMPLETE = 0.90
MIN_YEARS = 20
# Stations this close (km) and this similar in height (m) are joined into one series, as ECCC does
# when a station is replaced at the same site.
JOIN_KM, JOIN_M = 3.0, 30.0

# The 10 pilot places: one downtown postal prefix or ZIP each.
PLACES = [
    dict(place='Calgary', country='CA', postal='T2P'),
    dict(place='Halifax', country='CA', postal='B3J'),
    dict(place='Toronto', country='CA', postal='M5H'),
    dict(place='Vancouver', country='CA', postal='V6C'),
    dict(place='Winnipeg', country='CA', postal='R3C'),
    dict(place='Phoenix', country='US', postal='85004'),
    dict(place='Miami', country='US', postal='33130'),
    dict(place='Denver', country='US', postal='80202'),
    dict(place='Minneapolis', country='US', postal='55401'),
    dict(place='Houston', country='US', postal='77002'),
]


def _log():
    return json.loads(LOG.read_text()) if LOG.exists() else {'total_bytes': 0, 'files': {}}


def downloaded_total():
    return _log()['total_bytes']


def fetch(url, params=None, cache_name=None, binary=False, retries=3):
    """GET a URL (params URL-encoded), cache it under RAW, log its size, enforce the cap."""
    full = url + ('?' + urllib.parse.urlencode(params) if params else '')
    name = cache_name or ('c_' + hashlib.md5(full.encode()).hexdigest()[:16])
    path = RAW / 'cache' / name
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        data = path.read_bytes()
    else:
        log = _log()
        if log['total_bytes'] > CAP_BYTES:
            raise SystemExit(f"Download cap reached ({log['total_bytes']/1e6:.1f} MB). Ask Dapo before downloading more.")
        for i in range(retries):
            try:
                req = urllib.request.Request(full, headers={'User-Agent': UA})
                with urllib.request.urlopen(req, timeout=300) as r:
                    data = r.read()
                break
            except Exception as e:
                if i == retries - 1:
                    raise
                time.sleep(3 * (i + 1))
        path.write_bytes(data)
        log['total_bytes'] += len(data)
        log['files'][name] = dict(url=full, bytes=len(data), fetched=time.strftime('%Y-%m-%d'))
        LOG.write_text(json.dumps(log, indent=1))
    return data if binary else data.decode('utf-8', 'replace')


def km(lat1, lon1, lat2, lon2):
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def tier_of(dist_km, delev_m):
    for i, (d, e) in enumerate(TIERS, 1):
        if dist_km <= d and abs(delev_m) <= e:
            return i
    return None
