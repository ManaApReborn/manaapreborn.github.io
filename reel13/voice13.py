# trim clips, cap internal pauses, concat with gaps; a meme gap (original clip length) after line 2
import subprocess,glob,numpy as np,json
SR=44100
keys=['26ebf4f0','059e9653','5b4fe0d2','0712d9ad','dee8cd11','a5f774f6','9bd33be8','baca4a1a']
MEME=2.43
GAP=[0.15,.2,.25,.25,.3,.3,.35,.3]
TEMPO=1.06; CAP=.28
def load(k):
    f=glob.glob(f'/mnt/user-data/uploads/{k}*ElevenLabs*.mp3')[0]
    raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-af',f'atempo={TEMPO}','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw,np.float32).copy()
out=[];t=0;lines=[];meme=None
for li,(k,g) in enumerate(zip(keys,GAP)):
    if li==2:   # meme slot (voice silent)
        meme=[round(t+.12,3),round(t+.12+MEME,3)]; out.append(np.zeros(int((MEME+.24)*SR),np.float32)); t+=MEME+.24
    a=load(k); win=int(.02*SR); n=len(a)//win
    e=np.array([np.sqrt(np.mean(a[i*win:(i+1)*win]**2)) for i in range(n)])
    on=e>10**(-38/20); idx=np.where(on)[0]; s,eid=idx[0],idx[-1]+1
    segs=[];cur=None;gap=0
    for i in range(s,eid):
        if on[i]:
            if cur is None: cur=[i,i+1]
            elif gap>0 and gap*0.02>=.25: segs.append(cur); cur=[i,i+1]
            else: cur[1]=i+1
            gap=0
        else: gap+=1
    segs.append(cur)
    t+=g; out.append(np.zeros(int(g*SR),np.float32)); ls=[]
    for j,(x0,x1) in enumerate(segs):
        if j: pz=min(CAP,(x0-segs[j-1][1])*.02); out.append(np.zeros(int(pz*SR),np.float32)); t+=pz
        seg=a[x0*win:x1*win]; out.append(seg); ls.append([round(t,3),round(t+len(seg)/SR,3)]); t+=len(seg)/SR
    lines.append({'k':k,'segs':ls})
out.append(np.zeros(int(1.2*SR),np.float32)); t+=1.2
y=np.concatenate(out)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','audio/voice.wav'],input=y.tobytes())
json.dump({'lines':lines,'meme':meme,'end':round(t,2)},open('lines.json','w'))
for i,l in enumerate(lines,1): print(i,l['segs'])
print('MEME',meme,'END',round(t,2))
