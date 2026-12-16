const {chromium}=require('playwright');(async()=>{const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await br.newPage({viewport:{width:1200,height:1100}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8765/web/avatar.html?'+process.argv[2]);await p.waitForFunction('window.done===true',null,{timeout:120000});
await p.screenshot({path:process.argv[3],omitBackground:true});console.log(errs);await br.close()})();
