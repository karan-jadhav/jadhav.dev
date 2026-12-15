# /// script
# dependencies = ["shapely==2.2.0"]
# ///
"""Offline build tool. Run uv run scripts/extract-vashi.py district.osm.

Input from https://api.openstreetmap.org/api/0.6/map?bbox=72.992,19.059,73.006,19.071
Coordinates are local metres east and north. Retain geometry and a minimal
set of tags only. This file isn't needed to run or build the site.
"""
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

from shapely import LineString, Polygon, box, constrained_delaunay_triangles
from shapely.geometry.polygon import orient

bounds = box(-680, -605, 690, 630)
root = ET.parse(sys.argv[1]).getroot()
nodes = {n.get("id"): ((float(n.get("lon")) - 72.999) * 105237,
                       (float(n.get("lat")) - 19.065) * 110697)
         for n in root.findall("node")}
places = {"Vashi", "Vishwaroop IT Park", "Raghuleela Mall", "Inorbit Mall",
          "Four Points by Sheraton Navi Mumbai", "NMMC Office", "Vashi Plaza",
          "Rajasthan Bhavan", "Assam Bhavan", "Vashi Central", "The Regenza by Tunga"}
polygons, paths = [], []
def points(line):
    return [[round(x, 1), round(y, 1)] for x, y in line.coords]

for way in root.findall("way"):
    tags = {t.get("k"): t.get("v") for t in way.findall("tag")}
    line = [nodes[n.get("ref")] for n in way.findall("nd")]
    name = tags.get("name", "")
    road = tags.get("highway")
    if tags.get("railway") == "rail":
        road = "rail"
    if road:
        pieces = LineString(line).intersection(bounds).simplify(.48)
        for part in getattr(pieces, "geoms", [pieces]):
            if part.length > 2:
                paths.append([road, int(way.get("id")), points(part)])
        continue
    if len(line) < 4 or line[0] != line[-1]:
        continue
    if tags.get("building", "no") != "no":
        kind = "building"
    elif tags.get("natural") == "wetland":
        kind = "wetland"
    elif tags.get("natural") == "water":
        kind = "water"
    elif tags.get("amenity") == "parking":
        kind = "parking"
    elif tags.get("leisure") in ("park", "garden", "playground", "pitch") or tags.get("landuse") == "grass" or tags.get("natural") in ("heath", "shrub"):
        kind = "green"
    else:
        continue
    poly = Polygon(line).buffer(0).intersection(bounds).simplify(.55)
    for part in getattr(poly, "geoms", [poly]):
        if part.area < 15:
            continue
        part = orient(part)
        ring = points(part.exterior)[:-1]
        tris = [ring.index(v) for tri in constrained_delaunay_triangles(part).geoms for v in points(tri.exterior)[:3]]
        polygons.append([kind, int(way.get("id")), name if name in places else "",
                         int(tags.get("building:levels", 0)), ring, tris])

data = {"credit": "Adapted from © OpenStreetMap contributors, https://www.openstreetmap.org/copyright",
        "license": "Open Database License 1.0 https://opendatacommons.org/licenses/odbl/1-0/",
        "origin": [19.065,72.999], "axes": "metres east, north",
        "polygons": polygons, "paths": paths}
output = Path(__file__).resolve().parents[1] / "public" / "vashi-map.json"
output.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
print(len(polygons), "polygons,", len(paths), "paths")
