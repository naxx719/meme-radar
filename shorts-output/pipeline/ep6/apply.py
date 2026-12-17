p='/tmp/claude-0/s/129730652041/scratchpad/studio/web/ep6.html';s=open(p).read()
a=s.index("const orb=") if "const orb=" in s else s.index("const DOGPORCH");b=s.index("// transitions")
s=s[:a]+open('/tmp/claude-0/s/129730652041/scratchpad/studio/ep6/scenes.js').read()+s[b:]
open(p,'w').write(s)
