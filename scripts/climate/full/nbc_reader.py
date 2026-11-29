"""NBC 2020 Table C-2 rows, from the extract made by scripts/climate/nbc.py (run once with pypdf)."""
import json
from stream import ROOT


def load():
    p = ROOT / 'nbc2020_table_c2_v2.json'
    return json.loads(p.read_text()) if p.exists() else {}
