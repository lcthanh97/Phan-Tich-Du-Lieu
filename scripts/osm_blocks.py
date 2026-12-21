"""Read dense nodes and named ways from Geofabrik's zlib-compressed OSM PBF.
Field numbers per https://wiki.openstreetmap.org/wiki/PBF_Format .
"""
from itertools import accumulate
import zlib

def one(buf,i):
    v=buf[i]; i+=1
    if v<128:return v,i
    x=v&127; shift=7
    while v>=128:
        v=buf[i]; i+=1
        x|=(v&127)<<shift
        shift+=7
    return x,i

def fields(buf):
    i=0
    while i<len(buf):
        key,i=one(buf,i)
        val,i=one(buf,i)
        if key&7==2:
            i+=val
            yield key>>3,buf[i-val:i]
        elif key&7==0:yield key>>3,val
        else:raise ValueError("Unsupported protobuf wire type")

def ints(buf):
    x=shift=0
    for v in buf:
        if v<128:
            yield x|(v<<shift)
            x=shift=0
        else:
            x|=(v&127)<<shift
            shift+=7

def deltas(buf):
    return accumulate((x>>1)^-(x&1) for x in ints(buf))

def blocks(src):
    while size:=src.read(4):
        h=dict(fields(src.read(int.from_bytes(size,'big'))))
        blob=dict(fields(src.read(h[3])))
        if h[1]!=b'OSMData':continue
        b=zlib.decompress(blob[3]) if 3 in blob else blob[1]
        group=[]
        for i,v in fields(b):
            if i==1:strings=[s.decode('utf8') for k,s in fields(v)]
            if i==2:group.append(v)
            if i in (17,19,20) and v!=(100 if i==17 else 0):
                raise ValueError("Nonstandard PBF grid")
        for g in group:yield strings,g

def extract(path,bounds,classify,save,location):
    coords={}
    bottom,left,top,right=[round(v*10**7) for v in bounds]
    with path.open('rb') as src:
        for strings,g in blocks(src):
            for kind,buf in fields(g):
                if kind==2:
                    f=dict(fields(buf))
                    tags=iter(ints(f.get(10,b'')))
                    for i,y,x in zip(deltas(f[1]),deltas(f[8]),deltas(f[9])):
                        inside=bottom<=y<=top and left<=x<=right
                        if inside:coords[i]=(y/10**7,x/10**7)
                        key=next(tags,0)
                        if not key:continue
                        t={}
                        while key:
                            val=next(tags)
                            if inside:t[strings[key]]=strings[val]
                            key=next(tags)
                        if inside:
                            category=classify(t)
                            if category:save(category,*coords[i],'n'+str(i))
                elif kind==3:
                    f=dict(fields(buf))
                    if 2 not in f:continue
                    tagkeys=[strings[k] for k in ints(f[2])]
                    if not any(k in tagkeys for k in ('name','name:vi','addr:housenumber')):continue
                    category=classify(dict(zip(tagkeys,(strings[k] for k in ints(f[3])))))
                    if not category:continue
                    pts=[coords[r] for r in deltas(f[8]) if r in coords]
                    if pts:save(category,*location(pts,category[0]),'w'+str(f[1]))
                elif kind==1:raise ValueError('Expected dense nodes')
