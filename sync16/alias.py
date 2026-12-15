import json,re
D=json.load(open('/home/claude/site/data.json'))
TOWNS={t['t']:t for t in D['towns']}
# alias -> town name (town must exist in TOWNS)
A={}
for t in TOWNS: A[t.lower()]=t
X={'vizag':'Vizag','visakhapatnam':'Vizag','vishakapatnam':'Vizag','visakapatnam':'Vizag','vishakhapatnam':'Vizag','vsp':'Vizag','vzg':'Vizag','vlazg':'Vizag','gajuwaka':'Gajuwaka','విశాఖ':'Vizag','వైజాగ్':'Vizag','విశాఖపట్నం':'Vizag',
'vijayawada':'Vijayawada','bezawada':'Vijayawada','vja':'Vijayawada','bza':'Vijayawada','ntr':'Vijayawada','విజయవాడ':'Vijayawada','benz circle':'Vijayawada',
'nellore':'Nellore','nlr':'Nellore','నెల్లూరు':'Nellore','tirupati':'Tirupati','tirupathi':'Tirupati','tpt':'Tirupati','తిరుపతి':'Tirupati','tirumala':'Tirupati','chandragiri':'Tirupati','rangampet':'Tirupati',
'guntur':'Guntur','gnt':'Guntur','గుంటూరు':'Guntur','kadapa':'Kadapa','cuddapah':'Kadapa','kdp':'Kadapa','కడప':'Kadapa','ysr':'Kadapa',
'rajahmundry':'Rajahmundry','rajamahendravaram':'Rajahmundry','rjy':'Rajahmundry','rajamundry':'Rajahmundry','rajahmahendravaram':'Rajahmundry','రాజమండ్రి':'Rajahmundry','east godavari':'Rajahmundry','eg':'Rajahmundry',
'kakinada':'Kakinada','kkd':'Kakinada','కాకినాడ':'Kakinada','anantapur':'Anantapur','anantapuram':'Anantapur','ananthapur':'Anantapur','ananthapuram':'Anantapur','atp':'Anantapur','అనంతపురం':'Anantapur',
'ongole':'Ongole','prakasam':'Ongole','ఒంగోలు':'Ongole','bhimavaram':'Bhimavaram','west godavari':'Bhimavaram','srikakulam':'Srikakulam','sklm':'Srikakulam','eluru':'Eluru','ఏలూరు':'Eluru','dwarakatirumala':'Eluru',
'kurnool':'Kurnool','krunool':'Kurnool','కర్నూలు':'Kurnool','nandyal':'Nandyal','nandyala':'Nandyal','narasaraopet':'Narasaraopet','narasaraopeta':'Narasaraopet','palnadu':'Narasaraopet',
'vizianagaram':'Vizianagaram','vizianagram':'Vizianagaram','vzm':'Vizianagaram','machilipatnam':'Machilipatnam','bandar':'Machilipatnam','krishna':'Machilipatnam','amalapuram':'Amalapuram','konaseema':'Amalapuram',
'chittoor':'Chittoor','rayachoti':'Rayachoti','annamayya':'Rayachoti','bapatla':'Bapatla','chirala':'Chirala','madanapalle':'Madanapalle','madanapalli':'Madanapalle','mangalagiri':'Mangalagiri','proddatur':'Proddatur','proddutur':'Proddatur','tenali':'Tenali',
'puttaparthi':'Puttaparthi','sri sathya sai':'Puttaparthi','dharmavaram':'Dharmavaram','anakapalli':'Anakapalli','anakapalle':'Anakapalli','tadepalligudem':'Tadepalligudem','markapur':'Markapur','markapuram':'Markapur','gudivada':'Gudivada','gudur':'Gudur','renigunta':'Renigunta',
'chilakaluripet':'Chilakalurupet','chilakalurupet':'Chilakalurupet','tanuku':'Tanuku','hindupur':'Hindupur','hindupuram':'Hindupur','palakollu':'Palakollu','pulivendula':'Pulivendla','pulivendla':'Pulivendla','parvathipuram':'Parvatipuram','parvatipuram':'Parvatipuram','manyam':'Parvatipuram',
'kavali':'Kavali','srikalahasti':'Srikalahasti','kalahasti':'Srikalahasti','rajampet':'Razampeta','razampeta':'Razampeta','araku':'Araku','paderu':'Araku','alluri':'Araku','ichchapuram':'Palasa','icchapuram':'Palasa','rapur':'Nellore',
'amaravati':'Mangalagiri','amaravathi':'Mangalagiri','tadepalli':'Mangalagiri','jaggayyapeta':'Jaggayyapeta','nuzvid':'Vijayawada','nuzividu':'Vijayawada','kanigiri':'Kanigiri','giddalur':'Giddalur','addanki':'Ongole','chimakurthi':'Ongole','kandukur':'Kandukur','kandukuru':'Kandukur',
'guntakal':'Guntakal','tadipatri':'Tadpatri','tadpatri':'Tadpatri','kadiri':'Kadiri','penukonda':'Hindupur','adoni':'Kurnool','yemmiganur':'Kurnool','atmakur':'Atmakur','sullurpeta':'Suluru','naidupeta':'Naidupeta','venkatagiri':'Venkatagiri','puttur':'Tirupati','nagari':'Nagari','palamaner':'Chittoor','kuppam':'Kuppam','punganur':'Punganuru',
'narsipatnam':'Narsipatnam','tuni':'Tuni','pithapuram':'Pithapuram','peddapuram':'Kakinada','samalkot':'Kakinada','samarlakota':'Kakinada','mandapeta':'Mandapeta','ramachandrapuram':'Ramachandrapuram','razole':'Amalapuram','narasapuram':'Narasapur','narsapur':'Narasapur','jangareddygudem':'Jangareddygudem','kovvur':'Kovvur','nidadavole':'Rajahmundry',
'bobbili':'Bobbili','palasa':'Palasa','tekkali':'Tekkali','amadalavalasa':'Srikakulam','rajam':'Razam','macherla':'Macherla','vinukonda':'Vinukonda','sattenapalli':'Sattenapalle','sattenapalle':'Sattenapalle','piduguralla':'Piduguralla','ponnur':'Ponnur','repalle':'Repalle','badvel':'Badvel','mydukur':'Mydukur','jammalamadugu':'Proddatur','rayachoty':'Rayachoti',
'dhone':'Nandyal','banaganapalle':'Nandyal','allagadda':'Allagadda','srisailam':'Srisailam','yanam':'Yanam','polavaram':'Polavaram','kaikaluru':'Kaikaluru','vuyyuru':'Vuyyuru','nandigama':'Nandigama','gollapudi':'Gollapudi','bhimili':'Bhimunipatnam','bheemili':'Bhimunipatnam','anaparthi':'Anaparthi','darsi':'Darsi','podili':'Podili','buchireddypalem':'Buchireddypalem','kovur':'Nellore','udayagiri':'Nellore','vinjamur':'Vinjamur','gannavaram':'Vijayawada','vijaywada':'Vijayawada','vijayanagaram':'Vizianagaram','sullurupeta':'Suluru','sullurpet':'Suluru','nandalur':'Razampeta','ibrahimpatnam':'Vijayawada','ealamanchili':'Anakapalli','yelamanchili':'Anakapalli','vinukodo':'Vinukonda','asr':'Araku','martur':'Chirala','patibandla':'Sattenapalle','vommangi':'Annavaram','pendurthi':'Vizag'}
A.update({k:v for k,v in X.items() if v in TOWNS})
bad=[v for v in X.values() if v not in TOWNS]
KEYS=sorted(A,key=len,reverse=True)
def norm(s): return re.sub(r'[^a-zఀ-౿]+',' ',s.lower())
SHORT={'eg','vsp','vzg','vja','bza','nlr','tpt','gnt','kdp','rjy','kkd','atp','ntr','sklm','vzm','ysr','asr'}
def find(s):
    n=' '+norm(s)+' '
    for k in KEYS:
        if (' '+k+' ') in n: return A[k]
        if len(k)>=6 and k not in SHORT and re.search(r'[ఀ-౿]',k)==None and k.replace(' ','') in n.replace(' ',''): return A[k]
        if re.search(r'[ఀ-౿]',k) and k in n: return A[k]
    return None
if __name__=='__main__': print('missing',set(bad)); print(find('Naadi Nellore bro'),find('vizag lo'),find('maadhi bhimavaram 🔥'),find('ongole'))
