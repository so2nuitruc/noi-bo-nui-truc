// Thử sw-ykien.js nhận thông báo đẩy trong Chromium: node thu-sw.js <thư mục app tổng>
const fs=require('fs'),http=require('http'),path=require('path'),{chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{let loi=0;const ok=(d,t)=>{console.log(d?'  đạt ':'  SAI ',t);if(!d)loi++};
const srv=http.createServer((q,r)=>{const u=q.url.split(/[?#]/)[0];if(u==='/')return r.writeHead(200,{'content-type':'text/html'}).end('<script>window.tin=[];navigator.serviceWorker.addEventListener("message",e=>tin.push(e.data))</script>');
  fs.readFile(path.join(process.argv[2],u),(e,b)=>{r.writeHead(e?404:200,{'content-type':u.endsWith('js')?'text/javascript':'image/png'});r.end(b||'')})}).listen(0);
const U='http://localhost:'+srv.address().port,b=await chromium.launch({channel:'chromium'}),c=await b.newContext();await c.grantPermissions(['notifications'],{origin:U});
const p=await c.newPage(),d=await c.newCDPSession(p);let id;d.on('ServiceWorker.workerRegistrationUpdated',e=>e.registrations.forEach(r=>{if(r.scopeURL.endsWith('/ykien/'))id=r.registrationId}));await d.send('ServiceWorker.enable');
await p.goto(U+'/');await p.evaluate(async()=>{const r=await navigator.serviceWorker.register('sw-ykien.js',{scope:'./ykien/'});while(!r.active)await new Promise(x=>setTimeout(x,50))});await p.waitForTimeout(200);
const day=async o=>{await d.send('ServiceWorker.deliverPushMessage',{origin:U,registrationId:id,data:JSON.stringify(o)});await p.waitForTimeout(400);return p.evaluate(async()=>(await(await navigator.serviceWorker.getRegistration('./ykien/')).getNotifications()).map(n=>n.tag+'|'+n.title+'|'+n.body))};
ok((await day({loai:'tag',ma:'m1',title:'An đã tag bạn',body:'HSD: x'})).join()==='tag-m1|An đã tag bạn|HSD: x','hiện thông báo tag');
ok((await day({title:'Có ý kiến mới',body:'y'})).sort().join()==='tag-m1|An đã tag bạn|HSD: x,ykien|Có ý kiến mới|y','thông báo ý kiến như cũ, không đè lên tag');
ok((await p.evaluate(()=>tin.join()))==='tagmoi,ykmoi','báo cho trang đang mở');
await b.close();srv.close();process.exit(loi?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});
