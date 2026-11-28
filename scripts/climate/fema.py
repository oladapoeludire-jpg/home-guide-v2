"""FEMA National Risk Index, census tract layer on FEMA's ArcGIS Online organisation (RAPT team).

hazards.fema.gov resets connections from this computer, so the build reads the same index from
FEMA's ArcGIS feature service (the organisation behind fema.maps.arcgis.com, linked from FEMA's
Geospatial Resource Center page https://gis-fema.hub.arcgis.com/pages/indices-and-tools).
"""
import json
from common import fetch

LAYER = 'https://services.arcgis.com/XG15cJAlne2vxtgt/ArcGIS/rest/services/National_Risk_Index_Census_Tracts/FeatureServer/0/query'
FIELDS = 'TRACTFIPS,COUNTY,STATEABBRV,NRI_VER,SWND_RISKR,HRCN_RISKR,TRND_RISKR,HAIL_RISKR,WFIR_RISKR,DRGT_RISKR'


def tract_at(lat, lon):
    txt = fetch(LAYER, dict(geometry=f'{lon},{lat}', geometryType='esriGeometryPoint', inSR=4326, spatialRel='esriSpatialRelIntersects',
                            outFields=FIELDS, returnGeometry='false', f='json'), f'fema_nri_{lat:.5f}_{lon:.5f}.json')
    d = json.loads(txt)
    if d.get('error') or not d.get('features'):
        return None
    return d['features'][0]['attributes']
