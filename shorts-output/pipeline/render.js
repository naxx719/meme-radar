const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');
const [,,mode,a,b,out]=process.argv; // mode: frames <list> <dir> | video <start> <end> <out.mp4>
(async()=>{
 const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await br.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 const errs=[];pg.on('pageerror',e=>errs.push(String(e)));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await pg.goto('http://localhost:8765/web/index.html');
 await pg.waitForFunction('window.ready===true',null,{timeout:180000}).catch(e=>{console.log('ERRS',errs);throw e});
 await pg.evaluate(()=>document.fonts.ready);
 if(mode==='frames'){fs.mkdirSync(b,{recursive:true});for(const f of a.split(',').map(Number)){const t0=Date.now();const id=await pg.evaluate(f=>renderFrame(f),f);
   await pg.screenshot({path:`${b}/f${String(f).padStart(5,'0')}_${id}.jpg`,type:'jpeg',quality:85});console.log(f,id,Date.now()-t0,'ms')}}
 else{const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p',out]);
  for(let f=+a;f<+b;f++){await pg.evaluate(f=>renderFrame(f),f);const buf=await pg.screenshot({type:'jpeg',quality:93});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(f%60==0)console.log(out,f)}
  ff.stdin.end();await new Promise(r=>ff.on('close',r))}
 if(errs.length)console.log('ERRS',errs.slice(0,5));await br.close()})();
