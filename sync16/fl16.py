import json,collections,sys
sys.path.insert(0,'.')
from alias import find,TOWNS
G=json.load(open('apr_d16_ig.json')); D=json.load(open('/home/claude/site/data.json'))
F={f['u'].lower() for f in G['followers']}
TW=D['towers']; have={x.lower() for v in TW.values() for x in v}
H={h['id'].lower():h for h in D['houses']}
REELS=['DgSRw4QNpq1','DgaAt8CtLpc','DgfJUAht_k1','DgxQO3ktnX8']
# district names in comments directly
DN={d.lower():d for d in TW}
DN.update({'ntr':'NTR','vijayawada':'NTR','vizag':'Visakhapatnam','visakhapatnam':'Visakhapatnam','manyam':'Parvathipuram Manyam','alluri':'Alluri Sitharama Raju','sri sathya sai':'Sri Sathya Sai','east godavari':'East Godavari','west godavari':'West Godavari'})
tdist={'Alluri Sitharama Raju':'Alluri Sitharama Raju'}
add=collections.defaultdict(list); seen=set()
for c in sorted(G['comments'],key=lambda c:c['t']):
    u=(c.get('u') or '').lower()
    if c['post'] not in REELS or not u or u in have or u in seen or u not in F or u=='mana_ap_reborn': continue
    t=find(c.get('text') or '')
    if not t: continue
    d=TOWNS[t]['d']
    if d not in TW: print('nodist',t,d); continue
    add[d].append(c['u']); seen.add(u)
print('new floors',sum(map(len,add.values())),{k:len(v) for k,v in sorted(add.items(),key=lambda x:-len(x[1]))})
json.dump(add,open('fl16.json','w'))
