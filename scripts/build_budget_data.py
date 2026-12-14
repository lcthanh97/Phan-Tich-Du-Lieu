"""Export anonymous comparable-listing statistics from notebook 01's clean Parquet."""

import argparse
import json
from pathlib import Path

import duckdb


ROOT = Path(__file__).resolve().parents[1]
AREA_EDGES = [10, 30, 45, 60, 80, 100, 125, 150, 200, 275, 400, 600, 1000, 2000]
MIN_LISTINGS = 20
TYPES = {
    "Căn hộ chung cư": "apartment",
    "Nhà": "house",
    "Biệt thự/Nhà liền kề": "villa",
}

# The locality keys are the former districts stored in the dataset.
REGIONS = {
    "central": ("Trung tâm · phường Sài Gòn và lân cận", "Hồ Chí Minh", [
        "1", "3", "4", "5", "10", "11", "Bình Thạnh", "Phú Nhuận",
    ]),
    "east": ("Khu Đông · Thủ Đức cũ", "Hồ Chí Minh", ["Thủ Đức"]),
    "west": ("Khu Tây · TP.HCM cũ", "Hồ Chí Minh", ["6", "Bình Tân", "Tân Phú", "Bình Chánh"]),
    "north": ("Khu Bắc · TP.HCM cũ", "Hồ Chí Minh", ["12", "Gò Vấp", "Tân Bình", "Hóc Môn", "Củ Chi"]),
    "south": ("Khu Nam · TP.HCM cũ", "Hồ Chí Minh", ["7", "8", "Nhà Bè", "Cần Giờ"]),
    "binh-duong": ("Bình Dương cũ", "Bình Dương", [
        "Dĩ An", "Thuận An", "Thủ Dầu Một", "Tân Uyên", "Bến Cát", "Bàu Bàng", "Bắc Tân Uyên", "Dầu Tiếng", "Phú Giáo",
    ]),
    "ba-ria-vung-tau": ("Bà Rịa – Vũng Tàu cũ · đất liền", "Bà Rịa - Vũng Tàu", [
        "Vũng Tàu", "Bà Rịa", "Phú Mỹ", "Long Đất", "Châu Đức", "Xuyên Mộc",
    ]),
    "con-dao": ("Đặc khu Côn Đảo", "Bà Rịa - Vũng Tàu", ["Côn Đảo"]),
}


def build_data(connection, input_path):
    connection.read_parquet(str(input_path)).create_view("listings")
    connection.execute("CREATE TEMP TABLE localities (province VARCHAR, district VARCHAR, region VARCHAR)")
    connection.executemany("INSERT INTO localities VALUES (?, ?, ?)", [
        (province, district, region)
        for region, (_, province, districts) in REGIONS.items()
        for district in districts
    ])
    connection.execute("CREATE TEMP TABLE kinds (source VARCHAR, kind VARCHAR)")
    connection.executemany("INSERT INTO kinds VALUES (?, ?)", list(TYPES.items()))
    connection.execute("CREATE TEMP TABLE area_bands (band INTEGER, low INTEGER, high INTEGER)")
    connection.executemany("INSERT INTO area_bands VALUES (?, ?, ?)", [
        (index, low, high)
        for index, (low, high) in enumerate(zip(AREA_EDGES, AREA_EDGES[1:]))
    ])
    connection.execute(r"""
        CREATE TEMP TABLE comparables AS
        SELECT region, district, trim(ward_name) AS ward, kind, band, published_date,
               CASE WHEN bedroom_count >= 1 THEN least(bedroom_count, 5) END AS bedrooms,
               CASE WHEN kind <> 'apartment' AND floor_count >= 1 THEN least(floor_count, 5) END AS floors,
               price / area / 1000000 AS unit_price
        FROM listings
        JOIN localities ON trim(province_name) = province AND trim(district_name) = district
        JOIN kinds ON trim(property_type_name) = source
        JOIN area_bands ON area >= low AND (area < high OR (high = ? AND area = high))
        WHERE NOT needs_price_review AND published_date IS NOT NULL
          AND price >= 100000000
          AND regexp_matches(lower(name), '(^|[^\p{L}])(bán|sang nhượng|chuyển nhượng)([^\p{L}]|$)')
          AND NOT regexp_matches(lower(name), '(cho thuê|cần thuê|giá thuê|/\s*(tháng|đêm))')
    """, [AREA_EDGES[-1]])

    count, first, last = connection.execute("""
        SELECT count(*), min(published_date), max(published_date) FROM comparables
    """).fetchone()
    if not count:
        raise ValueError("Không có tin phù hợp trong Parquet sạch.")

    cells = connection.execute("""
        WITH groups AS (
            SELECT region, scope, kind, band, bedrooms, floors, unit_price
            FROM comparables
            CROSS JOIN LATERAL (
                SELECT '*' AS scope
                UNION ALL SELECT district
                UNION ALL SELECT 'sai-gon' WHERE region = 'central' AND district = '1' AND ward IN ('Bến Nghé', 'Sài Gòn')
            )
        )
        SELECT region, scope, kind, band, coalesce(bedrooms, 0), coalesce(floors, 0),
               count(*), quantile_cont(unit_price, [0.25, 0.5, 0.75])
        FROM groups
        GROUP BY region, scope, kind, band, GROUPING SETS ((), (bedrooms), (floors), (bedrooms, floors))
        HAVING count(*) >= ?
           AND (grouping(bedrooms) = 1 OR bedrooms IS NOT NULL)
           AND (grouping(floors) = 1 OR floors IS NOT NULL)
        ORDER BY 1, 2, 3, 4, 5, 6
    """, [MIN_LISTINGS]).fetchall()

    by_region = {region: {} for region in REGIONS}
    for region, scope, kind, band, bedrooms, floors, n, quartiles in cells:
        key = f"{scope}|{kind}|{band}|{bedrooms}|{floors}"
        by_region[region][key] = [n, *[round(price, 2) for price in quartiles]]

    regions = {}
    for region, (label, _, districts) in REGIONS.items():
        localities = {name: f"Quận {name}" if name.isdecimal() else name for name in districts}
        if region == "central":
            localities = {"sai-gon": "Phường Sài Gòn (tham chiếu Bến Nghé)", **localities}
        regions[region] = {"label": label, "localities": localities, "cells": by_region[region]}

    return {
        "areaEdges": AREA_EDGES,
        "minListings": MIN_LISTINGS,
        "count": count,
        "startDate": first.isoformat(),
        "endDate": last.isoformat(),
        "regions": regions,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", nargs="?", type=Path, default=ROOT / "data" / "listings_clean.parquet")
    args = parser.parse_args()

    with duckdb.connect() as connection:
        payload = build_data(connection, args.input)

    output = ROOT / "assets" / "budget-data.js"
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_suffix(".js.tmp")
    lines = ["// Generated by scripts/build_budget_data.py. Contains aggregate statistics only.", "const BUDGET_DATA = {"]
    for key, value in payload.items():
        if key != "regions":
            lines.append(f"  {key}: {json.dumps(value)},")
    lines.append("  regions: {")
    for key, value in payload["regions"].items():
        lines.append(f"    {json.dumps(key)}: {json.dumps(value, ensure_ascii=False, separators=(',', ':'))},")
    lines.extend(["  },", "};"])
    temporary.write_text("\n".join(lines) + "\n", encoding="utf-8")
    temporary.replace(output)
    print(f"{payload['count']:,} comparable listings → {output.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
