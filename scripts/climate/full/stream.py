"""Streaming download helpers for the full build (Step 8).

Rules from Dapo: download one station or file at a time, compute the summary, delete the raw data before
the next one; keep total disk use under 8 GB and stop with a warning at 6 GB; resume after a stop.
Raw responses are held in memory and never written to disk, except files that are kept whole on purpose.
"""
import hashlib, json, os, shutil, threading, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(os.environ.get('CLIMATE_RAW', Path.home() / 'home-guide-climate-raw'))
FULL = ROOT / 'full'
SUMMARIES = FULL / 'summaries'
KEEP = FULL / 'keep'            # datasets kept whole (station lists, boundaries, fire points, tracks, normals)
POINTS = FULL / 'points'        # small per-point lookups (elevation, FEMA, WRC), kept compact
CHECKPOINTS = FULL / 'checkpoints'
OLD_CACHE = ROOT / 'cache'      # pilot cache: read where it helps, never modified
for d in (SUMMARIES, KEEP, POINTS, CHECKPOINTS):
    d.mkdir(parents=True, exist_ok=True)

LOG = FULL / 'download_log.json'
DOWNLOAD_CAP = int(21e9)        # Dapo (2026-11-30): raised to 21 GB to rebuild the places moved to population-weighted points
DISK_WARN = 6 * 1024 ** 3       # Dapo: warn (and stop) at 6 GB
UA = 'Mozilla/5.0'
_lock = threading.Lock()
_state = {'bytes': 0, 'files': 0, 'last_disk_check': 0.0}
if LOG.exists():
    _state.update(json.loads(LOG.read_text()))


class DiskWarning(SystemExit):
    pass


def disk_used():
    total = 0
    for dp, dn, fn in os.walk(ROOT):
        for f in fn:
            try:
                total += os.path.getsize(os.path.join(dp, f))
            except OSError:
                pass
    return total


def check_disk(force=False):
    now = time.time()
    if not force and now - _state['last_disk_check'] < 60:
        return
    _state['last_disk_check'] = now
    used = disk_used()
    if used > DISK_WARN:
        raise DiskWarning(f'DISK WARNING: climate data folder is using {used / 1e9:.2f} GB (limit 6 GB warning, 8 GB maximum). Stopped.')


def _account(n):
    with _lock:
        _state['bytes'] += n
        _state['files'] += 1
        if _state['files'] % 200 == 0:
            LOG.write_text(json.dumps({k: _state[k] for k in ('bytes', 'files')}))
        stop_at = int(os.environ.get('STOP_AT_BYTES', 0))   # optional lower limit for one task (never raises the cap)
        if stop_at and _state['bytes'] > stop_at:
            LOG.write_text(json.dumps({k: _state[k] for k in ('bytes', 'files')}))
            raise SystemExit(f"Task download limit reached ({_state['bytes'] / 1e9:.3f} GB in the log). Ask Dapo before going further.")
        if _state['bytes'] > DOWNLOAD_CAP:
            LOG.write_text(json.dumps({k: _state[k] for k in ('bytes', 'files')}))
            raise SystemExit(f"Download cap reached ({_state['bytes'] / 1e9:.2f} GB). Ask Dapo before going further.")


def flush_log():
    with _lock:
        LOG.write_text(json.dumps({k: _state[k] for k in ('bytes', 'files')}))


def downloaded():
    return _state['bytes']


def get(url, params=None, data=None, binary=False, retries=4, old_cache_name=None, timeout=300):
    """Fetch into memory (POST when data is given). If the pilot cache has this response, read it from there (the cache is never modified)."""
    if old_cache_name:
        p = OLD_CACHE / old_cache_name
        if p.exists():   # reuse the pilot's copy (the pilot cache is left in place; nothing here deletes files)
            b = p.read_bytes()
            return b if binary else b.decode('utf-8', 'replace')
    full = url + ('?' + urllib.parse.urlencode(params) if params else '')
    body = urllib.parse.urlencode(data).encode() if data else None
    for i in range(retries):
        try:
            req = urllib.request.Request(full, data=body, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                b = r.read()
            _account(len(b))
            return b if binary else b.decode('utf-8', 'replace')
        except SystemExit:
            raise
        except Exception:
            if i == retries - 1:
                raise
            time.sleep(4 * (i + 1))


def keep_file(name, url, params=None):
    """Download a dataset that is kept whole (once)."""
    p = KEEP / name
    if not p.exists():
        old = OLD_CACHE / name
        if old.exists():
            shutil.copyfile(str(old), p)
        else:
            p.write_bytes(get(url, params, binary=True))
    return p


def summary_path(kind, gid):
    safe = gid.replace('/', '_')
    d = SUMMARIES / kind
    d.mkdir(parents=True, exist_ok=True)
    return d / f'{safe}.json'


_glocks = {}


def group_lock(key):
    with _lock:
        if key not in _glocks:
            _glocks[key] = threading.Lock()
        return _glocks[key]


def cached_summary(kind, gid, builder):
    """Return the stored summary for a station group, building it (download, summarise, discard raw) if missing."""
    p = summary_path(kind, gid)
    with group_lock(kind + gid):
        if p.exists():
            return json.loads(p.read_text())
        check_disk()
        s = builder()
        p.write_text(json.dumps(s, separators=(',', ':')))
        return s


class PointStore:
    """Small per-point lookups stored as one JSON-lines file per kind (resumable)."""

    def __init__(self, kind):
        self.path = POINTS / f'{kind}.jsonl'
        self.data = {}
        if self.path.exists():
            for line in self.path.read_text().splitlines():
                if line.strip():
                    k, v = json.loads(line)
                    self.data[k] = v
        self.lock = threading.Lock()

    def get(self, k):
        return self.data.get(k)

    def has(self, k):
        return k in self.data

    def put(self, k, v):
        with self.lock:
            self.data[k] = v
            with self.path.open('a') as f:
                f.write(json.dumps([k, v], separators=(',', ':')) + '\n')


class FailGuard:
    """Stops the build if more than `limit` lookups fail in a row (Dapo, Step 8)."""

    def __init__(self, limit=20):
        self.limit, self.streak, self.last = limit, 0, ''
        self.lock = threading.Lock()

    def ok(self):
        with self.lock:
            self.streak = 0

    def fail(self, what):
        with self.lock:
            self.streak += 1
            self.last = what
            if self.streak > self.limit:
                flush_log()
                raise SystemExit(f'STOPPED: {self.streak} lookups failed in a row (last: {what}). Fix the cause before restarting.')


guard = FailGuard(20)
