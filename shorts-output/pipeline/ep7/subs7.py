import json,textwrap
W='/tmp/claude-0/s/129730652041/scratchpad/studio/ep7';T=json.load(open(f"{W}/timeline.json"))
def ts(x):h=int(x//3600);m=int(x%3600//60);s=x%60;return f"{h}:{m:02d}:{s:05.2f}"
hdr="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Montserrat Thin,58,&H00FFFFFF,&H00FFFFFF,&H70000000,&H70000000,1,0,0,0,100,100,0,0,3,16,0,2,70,70,330,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
VC={'n':'&HFFFFFF&','b':'&H8CF5A0&','d':'&H6FE0FF&'}
P=T['phrases'];out=[]
import itertools,math
def bal(t,mx=27):
    w=t.split();n=math.ceil(len(t)/mx)
    if n<=1:return [t]
    best=None
    for cuts in itertools.combinations(range(1,len(w)),n-1):
        ls=[' '.join(w[a:b]) for a,b in zip((0,)+cuts,cuts+(len(w),))]
        sc=max(len(l) for l in ls)-4*sum(l.endswith(',') for l in ls[:-1])
        if best is None or sc<best[0]:best=(sc,ls)
    return best[1]
for i,p in enumerate(P):
    s=p['start']-.06;e=p['end']+.45
    if i+1<len(P):e=min(e,P[i+1]['start']-.08)
    e=min(e,T['total']-.05)
    txt=p['text'];lines=bal(txt)
    out.append(f"Dialogue: 0,{ts(s)},{ts(e)},Cap,,0,0,0,,{{\\1c{VC[p['voice']]}\\fad(120,120)}}"+"\\N".join(lines))
    print(f"{s:6.2f}-{e:6.2f} {p['voice']} {' / '.join(lines)}")
open(f"{W}/subs.ass","w").write(hdr+"\n".join(out)+"\n")
