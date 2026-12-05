# trim clips, cap internal pauses, concat with gaps -> voice.wav + lines.json (phrase segments)
import subprocess,glob,numpy as np,json
SR=44100
keys=['e8ff','fd7c','825a','95ef','42f2','c917','9b7e']
GAP=[0,.25,.25,.3,.3,.35,1.2]   # gap before each line; 1.2 = silent search beat before CTA
TEMPO=1.06; CAP=.28
SKIP={'825a':[0],'c917':[0]}
def load(k):
    f=glob.glob(f'/mnt/user-data/uploads/{k}*ElevenLabs*.mp3')[0]
    raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-af',f'atempo={TEMPO}','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw,np.float32).copy()
out=[];t=0;lines=[]
for k,g in zip(keys,GAP):
    a=load(k); win=int(.02*SR); n=len(a)//win
    e=np.array([np.sqrt(np.mean(a[i*win:(i+1)*win]**2)) for i in range(n)])
    on=e>10**(-38/20)
    idx=np.where(on)[0]; s,eid=idx[0],idx[-1]+1
    segs=[];cur=None;gap=0
    for i in range(s,eid):
        if on[i]:
            if cur is None: cur=[i,i+1]
            elif gap>0 and gap*0.02>=.25: segs.append(cur); cur=[i,i+1]
            else: cur[1]=i+1
            gap=0
        else: gap+=1
    segs.append(cur)
    t+=g; out.append(np.zeros(int(g*SR),np.float32))
    ls=[]
    segs=[sg for q,sg in enumerate(segs) if q not in SKIP.get(k,[])]
    for j,(x0,x1) in enumerate(segs):
        if j: pz=min(CAP,(x0-segs[j-1][1])*.02); out.append(np.zeros(int(pz*SR),np.float32)); t+=pz
        seg=a[x0*win:x1*win]; out.append(seg); ls.append([round(t,3),round(t+len(seg)/SR,3)]); t+=len(seg)/SR
    lines.append({'k':k,'segs':ls})
out.append(np.zeros(int(1.6*SR),np.float32)); t+=1.6
y=np.concatenate(out)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','audio/voice.wav'],input=y.tobytes())
json.dump({'lines':lines,'end':round(t,2)},open('lines.json','w'))
for i,l in enumerate(lines,1): print(i,l['segs'])
print('END',round(t,2))
