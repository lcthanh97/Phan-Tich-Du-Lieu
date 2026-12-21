"""Rebuild the opportunity inputs with the same cohort as build_xh_growth."""
import argparse
import collections
import hashlib
import json
import re
import unicodedata
from pathlib import Path

import duckdb
from pyproj import Transformer
from shapely import Point, STRtree, make_valid, union_all
from shapely.geometry import shape
from shapely import transform
from build_hcm import source
from build_budget_data import REGIONS, ROOT

ASSETS = ROOT / "assets"
BOUNDARY_SHA = "17db305257c1794fb5f3f4ff3c4f747a07cc5525774b8edb395d53f65219fc33"
DISTRICTS = [d for _, _, districts in REGIONS.values() for d in districts]
PROJECT = Transformer.from_crs(4326, 32648, always_xy=True).transform


def norm(text):
    base = unicodedata.normalize("NFD", text.lower().replace("đ", "d"))
    return " ".join("".join(c for c in base if not unicodedata.combining(c)).split())


def road(text):
    key = re.sub(r"^duong ", "", norm(text))
    key = re.sub(r"^(quoc lo|ql)\s*", "ql", key)
    return re.sub("[^a-z0-9]", "", key)


def geometry(path):
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != BOUNDARY_SHA:
        raise ValueError("Cần xác nhận lại ánh xạ nếu đổi bản ranh giới ADM2.")
    shapes = {}
    for feature in json.loads(raw)["features"]:
        geom = shape(feature["geometry"])
        center = geom.centroid
        if not (106.1 < center.x < 107.75 and 8.5 < center.y < 11.6):
            continue
        prop = feature["properties"]
        # Disambiguate Tân Phú in Hồ Chí Minh from the district in Đồng Nai.
        if prop["shapeName"] == "Tan Phu" and prop["shapeID"] != "81297802B97138813252769":
            continue
        shapes[prop["shapeName"]] = make_valid(transform(geom, PROJECT, interleaved=False))
    aliases = {"Thủ Đức": ["Quan 2", "Quan 9", "Thu Duc"],
               "Long Đất": ["Long Dien", "Dat Do"], "Phú Mỹ": ["Tan Thanh"]}
    result = {}
    for d in DISTRICTS:
        keys = aliases.get(d, ["Quan " + d if d.isdigit() else norm(d).title()])
        result[d] = union_all([shapes[key] for key in keys])
    return result


def places(shapes):
    raw = (ASSETS / "places-data.js").read_text(encoding="utf8")
    data = json.loads(raw.split("const PLACES = ", 1)[1].strip().rstrip(";"))
    bounds = list(shapes.values())
    tree = STRtree(bounds)
    counts = collections.defaultdict(collections.Counter)
    kept = collections.defaultdict(list)
    for kind, name, lat, lon, _ in data["points"]:
        if kind not in ("s", "m", "c", "h"):
            continue
        point = Point(*PROJECT(lon, lat))
        hits = tree.query(point, predicate="within")
        if len(hits) != 1:
            continue
        key = (kind, re.sub("[^a-z0-9]", "", norm(name)))
        if any(point.distance(p) < 120 for p in kept[key]):
            continue
        kept[key].append(point)
        counts[DISTRICTS[hits[0]]][kind] += 1
    result = {}
    for d, polygon in shapes.items():
        edges = [other for other, geom in shapes.items()
                 if other != d and polygon.boundary.intersection(geom.boundary).length > 0]
        result[d] = dict(area=round(polygon.area / 1e6, 5), neighbors=edges,
                         counts={k: counts[d][k] for k in "smch"})
    return data["date"], result


def flood_roads():
    raw = (ASSETS / "flood.js").read_text(encoding="utf8")
    entries = raw.split("entries:[", 1)[1].split("\n  ]", 1)[0]
    streets = collections.defaultdict(set)
    for line in entries.splitlines():
        if not line.strip() or line.strip().startswith("//"):
            continue
        match = re.match(r"\s*\['([^']+)','[^']+','([^']+)'", line)
        if not match or match[1] not in DISTRICTS:
            raise ValueError("Kiểm tra định dạng flood.js")
        streets[match[1]].update(road(s) for s in match[2].split("|"))
    return re.search(r"checked:'([^']+)'", raw)[1], streets


def overlap(path, growth):
    checked, alerts = flood_roads()
    results = {}
    with duckdb.connect(config={"threads": 4}) as db:
        source(db, path)
        # Tied first dates carrying conflicting street labels are not geocoded.
        db.execute("""
            CREATE TEMP TABLE sample AS
            WITH ranked AS (
                SELECT district, kind, dt, adkey, price, area, street
                FROM market WHERE kind IN ('land','house','villa','apartment')
                QUALIFY dense_rank() OVER (
                  PARTITION BY adkey, district, kind, area, price ORDER BY dt
                ) = 1
            )
            SELECT district, kind, dt,
                   CASE WHEN count(DISTINCT street)=1 THEN min(street) END AS street
            FROM ranked GROUP BY adkey, district, kind, dt, price, area
        """)
        if db.execute("SELECT count(*) FROM sample").fetchone()[0] != growth["total"]:
            raise ValueError("Cần tạo lại chuỗi xh-growth với cùng tệp đầu vào.")
        for unit in ("month", "week"):
            a, b = growth[unit]["periods"][0][0], growth[unit]["periods"][-1][1]
            rows = db.execute("""
                SELECT district, kind, street, count(*) FROM sample
                WHERE dt BETWEEN ? AND ? GROUP BY ALL
            """, [a, b]).fetchall()
            stats = collections.defaultdict(lambda: [0, 0, 0])
            for d, kind, street, n in rows:
                key = road(street or "")
                for k in (kind, "all"):
                    cell = stats[k, d]
                    cell[0] += n
                    if key:
                        cell[1] += n
                        if key in alerts[d]:
                            cell[2] += n
            results[unit] = {}
            for k, group in growth[unit]["series"].items():
                results[unit][k] = {}
                for item in group:
                    d = item["district"]
                    total, named, matches = stats[k, d]
                    if total != sum(p[0] for p in item["points"]):
                        raise ValueError(f"Cỡ mẫu không khớp tại {d}, {k}, {unit}")
                    if alerts[d]:
                        results[unit][k][d] = [named, matches]
    return checked, results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("parquet", type=Path)
    parser.add_argument("geojson", type=Path)
    args = parser.parse_args()
    raw = (ASSETS / "xh-growth-data.js").read_text(encoding="utf8")
    growth = json.loads(raw.split("detail:", 1)[1].rsplit("}));", 1)[0])
    date, geo = places(geometry(args.geojson))
    checked, flood = overlap(args.parquet, growth)
    payload = dict(osm=date, checked=checked, geo=geo, flood=flood,
                   first=growth["first"], last=growth["last"], total=growth["total"])
    text = json.dumps(payload, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    target = ASSETS / "xh-opportunity-data.js"
    tmp = target.with_suffix(".tmp")
    tmp.write_text("// geoBoundaries VNM-ADM2-81297802 (OCHA ROAP, Government of Viet Nam). "
                   "© OpenStreetMap contributors, ODbL. See README.md.\n"
                   "document.getElementById('xh-trends').dispatchEvent(new CustomEvent("
                   "'xh-opportunity-data', {detail:" + text + "}));\n", encoding="utf8")
    tmp.replace(target)
    print(len(geo), "districts,", sum(len(i["neighbors"]) for i in geo.values()) // 2, "borders")
