"""Rebuild anonymous TP.HCM search data from notebook 01. Requires DuckDB."""
import argparse
import base64
import gzip
import json
from pathlib import Path
import duckdb
from build_hcm import ROOT, source

def build(db, path):
    source(db, path)
    # Keep at most one identical ad per month, location, asking price and area.
    # Do not send ad titles, text, IDs or contact data to the browser.
    db.execute("""
        create temp table offers as
        select * from market where kind in ('land','apartment','house','villa')
        qualify row_number() over (
            partition by adkey, district, kind, area, price, date_trunc('month',dt)
            order by dt desc, ward, street, project, beds
        )=1
    """)
    words = ['']
    ids = {'': 0}
    def code(word):
        if not word:
            return 0
        if word not in ids:
            ids[word] = len(words)
            words.append(word)
        return ids[word]
    result = {}
    for kind in ('land','apartment','house','villa'):
        rows = db.execute("""
          select district, ward, street, project, coalesce(beds,0), area, round(price),
                 strftime(dt,'%Y-%m') as period, count(*)
          from offers where kind=? group by all order by 1,2,3,4,5,6,7,8
        """,[kind]).fetchall()
        result[kind] = [[code(d),code(w),code(s),code(j),int(b),float(m),int(p),t,n]
                        for d,w,s,j,b,m,p,t,n in rows]
    periods = [r[0] for r in db.execute("select distinct strftime(dt,'%Y-%m') from offers order by 1").fetchall()]
    assert len(periods)>=4
    return dict(names=words, groups=result, months=periods)

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',nargs='?',type=Path,default=ROOT/'data/listings_clean.parquet')
    args=parser.parse_args()
    with duckdb.connect(config={'threads':4}) as db:
        data=build(db,args.input)
    out=ROOT/'assets/buyer-data.js'
    raw=json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
    packed=base64.b64encode(gzip.compress(raw,compresslevel=6,mtime=0)).decode()
    temp=out.with_suffix('.tmp')
    temp.write_text("const BUYER_GZIP = '"+packed+"';\n",encoding='utf-8')
    temp.replace(out)
    print({k:sum(x[-1] for x in rows) for k,rows in data['groups'].items()},len(packed))
