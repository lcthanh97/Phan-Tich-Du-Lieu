"""Build the anonymous growth series. Run from the dashboard with DuckDB."""
import argparse
import json
from datetime import timedelta
from pathlib import Path

import duckdb
from build_budget_data import ROOT, REGIONS
from build_hcm import source

MIN_N = 30
KINDS = ("all", "land", "house", "apartment", "villa")


def month_start(day, offset):
    year, month = divmod(day.year * 12 + day.month - 1 + offset, 12)
    return day.replace(year=year, month=month + 1, day=1)


def aggregate(db, unit, first, last, recent, previous):
    if unit == "week":
        start = first + timedelta(days=(-first.weekday()) % 7)
        periods = [(start + timedelta(weeks=i), start + timedelta(weeks=i, days=6))
                   for i in range(((last - start).days + 1) // 7)]
    else:
        periods = []
        start = first.replace(day=1)
        while start <= last:
            following = month_start(start, 1)
            periods.append((start, min(last, following - timedelta(days=1))))
            start = following

    def window(begin, end):
        indices = [i for i, (a, b) in enumerate(periods) if a >= begin and b < end]
        if len(indices) < 2:
            raise ValueError("Mỗi giai đoạn so sánh cần tối thiểu hai kỳ.")
        return [indices[0], indices[-1]]

    # Compute the pooled median directly from listings, including for 'all'.
    rows = db.execute(f"""
        SELECT district, coalesce(kind,'all'), date_trunc('{unit}',dt)::date AS period,
               count(*), median(u)
        FROM ads
        GROUP BY GROUPING SETS ((district,kind,period),(district,period))
        HAVING count(*) >= ?
    """, [MIN_N]).fetchall()
    lookup = {(d, k, date): [n, price] for d, k, date, n, price in rows}
    series = {}
    for k in KINDS:
        items = []
        for _, province, districts in REGIONS.values():
            for d in districts:
                points = [lookup.get((d, k, a)) for a, _ in periods]
                if all(points):
                    items.append(dict(district=d, province=province, points=points))
        series[k] = items
    return dict(periods=periods, recent=window(recent, last + timedelta(days=1)),
                previous=window(previous, recent), series=series)


def build(db, path):
    source(db, path)
    if db.execute("SELECT count(*) FROM market WHERE kind!='shop' AND adkey IS NULL").fetchone()[0]:
        raise ValueError("Thiếu adkey, không thể gộp tin đáng tin cậy.")
    db.execute("""
        CREATE TEMP TABLE ads AS
        SELECT district, kind, dt, u FROM market
        WHERE kind IN ('land','apartment','house','villa')
        QUALIFY row_number() OVER (
            PARTITION BY adkey, district, kind, area, price ORDER BY dt
        ) = 1
    """)
    first, last, total = db.execute("SELECT min(dt), max(dt), count(*) FROM ads").fetchone()
    if not total or first > month_start(last, -5):
        raise ValueError("Cần dữ liệu của ít nhất sáu tháng.")
    recent, previous = month_start(last, -2), month_start(last, -5)
    return dict(first=first, last=last, total=total, minN=MIN_N,
                districts=sum(len(v[2]) for v in REGIONS.values()),
                **{unit: aggregate(db, unit, first, last, recent, previous)
                   for unit in ("month", "week")})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", nargs="?", type=Path, default=ROOT / "data/listings_clean.parquet")
    args = parser.parse_args()
    with duckdb.connect(config={"threads": 4}) as db:
        data = build(db, args.input)
    # A local script also works when opening index.html directly without a server.
    payload = json.dumps(data, ensure_ascii=False, allow_nan=False, default=str, separators=(",", ":"))
    output = ROOT / "assets/xh-growth-data.js"
    temp = output.with_suffix(".tmp")
    temp.write_text("document.getElementById('xh-trends').dispatchEvent(new CustomEvent("
                    "'xh-growth-data', {detail:" + payload + "}));\n", encoding="utf-8")
    temp.replace(output)
    print(data["first"], data["last"], data["total"])
    for unit in ("month", "week"):
        print(unit, len(data[unit]["periods"]), {k: len(v) for k, v in data[unit]["series"].items()})
