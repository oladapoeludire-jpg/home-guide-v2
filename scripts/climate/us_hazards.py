"""US fallbacks where FEMA's National Risk Index gives "No Rating" (Step 7e).

- Wildfire: USDA Forest Service Wildfire Risk to Communities, Risk to Potential Structures ("Risk to Homes")
  image service on the federal GeoPlatform, listed on the data.gov record for the dataset. The service holds
  reclassed class values (its metadata says pixel values were altered for web use); the service publishes no
  class table, so class 0 is treated as unknown by the build.
- Drought: U.S. Drought Monitor county statistics web service (documented on the USDM "Web Service
  Information" page). Column D1 is the percent of the county in D1 or worse (cumulative).
"""
import csv, io, json
from common import fetch

WRC_RPS = 'https://imagery.geoplatform.gov/iipp/rest/services/Fire_Aviation/USFS_EDW_RMRS_WRC_RiskToPotentialStructures/ImageServer/identify'
USDM = 'https://usdmdataservices.unl.edu/api/CountyStatistics/GetDroughtSeverityStatisticsByAreaPercent'


def wrc_rps_class(lat, lon):
    d = json.loads(fetch(WRC_RPS, dict(geometry=json.dumps(dict(x=lon, y=lat, spatialReference=dict(wkid=4326))), geometryType='esriGeometryPoint',
                                       returnGeometry='false', returnCatalogItems='false', f='json'), f'wrc_rps_{lat:.5f}_{lon:.5f}.json'))
    v = d.get('value')
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return None


def usdm_county_share(fips, start='1/1/2000', end='12/31/2025', majority=50.0):
    """Percent of weeks with D1 or worse over at least `majority` percent of the county."""
    txt = fetch(USDM, dict(aoi=fips, startdate=start, enddate=end, statisticsType=1), f'usdm_{fips}.json')
    rows = list(csv.DictReader(io.StringIO(txt)))  # the service returns CSV unless asked for JSON
    if not rows or 'D1' not in rows[0]:
        return None
    weeks = len(rows)
    hit = sum(1 for r in rows if float(r.get('D1') or 0) >= majority)
    return dict(share=round(100 * hit / weeks, 1), weeks=weeks)
