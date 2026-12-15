import json,collections,sys
sys.path.insert(0,'.')
from alias import find,TOWNS
G=json.load(open('apr_d16_ig.json')); D=json.load(open('/home/claude/site/data.json'))
F={f['u'].lower() for f in G['followers']}
H={h['id'].lower():h for h in D['houses']}
KEEP={'abhiroyals_offical'}
unf=[i for i in H if i not in F and i not in KEEP]
print('followers',len(F),'houses',len(H),'unfollower houses',len(unf))
# floors
unf_fl={k:[x for x in v if x.lower() not in F and x.lower() not in KEEP] for k,v in D['towers'].items()}
print('unfollower floors',sum(map(len,unf_fl.values())))
# candidates
byu=collections.defaultdict(list)
for c in G['comments']:
    if c.get('u'): byu[c['u'].lower()].append(c)
new={};nomatch={}
for u,cs in byu.items():
    if u in H or u not in F or u=='mana_ap_reborn': continue
    town=None
    for c in sorted(cs,key=lambda c:-c['t']):
        town=find(c['text'] or '')
        if town: break
    if town: new[u]={'t':town,'d':TOWNS[town]['d'],'txt':[c['text'] for c in cs][:3]}
    else: nomatch[u]=[c['text'] for c in cs][:3]
print('new with place',len(new),'followers commented no place',len(nomatch))
print(collections.Counter(v['t'] for v in new.values()).most_common())
json.dump({'unf':unf,'unf_fl':unf_fl,'new':new,'nomatch':nomatch},open('an16.json','w'),ensure_ascii=False,indent=0)
