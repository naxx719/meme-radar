#!/bin/bash
# usage: shots.sh "t1,t2,..." outdir
cd /tmp/claude-0/s/129730652041/scratchpad/studio
FR=$(python3 -c "import sys;print(','.join(str(int(float(x)*30)) for x in sys.argv[1].split(',')))" "$1")
PAGE="http://localhost:8765/web/ep6.html?tl=../ep6/timeline.json" node render.js frames "$FR" "$2"
