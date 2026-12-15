import json,math,collections
D=json.load(open('data_before_d16.json')); a=json.load(open('an16.json')); fl=json.load(open('fl16.json'))
TOWN={t['t']:t for t in D['towns']}
unf=set(a['unf'])
freed=collections.defaultdict(list); keep=[]
for h in D['houses']:
    if h['id'].lower() in unf: freed[h['t']].append(h)
    else: keep.append(h)
log={'removed':sorted(unf),'reuse':[],'pending':[]}
def dist(h):
    t=TOWN[h['t']]; return math.hypot((h['lat']-t['lat'])*110574,(h['lng']-t['lng'])*111320*math.cos(math.radians(t['lat'])))
for t in freed: freed[t].sort(key=dist)
new=a['new']
# give freed spots: innermost spot first, people in comment order
for u,v in new.items():
    t=v['t']
    if freed.get(t):
        s=freed[t].pop(0); h={'id':u,'d':s['d'],'t':t,'lat':s['lat'],'lng':s['lng']}
        for k in ('z','c','r','y','pk'):
            if k in s: h[k]=s[k]
        keep.append(h); log['reuse'].append([u,t,s['id']])
    else: log['pending'].append([u,t,v['d']])
D['houses']=keep
# floors
F_un=set(x.lower() for v in a['unf_fl'].values() for x in v)
for d,v in D['towers'].items():
    D['towers'][d]=[x for x in v if x.lower() not in F_un]+fl.get(d,[])
# town counts
cnt=collections.Counter(h['t'] for h in keep)
for t in D['towns']: t['n']=cnt.get(t['t'],0)
json.dump(D,open('data_stage1.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(log,open('build16_log.json','w'),indent=0)
print('houses',len(keep),'reused',len(log['reuse']),'pending',len(log['pending']),'empty freed',sum(map(len,freed.values())))
print('floors',sum(map(len,D['towers'].values())))
print(collections.Counter(p[1] for p in log['pending']).most_common())
print({t:len(v) for t,v in freed.items() if v})
