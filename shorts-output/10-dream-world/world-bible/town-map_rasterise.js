const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const svg=fs.readFileSync(process.argv[2],'utf8');
const css=`@font-face{font-family:Montserrat;src:url(file:///tmp/claude-0/s/129730652041/scratchpad/studio/fonts/Montserrat-800.ttf)}@font-face{font-family:Oswald;src:url(file:///tmp/claude-0/s/129730652041/scratchpad/studio/fonts/Oswald-700.ttf)}@font-face{font-family:'Courier Prime';src:url(file:///tmp/claude-0/s/129730652041/scratchpad/studio/fonts/CourierPrime-Bold.ttf)}body{margin:0}`;
fs.writeFileSync('/tmp/claude-0/s/129730652041/scratchpad/wb/m.html','<html><head><style>'+css+'</style></head><body>'+svg+'</body></html>');
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1902,height:1906}});
await p.goto('file:///tmp/claude-0/s/129730652041/scratchpad/wb/m.html');await p.waitForTimeout(500);
await p.screenshot({path:process.argv[3]});await b.close();})();
