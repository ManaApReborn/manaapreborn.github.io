import json,math
from shapely.geometry import Polygon
from shapely import affinity
D=json.load(open('data_new.json')); A={h['id'] for h in json.load(open('added16.json'))}
R=[x for x in json.load(open('build16_log.json'))['reuse']]
chk=A|{r[0] for r in R}
def poly(h,lat0,lng0):
    kx=111320*math.cos(math.radians(lat0)); x=(h['lng']-lng0)*kx; z=(lat0-h['lat'])*110574
    s=30 if h.get('dx') else 12.5; t=24 if h.get('dx') else 12.5
    y=h['y'] if 'y' in h else (h.get('r',0)%4)*math.pi/2
    p=Polygon([(-s/2,-t/2),(s/2,-t/2),(s/2,t/2),(-s/2,t/2)]); p=affinity.rotate(p,-y,use_radians=True); return affinity.translate(p,x,z)
bad=[]
H=D['houses']
for h in H:
    if h['id'] not in A: continue
    P=poly(h,h['lat'],h['lng'])
    for o in H:
        if o is h or abs(o['lat']-h['lat'])>.0006 or abs(o['lng']-h['lng'])>.0006: continue
        Q=poly(o,h['lat'],h['lng']); d=P.distance(Q); need=15 if o.get('z') else 3
        if d<need: bad.append((h['id'],h['t'],o['id'],round(d,1),bool(o.get('z'))))
print(len(bad)); print(bad[:30])
