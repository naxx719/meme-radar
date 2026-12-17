S='/tmp/claude-0/s/129730652041/scratchpad/studio/'
s=open(S+'web/ep6.html').read()
s=s.replace("./lib6.js","./lib7.js").replace("'../ep6/timeline.json'","'../ep7/timeline.json'").replace("'../ep6/phrases.json'","'../ep7/phrases.json'")
w=open(S+'ep7/world7.js').read();k=s.index("// ---------- characters");s=s[:k]+w+"\n"+s[k:]
a=s.index("const orb=");b=s.index("window.ready=true;")+len("window.ready=true;")
s=s[:a]+open(S+'ep7/scenes7.js').read().replace('// @@FRAME',open(S+'ep7/frame7.js').read())+s[b:]
open(S+'web/ep7.html','w').write(s)
