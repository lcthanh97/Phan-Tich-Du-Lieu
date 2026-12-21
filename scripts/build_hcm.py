"""Build the HCMC dashboard and time-split model audit using DuckDB only."""
import argparse
import json
from pathlib import Path
import duckdb
from build_budget_data import ROOT, REGIONS, MIN_LISTINGS, build_data

MIN_TEST = 30
MIN_COVERAGE = 90
MAX_ERROR = 20
MAX_GROUP_ERROR = 25

LEVELS = ['region,district,project,band','region,district,project','region,district,street,band,floors',
            'region,district,street,band','region,district,ward,band,beds,floors',
            'region,district,ward,band,beds','region,district,ward,band',
            'region,district,band,beds,floors','region,district,band,beds','region,district,band',
            'region,band,beds','region,band']

def records(con, sql):
    cur = con.execute(sql)
    names = [col[0] for col in cur.description]
    return [dict(zip(names, row)) for row in cur.fetchall()]

def source(con, path):
    budget = build_data(con, path)
    extra = 'description' in con.table('listings').columns
    flags = """regexp_matches(lower(description), 'metro|tàu điện') as metro,
        regexp_matches(lower(description), 'sổ hồng|sổ đỏ|sổ riêng') as docs,
        regexp_matches(lower(description), 'trường học|bệnh viện|siêu thị') as amenity,
        hash(name,description) as adkey""" if extra else "metro, docs, amenity, adkey"
    # Preserve the original three residential classes in the budget tool.
    con.execute("insert into kinds values ('Đất','land'), ('Shophouse','shop')")
    con.execute(fr"""
        CREATE TEMP TABLE hcm AS
        SELECT region, district, kind, band, published_date as dt, price, area, price/area/1e6 AS u,
        nullif(trim(ward_name),'') as ward, nullif(trim(street_name),'') AS street,
        nullif(trim(project_name),'') as project, needs_price_review as review,
        case when bedroom_count>=1 then least(bedroom_count,5) end as beds,
        case when kind<>'apartment' and floor_count>=1 then least(floor_count,5) end as floors,
        case when road_width between 0.5 and 100 then
          case when road_width<4 then '< 4 m' when road_width<8 then '4 đến dưới 8 m' else 'Từ 8 m' end end as road,
        {flags}
        FROM listings
        JOIN localities ON trim(province_name)=province AND trim(district_name)=district
        JOIN kinds ON trim(property_type_name)=source
        JOIN area_bands ON area>=low AND (area<high OR (high=2000 AND area=high))
        WHERE published_date IS NOT NULL AND price>=100000000
        AND regexp_matches(lower(name), '(^|[^\p{{L}}])(bán|sang nhượng|chuyển nhượng)([^\p{{L}}]|$)')
        AND NOT regexp_matches(lower(name), '(cho thuê|cần thuê|giá thuê|/\s*(tháng|đêm))')
    """)
    con.execute("create temp view market as select * from hcm where not review")
    assert con.execute("select count(*) from market where kind not in ('land','shop')").fetchone()[0] == budget['count']
    return budget

def audit(con, month):
    # Ignore full-sample percentile flags in both evaluation splits.
    con.execute(f"""create or replace temp view train as select * from hcm where dt < date '{month}-01'""")
    con.execute(f"""create or replace temp table holdout as
      select row_number() over () as id,* from hcm where strftime(dt,'%Y-%m')='{month}'
      and adkey not in (select adkey from train)""")
    counts=con.execute(f"""select (select count(*) from train),(select count(*) from holdout),
      (select count(*) from hcm where strftime(dt,'%Y-%m')='{month}')""").fetchone()
    # Most specific supported group first. Never mix the islands with the mainland.
    con.execute("create or replace temp table pred as select id,null::double as estimate from holdout")
    for cols in LEVELS:
        if cols.startswith('region,band'):
            restriction="and district <> 'Cần Giờ'"
        else:
            restriction=''
        con.execute(f"""update pred set estimate=m.u50 from
         (select id,u50 from holdout join (
           select kind,{cols},median(u) u50 from train group by all having count(*)>={MIN_LISTINGS}
         ) g using(kind,{cols}) where true {restriction}) m
         where pred.id=m.id and pred.estimate is null""")
    con.execute("""create or replace temp table error_rows as
         select region,kind,case when price<=3e9 then '≤ 3 tỷ' when price<=6e9 then 'Trên 3–6 tỷ'
          when price<=10e9 then 'Trên 6–10 tỷ' else 'Trên 10 tỷ' end as segment,
          abs(estimate/u-1)*100 as err,abs(estimate-u)*area/1000 as delta,
          case when estimate is not null then abs(base/u-1)*100 end as base_err
         from holdout join pred using(id)
         left join (select kind,band,median(u) base from train group by all) using(kind,band)""")
    results=records(con,"""select region,kind,segment,count(*) as total,count(err) as n,
      round(median(err),2) as md,round(median(base_err),2) as base,
      round(avg(delta),3) as mae,round(100*avg((err<=30)::int),2) as within30
      from error_rows group by grouping sets ((),(region),(kind),(segment),(region,kind))
      order by region nulls first,kind nulls first,segment nulls first""")
    def ok(x,limit):
        return x['n']>=MIN_TEST and 100*x['n']>=MIN_COVERAGE*x['total'] and x['md']<=limit and x['md']<=x['base']
    total=results[0]
    passing=[r['region'] for r in results if r['region'] and not r['kind'] and ok(r,MAX_GROUP_ERROR)]
    return dict(month=month,train=counts[0],tested=counts[1],overlap=counts[2]-counts[1],
                rows=results,passing=passing,passed=ok(total,MAX_ERROR) and set(passing)==set(REGIONS))

def model_tables(con):
    # The predictor uses the same universe and priority order as audit().
    levels = []
    for cols in LEVELS:
        keys = ['kind'] + cols.split(',')
        valid = ' AND '.join(k+' IS NOT NULL' for k in keys)
        rows = con.execute(f"""select kind,{cols},count(*),round(quantile_cont(u,0.25),4),
                round(median(u),4),round(quantile_cont(u,0.75),4)
                from hcm where {valid} group by all having count(*)>={MIN_LISTINGS}
                order by kind,{cols}""").fetchall()
        levels.append(dict(keys=keys,rows=rows))
    return levels

def build(con,path):
    budget=source(con,path)
    stats=records(con,"""select count(*) as clean,count(*) filter(where region is null) as missing,
        (select count(*) from market) as kept from listings
        left join localities on trim(province_name)=province and trim(district_name)=district
        where trim(province_name) in ('Hồ Chí Minh','Bình Dương','Bà Rịa - Vũng Tàu')""")[0]
    metric="""count(*) as n,round(median(u),2) as unit,round(median(price)/1e9,3) as price,
        round(100*avg((price<=3e9)::int),1) as cheap,
        round(quantile_cont(u,0.25),2) as lo,round(quantile_cont(u,0.75),2) as hi"""
    trends=records(con,f"""select region,district,kind,strftime(dt,'%Y-%m') as month,{metric}
      from market group by grouping sets ((region,district),(region),()),cube(kind,month)
      having count(*)>={MIN_LISTINGS} order by region,district,kind,month""")
    details=[]
    for dim,expr in [('ward','ward'),('project','project'),('street','street'),('road','road'),
                     ('metro',"if(metro,'Có nhắc','Không nhắc')"),
                     ('docs',"if(docs,'Có nhắc','Không nhắc')"),
                     ('amenity',"if(amenity,'Có nhắc','Không nhắc')")]:
        local=dim in ['ward','project','street']
        grouping='(region,district)' if local else 'grouping sets ((region,district),(region),())'
        details.extend(records(con,f"""select '{dim}' as dim,region,district,kind,{expr} as item,{metric}
          from market where ({expr}) is not null group by {grouping},cube(kind),item
          having count(*)>={MIN_LISTINGS} order by n desc,item"""))
    months=sorted({x['month'] for x in trends if x['month']})
    if len(months)<3: raise ValueError('Cần ít nhất 3 tháng dữ liệu.')
    checks=[audit(con,m) for m in months[-2:]]
    return dict(stats=stats,months=months,details=details,trends=trends,checks=checks,
                minTest=MIN_TEST,minN=MIN_LISTINGS,coverage=MIN_COVERAGE,
                maxError=MAX_ERROR,maxGroup=MAX_GROUP_ERROR,ready=all(c['passed'] for c in checks),
                levels=model_tables(con),budgetCount=budget['count'])

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',nargs='?',type=Path,default=ROOT/'data/listings_clean.parquet')
    args=parser.parse_args()
    with duckdb.connect(config={'threads':4}) as con:
        payload=build(con,args.input)
    out=ROOT/'assets/hcm-data.js'
    tmp=out.with_suffix('.tmp')
    tmp.write_text('const HCM_DATA = '+json.dumps(payload,ensure_ascii=False,separators=(',',':'),allow_nan=False)+';\n',encoding='utf8')
    tmp.replace(out)
    print(payload['stats'])
    for check in payload['checks']:
        print(check['month'],check['rows'][0],check['passing'])
