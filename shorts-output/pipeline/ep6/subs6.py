import json,sys,re,numpy as np,soundfile as sf
W=sys.argv[1];T=json.load(open(f"{W}/timeline.json"))
def syl(w):
    w=re.sub(r'[^a-z]','',w.lower());
    if not w:return 1
    n=len(re.findall(r'[aeiouy]+',w));
    if w.endswith('e') and n>1 and not w.endswith('le'):n-=1
    return max(1,n)
words=[]
for p in T['phrases']:
    a,sr=sf.read(p['file']);fr=int(.01*sr);rms=np.array([np.sqrt(np.mean(a[i:i+fr]**2)) for i in range(0,len(a)-fr,fr)])
    th=max(rms)*.06;sil=rms<th
    # internal silences >= 110ms
    gaps=[];i=0
    while i<len(sil):
        if sil[i]:
            j=i
            while j<len(sil) and sil[j]:j+=1
            if (j-i)>=11 and i>3 and j<len(sil)-3:gaps.append((i/100,j/100))
            i=j
        else:i+=1
    ws=p['text'].split()
    brk=[k for k,w in enumerate(ws[:-1]) if re.search(r'[,.?!]|\.\.\.$',w)]
    dur=p['dur']
    # segments
    if len(gaps)==len(brk):segs_t=[0]+[x for g in gaps for x in g]+[dur]
    else:
        # fall back: largest gaps matched to breaks
        gs=sorted(sorted(gaps,key=lambda g:g[0]-g[1])[:len(brk)]) if len(gaps)>=len(brk) else gaps
        if len(gs)==len(brk):segs_t=[0]+[x for g in gs for x in g]+[dur]
        else:segs_t=None;print("FALLBACK",p['text'],len(gaps),len(brk))
    groups=[];cur=[]
    for k,w in enumerate(ws):
        cur.append(w)
        if k in brk or k==len(ws)-1:groups.append(cur);cur=[]
    if segs_t is None:groups=[ws];segs_t=[0,dur]
    for gi,g in enumerate(groups):
        s0,s1=segs_t[2*gi],segs_t[2*gi+1];wt=[syl(w)+.5 for w in g];tot=sum(wt);acc=s0
        for w,x in zip(g,wt):
            d=(s1-s0)*x/tot;words.append({"w":w,"s":p['start']+acc,"e":p['start']+acc+d,"brk":w==g[-1]});acc+=d
json.dump(words,open(f"{W}/words.json","w"),indent=0)

chunks=[];cur=[]
for w in words:
    cur.append(w);L=sum(len(x['w'])+1 for x in cur)
    if w['brk'] or len(cur)>=3 or L>14:chunks.append(cur);cur=[]
if cur:chunks.append(cur)
def ts(x):h=int(x//3600);m=int(x%3600//60);s=x%60;return f"{h}:{m:02d}:{s:05.2f}"
hdr="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Courier Prime,70,&H00FFFFFF,&H00FFFFFF,&H10000000,&H10000000,1,0,0,0,100,100,0,0,3,14,0,5,40,40,0,1
Style: End,Courier Prime,74,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,3,18,0,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
VC={'n':'&HFFFFFF&','b':'&H7CF0A6&','d':'&H7FDCFF&'}
vo=[]
for p in T['phrases']:
    for _ in p['text'].split():vo.append(p['voice'])
out=[];wi=0
def typed(txt,s,e,style,pos,col):
    ev=[];n=len(txt);dur=min(.32,max(.12,(e-s)*.4));step=dur/max(n,1)
    for k in range(1,n+1):
        a=s+(k-1)*step;b=s+k*step if k<n else e
        if b-a<.005:continue
        vis=txt[:k];hid=txt[k:]
        ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},{style},,0,0,0,,{{\\pos({pos})\\1c{col}}}{vis}"+(f"{{\\alpha&HFF&}}{hid}" if hid else ""))
    return ev
for ci,c in enumerate(chunks):
    end=c[-1]['e']+(.3 if ci+1>=len(chunks) else min(.3,max(0,chunks[ci+1][0]['s']-c[-1]['e'])))
    if ci+1<len(chunks):end=min(end,chunks[ci+1][0]['s']-.05)
    txt=" ".join(x['w'] for x in c).replace('...','…')
    v=vo[wi];wi+=len(c)
    out+=typed(txt,c[0]['s']-.04,end,'Cap','540,1300',VC[v])
D=T['total'];out+=typed("Look at his ears.",D-3.6,D-.35,'End','540,820','&HFFFFFF&')
open(f"{W}/subs.ass","w").write(hdr+"\n".join(out)+"\n")
print(len(words),"words",len(chunks),"chunks")
