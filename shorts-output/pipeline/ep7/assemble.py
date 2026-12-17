import json,subprocess
E='/tmp/claude-0/s/129730652041/scratchpad/studio/ep7'
T=json.load(open(E+'/timeline.json'))
# segment boundaries (must match scenes7 SEGS)
S=[0,6.257,11.626,15.426,18.926,22.626,26.808,36.919,65.754,70.354,74.054,77.794]
inp=[];fc=[];prev='[0:v]'
for k in range(12):inp+=['-i',f'{E}/render/s{k}.mp4']
for k in range(1,12):
    b=round(S[k]*30);off=(b-9)/30;out=f'[v{k}]'
    fc.append(f'{prev}[{k}:v]xfade=transition=fade:duration=0.6:offset={off:.4f}{out}');prev=out
fc.append(f'{prev}trim=end={T["total"]:.3f},setpts=PTS-STARTPTS[vo]')
subprocess.run(['ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',';'.join(fc),'-map','[vo]','-c:v','libx264','-preset','medium','-crf','14','-pix_fmt','yuv420p',E+'/master.mp4'],check=True)
print('master ok')
