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
# chunks: <=3 words, <=18 chars, break at punctuation
chunks=[];cur=[]
for w in words:
    cur.append(w);L=sum(len(x['w'])+1 for x in cur)
    if w['brk'] or len(cur)>=3 or L>15:chunks.append(cur);cur=[]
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
Style: Cap,CapBlack,84,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,1,0,1,7,4,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
out=[]
for ci,c in enumerate(chunks):
    end=c[-1]['e']+(.25 if ci+1>=len(chunks) else min(.25,max(0,chunks[ci+1][0]['s']-c[-1]['e'])))
    for k,w in enumerate(c):
        s=w['s'];e=c[k+1]['s'] if k+1<len(c) else end
        parts=[]
        for j,x in enumerate(c):
            t=x['w'].upper().replace('...','…')
            parts.append(("{\\c&H3CD2FF&\\fscx108\\fscy108}"+t+"{\\c&HFFFFFF&\\fscx100\\fscy100}") if j==k else t)
        pop="{\\t(0,80,\\fscx104\\fscy104)\\t(80,160,\\fscx100\\fscy100)}" if k==0 else ""
        out.append(f"Dialogue: 0,{ts(s)},{ts(e)},Cap,,0,0,0,,{{\\pos(540,1225)}}{pop}"+" ".join(parts))
open(f"{W}/subs.ass","w").write(hdr+"\n".join(out)+"\n")
print(len(words),"words",len(chunks),"chunks")
