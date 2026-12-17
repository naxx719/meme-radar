#!/bin/bash
# usage: sheet.sh times outdir sheetprefix
D=/tmp/claude-0/s/129730652041/scratchpad
rm -rf "${2:?}"; /tmp/claude-0/s/129730652041/scratchpad/studio/ep6/shots.sh "$1" "$2" | grep -i err
cd "$2" && n=$(ls *.jpg | wc -l)
ffmpeg -loglevel error -y -pattern_type glob -i '*.jpg' -vf "scale=270:480,tile=8x2" -frames:v 1 $D/${3}a.jpg
[ $n -gt 16 ] && ffmpeg -loglevel error -y -pattern_type glob -i '*.jpg' -vf "select='gte(n,16)',scale=270:480,tile=8x2" -frames:v 1 $D/${3}b.jpg
echo done $n
