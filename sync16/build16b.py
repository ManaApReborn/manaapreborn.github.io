import json,random,collections
random.seed(16)
D=json.load(open('data_stage1.json')); S=json.load(open('apr_d16_spots.json')); L=json.load(open('build16_log.json'))
T2D={'Nellore':'Nellore','Vizag':'Visakhapatnam','Vijayawada':'NTR','Tirupati':'Tirupati','Ongole':'Prakasam','Kakinada':'Kakinada','Kurnool':'Kurnool','Kadapa':'Kadapa','Eluru':'Eluru','Bapatla':'Bapatla','Rajahmundry':'East Godavari','Nandyal':'Nandyal'}
pool={k:list(v) for k,v in S['d'].items()}; vpool={k:list(v) for k,v in S['v'].items()}
added=[]
for u,t,d in L['pending']:
    sp=pool[T2D[t]].pop(0) if t in T2D else vpool[t].pop(0)
    h={'id':u,'d':d,'t':t,'lat':sp[0],'lng':sp[1],'c':random.randint(1,5),'r':random.randint(0,359),'y':sp[2]}
    D['houses'].append(h); added.append(h)
cnt=collections.Counter(h['t'] for h in D['houses'])
for t in D['towns']: t['n']=cnt.get(t['t'],0)
D['updated']='2026-12-15'
json.dump(D,open('data_new.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(added,open('added16.json','w'))
ids=[h['id'].lower() for h in D['houses']]; assert len(ids)==len(set(ids))
print(len(D['houses']),len(added),{k:len(v) for k,v in pool.items() if v},{k:len(v) for k,v in vpool.items() if v})
