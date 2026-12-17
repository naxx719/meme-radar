const {chromium}=require('playwright');const {spawn}=require('child_process');
const [,,seg,out]=process.argv;
(async()=>{const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await br.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 await pg.goto('http://localhost:8765/web/ep7.html');await pg.waitForFunction('window.ready===true',null,{timeout:180000});await pg.evaluate(()=>document.fonts.ready);
 const S=await pg.evaluate(()=>window.SEGS);const N=Math.round(S[S.length-1].t1*30);const k=+seg;
 const fs=Math.max(0,Math.round(S[k].t0*30)-9),fe=Math.min(N,Math.round(S[k].t1*30)+9);
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p',out]);
 const t0=Date.now();for(let f=fs;f<fe;f++){await pg.evaluate(([f,k])=>renderFrame(f,k),[f,k]);const buf=await pg.screenshot({type:'jpeg',quality:93});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(f%60==0)console.log(out,f,fe,((Date.now()-t0)/60000).toFixed(1)+'m')}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('DONE',k,fs,fe);if(errs.length)console.log('ERRS',errs.slice(0,3));await br.close()})();
