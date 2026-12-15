cd /tmp/claude-0/s/129730652041/scratchpad/studio
node render.js video 0 800 parts/p0.mp4 > parts/l0.txt 2>&1 &
node render.js video 800 1600 parts/p1.mp4 > parts/l1.txt 2>&1 &
node render.js video 1600 2387 parts/p2.mp4 > parts/l2.txt 2>&1 &
wait; echo done
