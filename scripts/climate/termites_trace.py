"""Trace the US termite hazard bands into our own grid -> data/climate/termite_bands.json (Step 9).

Source: USDA Forest Service, "Subterranean Termites: Their Prevention and Control in Buildings", Home and Garden
Bulletin 64 (2006), Figure 1 "Relative hazard of subterranean termite infestations in the United States"
(Forest Service authors, no copyright notice; see data/review/frost-free-termites.md). The figure image is read
from the PDF saved outside the repo and is never copied into the repo or shown: only our own band grid is kept.

Run once (needs pypdf and pillow, e.g. in a scratch venv; the climate build itself stays standard library only):
    python3 scripts/climate/termites_trace.py
Reads  CLIMATE_RAW/termites/hgb64-2006.pdf (default ~/home-guide-climate-raw)
Writes data/climate/termite_bands.json: a 0.1-degree grid over the lower 48 states, one character per cell:
    0 outside the drawn outline (sea, Great Lakes, Canada, Mexico), 1 Region I Very Heavy, 2 Region II Moderate to Heavy, 3 Region III Slight to Moderate, 4 Region IV None to Slight
Hawaii (Region I) and Alaska (Region IV) are insets on the figure and are given by state in fix_step9.py.

How the trace works:
 1. The figure is lined up with real coordinates using 18 control points (state corners picked by hand on the
    figure; listed in CONTROL below with their real longitude and latitude). The figure uses a conic projection,
    so points are projected with Albers equal-area (29.5/45.5 N, centred 96 W) and fitted to the figure's pixels
    with a least-squares affine transform. The fit's error is printed and stored.
 2. Each pixel is put into the nearest of the four band colours. Outline pixels (dark, or blurred so they are far
    from every band colour) take the most common band around them, preferring a land band over white (sea or
    Region IV) so coastal outlines don't turn into Region IV.
 3. White joined to the edge of the figure is sea ("0"); white inside the outline is Region IV. Pixels within
    3 px of the sea (the blurred coast outline) are cleared and filled from the band inland.
 4. Each grid cell centre is projected into the figure and gets the band of the pixel it lands on.
"""
import hashlib, io, json, math, os, sys
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
RAW = Path(os.environ.get('CLIMATE_RAW', Path.home() / 'home-guide-climate-raw'))
PDF = RAW / 'termites' / 'hgb64-2006.pdf'
PDF_SHA256 = 'bc03dc93eaa8c31dd0f1c41547614128f4e3a3b81643780d9f853950ad90daff'
OUT = REPO / 'data' / 'climate' / 'termite_bands.json'

# (longitude, latitude) -> (pixel x, pixel y) on the figure image (869 x 712 px), picked by hand on zoomed crops.
CONTROL = [
    ((-111.05, 45.00), (237, 125)),   # Wyoming NW corner
    ((-104.06, 45.00), (334, 136)),   # Wyoming NE corner
    ((-104.05, 41.00), (331, 211)),   # Wyoming SE corner
    ((-102.05, 41.00), (356, 216)),   # Colorado NE corner
    ((-102.05, 40.00), (355, 234)),   # Colorado / Nebraska / Kansas
    ((-109.045, 37.00), (247, 283)),  # Four Corners
    ((-102.04, 37.00), (352, 292)),   # Colorado / Kansas / Oklahoma
    ((-103.00, 37.00), (338, 290)),   # Oklahoma panhandle NW corner
    ((-103.00, 36.50), (339, 299)),   # Oklahoma panhandle SW corner
    ((-114.04, 42.00), (187, 175)),   # Nevada / Idaho / Utah
    ((-116.92, 46.00), (166, 89)),    # Washington / Oregon / Idaho
    ((-96.45, 43.50), (438, 171)),    # Minnesota / Iowa / South Dakota
    ((-85.605, 34.984), (610, 327)),  # Tennessee / Georgia / Alabama
    ((-85.00, 31.00), (628, 402)),    # Georgia / Florida / Alabama
    ((-80.52, 39.72), (673, 224)),    # Pennsylvania SW corner
    ((-74.69, 41.36), (748, 178)),    # New York / New Jersey / Pennsylvania
    ((-94.62, 37.00), (466, 295)),    # Kansas / Missouri / Oklahoma
    ((-94.62, 36.50), (467, 305)),    # Missouri / Oklahoma / Arkansas
]
COLOURS = {'1': (10, 95, 240), '2': (100, 155, 245), '3': (180, 205, 245), '4': (245, 245, 245)}
MASKS = [(0, 365, 290, 712), (500, 530, 869, 712)]   # Alaska/Hawaii insets, legend
COAST_PX = 3
GRID = dict(lat0=24.0, lat1=50.0, lon0=-125.0, lon1=-66.0, step=0.1)


def albers(lon, lat, lat1=29.5, lat2=45.5, lat0=23.0, lon0=-96.0):
    p1, p2, p0 = map(math.radians, (lat1, lat2, lat0))
    n = (math.sin(p1) + math.sin(p2)) / 2
    C = math.cos(p1) ** 2 + 2 * n * math.sin(p1)
    rho = lambda p: math.sqrt(C - 2 * n * math.sin(p)) / n
    th = n * math.radians(lon - lon0)
    r = rho(math.radians(lat))
    return r * math.sin(th), rho(p0) - r * math.cos(th)


def solve(A, b):
    """Least squares for a 3-column design matrix (normal equations, Gaussian elimination)."""
    M = [[sum(A[k][i] * A[k][j] for k in range(len(A))) for j in range(3)] + [sum(A[k][i] * b[k] for k in range(len(A)))] for i in range(3)]
    for i in range(3):
        piv = max(range(i, 3), key=lambda r: abs(M[r][i]))
        M[i], M[piv] = M[piv], M[i]
        for r in range(3):
            if r != i:
                f = M[r][i] / M[i][i]
                M[r] = [a - f * c for a, c in zip(M[r], M[i])]
    return [M[i][3] / M[i][i] for i in range(3)]


def fit():
    A = [[*albers(*ll), 1.0] for ll, _ in CONTROL]
    cx = solve(A, [px[0] for _, px in CONTROL])
    cy = solve(A, [px[1] for _, px in CONTROL])
    to_px = lambda lon, lat: (lambda x, y: (cx[0] * x + cx[1] * y + cx[2], cy[0] * x + cy[1] * y + cy[2]))(*albers(lon, lat))
    res = [math.dist(to_px(*ll), px) for ll, px in CONTROL]
    return to_px, res


def load_image():
    from pypdf import PdfReader
    from PIL import Image
    data = PDF.read_bytes()
    assert hashlib.sha256(data).hexdigest() == PDF_SHA256, 'PDF is not the 2006 bulletin read for Step 9'
    page = next(p for p in PdfReader(io.BytesIO(data)).pages if 'Figure 1.' in (p.extract_text() or ''))
    return Image.open(io.BytesIO(page.images[0].data)).convert('RGB')


def classify(im):
    W, H = im.size
    px = im.load()
    band = [[None] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            r, g, b = px[x, y]
            if any(x0 <= x < x1 and y0 <= y < y1 for x0, y0, x1, y1 in MASKS):
                band[y][x] = '4'
            else:
                k = min(COLOURS, key=lambda k: sum((a - c) ** 2 for a, c in zip((r, g, b), COLOURS[k])))
                far = sum((a - c) ** 2 for a, c in zip((r, g, b), COLOURS[k])) > 40 ** 2
                band[y][x] = None if far else k   # outlines and their blurred edges are filled below
    # sea: white pixels joined to the edge of the image through white only (outlines block it). White inside the
    # outline is Region IV; white outside it is sea or a Great Lake ('0').
    from collections import deque
    q = deque((x, y) for x in range(W) for y in (0, H - 1)) + deque((x, y) for y in range(H) for x in (0, W - 1))
    seen = set()
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < W and 0 <= y < H) or band[y][x] != '4':
            continue
        seen.add((x, y))
        band[y][x] = '0'
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    # The coast outline blurs into the white sea, and those blurred pixels look like the pale Region III colour.
    # Clear everything within COAST_PX of the sea and let the fill below bring the inland band out to the coast.
    near_sea = [(x, y) for y in range(H) for x in range(W) if band[y][x] not in ('0',)
                and any(0 <= x + dx < W and 0 <= y + dy < H and band[y + dy][x + dx] == '0'
                        for dx in range(-COAST_PX, COAST_PX + 1) for dy in range(-COAST_PX, COAST_PX + 1))]
    for x, y in near_sea:
        band[y][x] = None
    for _ in range(12):   # fill outlines from their neighbours
        fills = {}
        for y in range(H):
            for x in range(W):
                if band[y][x] is None:
                    around = Counter(band[yy][xx] for yy in range(max(0, y - 3), min(H, y + 4)) for xx in range(max(0, x - 3), min(W, x + 4)) if band[yy][xx])
                    land = Counter({k: n for k, n in around.items() if k not in ('0', '4')})
                    if land or around:   # a coast or band outline takes the land band beside it, not the white sea
                        fills[(x, y)] = (land or around).most_common(1)[0][0]
        for (x, y), v in fills.items():
            band[y][x] = v
    return band, W, H


def main():
    to_px, res = fit()
    print(f'control points: {len(CONTROL)}; fit error median {sorted(res)[len(res) // 2]:.1f} px, max {max(res):.1f} px')
    for (ll, px), e in zip(CONTROL, res):
        print(f'  {ll} -> {px}: off by {e:.1f} px')
    band, W, H = classify(load_image())
    g = GRID
    nlat = round((g['lat1'] - g['lat0']) / g['step'])
    nlon = round((g['lon1'] - g['lon0']) / g['step'])
    rows = []
    for i in range(nlat):
        lat = g['lat0'] + (i + 0.5) * g['step']
        row = []
        for j in range(nlon):
            lon = g['lon0'] + (j + 0.5) * g['step']
            x, y = to_px(lon, lat)
            xi, yi = int(round(x)), int(round(y))
            row.append(band[yi][xi] if 0 <= xi < W and 0 <= yi < H and band[yi][xi] else '0')
        rows.append(''.join(row))
    km_per_px = 1112 / math.dist(to_px(-100, 35), to_px(-100, 45))   # 10 degrees of latitude is about 1,112 km
    doc = dict(
        about='US subterranean termite hazard bands, traced from USDA Forest Service Home and Garden Bulletin 64 (2006), Figure 1. '
              'Our own grid; the figure image is not included. Credit: "Termite zones adapted from USDA Forest Service, Subterranean '
              'Termites: Their Prevention and Control in Buildings, Home and Garden Bulletin 64 (2006), Figure 1."',
        source=dict(publisher='USDA Forest Service', title='Subterranean Termites: Their Prevention and Control in Buildings',
                    series='Home and Garden Bulletin 64, revised October 2006', figure='Figure 1',
                    url='https://research.fs.usda.gov/treesearch/26674', retrieved='2026-12-01', pdf_sha256=PDF_SHA256),
        bands={'0': 'outside the drawn outline (sea, Great Lakes, Canada, Mexico)', '1': 'Region I Very Heavy', '2': 'Region II Moderate to Heavy', '3': 'Region III Slight to Moderate', '4': 'Region IV None to Slight'},
        grid=dict(g, rows='south to north', cols='west to east', cell='band at the cell centre'),
        fit=dict(projection='Albers equal-area 29.5/45.5 N, origin 23 N 96 W, affine to figure pixels',
                 control_points=len(CONTROL), median_px=round(sorted(res)[len(res) // 2], 1), max_px=round(max(res), 1),
                 km_per_px=round(km_per_px, 1)),
        insets='Hawaii Region I and Alaska Region IV are given by state (insets on the figure).',
        rows=rows)
    OUT.write_text(json.dumps(doc, indent=0))
    print(f'wrote {OUT.relative_to(REPO)} ({OUT.stat().st_size / 1e3:.0f} kB); about {km_per_px:.1f} km per figure pixel')
    print('cells by band:', dict(Counter(''.join(rows))))


if __name__ == '__main__':
    main()
