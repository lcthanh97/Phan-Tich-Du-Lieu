"""Offline OSM index. Usage: python scripts/build_places.py Saigon.osm.gz 2026-12-13"""
from pathlib import Path
import gzip, json, sys, unicodedata, re
from collections import Counter
from xml.etree import ElementTree as ET

def norm(s):
    return ' '.join(''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('đ','d')) if not unicodedata.combining(c)).split())

def classify(t):
    if t.get('disused')=='yes' or t.get('construction'):return
    named=landmark(t)
    if named:return named
    no=t.get('addr:housenumber','').strip()
    street=t.get('addr:street','').strip()
    if street and re.fullmatch(r'\d[\d\w./ -]{0,18}',no):
        return 'a',no+' '+re.sub(r'^Đường\s+','',street,flags=re.I)

def landmark(t):
    name=t.get('name:vi') or t.get('name','')
    a=t.get('amenity')
    if not name: return
    n=norm(name)
    if re.search(r'\b(ubnd|uy ban nhan dan|people.s committee)\b',n) and not t.get('highway') and not t.get('public_transport') and not n.startswith(('tram ','cong an ','duong ','cong vien ','truong ','cho ','bai xe ')): return 'c',name
    if a in ('school','kindergarten') or (t.get('building') in ('school','kindergarten') and 'truong' in n): return 's',name
    if a=='marketplace' or (n.startswith('cho ') and t.get('building') and not a): return 'm',name
    if a in ('clinic','hospital') or t.get('healthcare') in ('clinic','hospital'): return 'h',name
    if t.get('highway') in ('trunk','primary','secondary','tertiary','residential','unclassified','living_street','pedestrian') and not n.startswith(('hem ','ngo ','duong so ')): return 'r',name
    if t.get('building') in ('apartments','residential','dormitory','commercial') or t.get('place') in ('town','village','suburb','neighbourhood','quarter','city','hamlet') or t.get('landuse')=='residential' or t.get('leisure')=='park' or t.get('shop')=='mall': return 'p',name

points=[]
cells=set()
def save(kindname,lat,lon,osm):
    k,name=kindname
    if not (bounds[0]<=lat<=bounds[2] and bounds[1]<=lon<=bounds[3]): return
    if k=='r':
        key=(name,round(lat*225),round(lon*225))
        if key in cells:return
        cells.add(key)
    points.append([k,name,round(lat,6),round(lon,6),osm])

def xml(path):
    global bounds
    coords={}
    with gzip.open(path,'rb') as src:
        it=ET.iterparse(src,events=('start','end'))
        root=next(it)[1]
        for event,x in it:
            if event!='end' or x.tag not in ('node','way','relation','bounds'):continue
            if x.tag=='bounds':
                bounds=[float(x.get(k)) for k in ('minlat','minlon','maxlat','maxlon')]
            elif x.tag in ('node','way'):
                if x.tag=='node':
                    pos=(float(x.get('lat')),float(x.get('lon')))
                    coords[x.get('id')]=pos
                typ=classify({t.get('k'):t.get('v') for t in x.iterfind('tag')})
                if typ:
                    if x.tag=='way':
                        nodes=[coords[b.get('ref')] for b in x.iterfind('nd') if b.get('ref') in coords]
                        if not nodes:continue
                        pos=location(nodes,typ[0])
                    save(typ,*pos,x.tag[0]+x.get('id'))
            root.clear()

def location(nodes,k):
    if k=='r':return nodes[len(nodes)//2]
    return tuple((min(a)+max(a))/2 for a in zip(*nodes))

if __name__=='__main__':
    path=Path(sys.argv[1])
    if path.suffix=='.pbf':
        from osm_blocks import extract
        bounds=[8.55,106.15,11.55,107.68]
        extract(path,bounds,classify,save,location)
    else:
        xml(path)
    data={'date':sys.argv[2],'bounds':bounds,'points':points}
    out=Path(__file__).resolve().parents[1]/'assets'/'places-data.js'
    tmp=out.with_suffix('.tmp')
    tmp.write_text('// © OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright\nconst PLACES = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
    tmp.replace(out)
    print(bounds,Counter(x[0] for x in points),out.stat().st_size)
