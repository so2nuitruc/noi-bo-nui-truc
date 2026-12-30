// Thử cả luồng tag: Ma.gs thật chạy trên Sheet giả, index.html thật chạy trong Chromium. node thu.js <Ma.gs> <thư mục app tổng>
const fs=require('fs'),vm=require('vm'),http=require('http'),path=require('path'),cr=require('crypto');
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const [,,MA,APP]=process.argv,tabs={},cache={},props={};
const o=v=>typeof v==='string'&&v[0]==="'"?v.slice(1):v;
const sh=n=>{const R=tabs[n]=tabs[n]||[];return{
  appendRow:r=>R.push(r.map(o)),setFrozenRows(){},getLastRow:()=>R.length,getMaxRows:()=>1000,insertRowsAfter(){},
  deleteRow:i=>R.splice(i-1,1),deleteRows:(i,k)=>R.splice(i-1,k),getLastColumn:()=>7,
  getDataRange:()=>({getValues:()=>R.map(r=>r.slice())}),
  getRange:(r,c,h=1,w=1)=>({getValue:()=>(R[r-1]||[])[c-1]??'',setValue:v=>{R[r-1][c-1]=o(v)},setNumberFormat(){},getValues:()=>R.slice(r-1,r-1+h).map(x=>Array.from({length:w},(_,i)=>x[c-1+i]??''))})}};
const ss={getSheetByName:n=>tabs[n]?sh(n):null,insertSheet:sh};
const ctx=vm.createContext({console,Date,SpreadsheetApp:{getActive:()=>ss,flush(){}},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  CacheService:{getScriptCache:()=>({get:k=>cache[k],put:(k,v)=>{cache[k]=v}})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>{props[k]=v}})},
  Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>[...cr.createHash('sha256').update(s).digest()],getUuid:()=>cr.randomUUID()},
  ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})}});
for(const f of[MA])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
tabs['Chủ trang']=[['Mật khẩu','matkhau9']];
const goi=x=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(x)}}));
let loi=0;const ok=(d,t)=>{console.log(d?'  đạt ':'  SAI ',t);if(!d)loi++};
(async()=>{
  ok(!goi({type:'taggui',ten:'Bù nhìn',ma:'aaaaaaaa1',tat:true,app:'X'}).ok,'không giả được Bù nhìn khi thiếu thẻ');
  ok(!goi({type:'tagxem',bn:'sai'}).ok,'thẻ Bù nhìn sai bị từ chối');
  const srv=http.createServer((q,r)=>{const f=path.join(APP,q.url.split(/[?#]/)[0].replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':{html:'text/html',js:'text/javascript',svg:'image/svg+xml',webp:'image/webp',woff2:'font/woff2'}[f.split('.').pop()]||'application/octet-stream'});r.end(b||'')})}).listen(0);
  const U='http://localhost:'+srv.address().port+'/',b=await chromium.launch();
  const may=async(toi,w=360)=>{const c=await b.newContext({viewport:{width:w,height:740},serviceWorkers:'block',deviceScaleFactor:2});
    await c.route(/script\.google\.com/,rt=>{const q=rt.request();if(q.method()!=='POST')return rt.fulfill({contentType:'text/html',body:'<h2 style="font-family:sans-serif">App con</h2>'});
      const x=JSON.parse(q.postData());rt.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(x.type==='nhansu'?{ok:true,ten:['Nguyễn An','Trần Bình','Lê Chi','Phạm Dung']}:goi(x))})});
    if(toi)await c.addInitScript(t=>{localStorage.toi||localStorage.setItem('toi',t)},JSON.stringify(toi));
    const p=await c.newPage();p.on('pageerror',e=>ok(false,'lỗi trang: '+e.message));await p.goto(U);await p.waitForTimeout(250);return p};
  const mo=(p,t)=>p.click('.card:has-text("'+t+'")'),tag=async(p,ai,chu)=>{await p.click('#tagnut');await p.waitForTimeout(150);for(const x of ai)await p.click('#tagds button:text-is("'+x+'")');await p.fill('#tagchu',chu)};
  const D=process.env.ANH||'/tmp/t/';
  const an=await may({ten:'Nguyễn An'});await mo(an,'Kiểm soát HSD');await tag(an,['Trần Bình','Lê Chi'],'Xem giúp tem sữa ở tủ mát <b>nhé</b>');
  await an.screenshot({path:D+'gui.png'});await an.click('#taggui');await an.waitForTimeout(150);ok(/Đã tag Trần Bình, Lê Chi/.test(await an.textContent('#tagbao')),'gửi tag từng người');
  await an.waitForSelector('#tag',{state:'hidden'});ok(await an.isHidden('#tag')&&await an.evaluate(()=>!document.querySelector('#view').inert&&document.querySelector('#view').classList.contains('on')),'bảng tag tự đóng, app con vẫn mở');
  for(const a of['Checklist','giấu tay','Tài liệu','kết ca']){await an.click('#back');await an.waitForTimeout(200);await mo(an,a);ok(await an.isVisible('#tagnut'),'có nút tag: '+await an.textContent('#title'));await an.screenshot({path:D+'thanh-'+(a==='giấu tay'?'da':a.split(' ')[0].normalize('NFD').replace(/[^a-z]/gi,''))+'.png',clip:{x:0,y:0,width:360,height:64}})}
  const binh=await may({ten:'Trần Bình'});ok(await binh.isVisible('#tagmoi')&&/Nguyễn An đã tag bạn/.test(await binh.textContent('#tagmoi')),'người được tag thấy popup khi vào trang chủ');
  ok(await binh.evaluate(()=>!document.querySelector('#tagmoi p b')),'lời nhắn không chèn được HTML');await binh.screenshot({path:D+'popup.png'});
  await binh.click('#tagxong');await binh.waitForTimeout(150);await binh.reload();await binh.waitForTimeout(250);ok(await binh.isHidden('#tagmoi'),'đã xem thì không hiện lại');
  const dung=await may({ten:'Phạm Dung'});ok(await dung.isHidden('#tagmoi'),'người không được tag thì không thấy');
  const chi=await may({ten:'Lê Chi'});ok(await chi.isVisible('#tagmoi'),'người thứ hai vẫn thấy');await chi.click('#tagmoids button');await chi.waitForTimeout(150);ok(await chi.textContent('#title')==='Kiểm soát HSD'&&await chi.isHidden('#tagmoi'),'nút Mở vào đúng app con');
  await chi.click('#back');await chi.waitForTimeout(250);ok(await chi.isHidden('#tagmoi'),'về trang chủ không hiện lại tag đã mở');
  await chi.waitForTimeout(200);await mo(chi,'Checklist');await tag(chi,['Tất cả mọi người'],'Họp 5 phút trước ca');await chi.click('#taggui');await chi.waitForSelector('#tag',{state:'hidden'});await chi.click('#back');await chi.waitForTimeout(250);
  ok(await chi.isHidden('#tagmoi'),'người gửi tag tất cả không tự nhận');
  for(const[p,t]of[[dung,'Dung'],[binh,'Bình']]){await p.reload();await p.waitForTimeout(250);ok(/tất cả mọi người/.test(await p.textContent('#tagmoi')),'tag tất cả tới '+t)}
  await dung.click('#tagxong');await dung.waitForTimeout(150);await mo(dung,'giấu tay');await tag(dung,['Tất cả mọi người'],'');ok(await dung.isChecked('#tagan'),'Ném đá giấu tay mặc định ẩn tên');await dung.screenshot({path:D+'da.png'});
  await dung.click('#taggui');await dung.waitForSelector('#tag',{state:'hidden'});await dung.click('#back');await dung.waitForTimeout(250);ok(await dung.isHidden('#tagmoi'),'người gửi ẩn tên không tự nhận');
  ok(!JSON.stringify(tabs['Tag'].at(-1)).includes('Dung'),'Sheet không ghi tên người tag ẩn');
  const the=cr.createHash('sha256').update('bunhin|matkhau9').digest('hex'),bn=await may({bn:the});ok(/2 lượt tag/.test(await bn.textContent('#tagmoi')),'Bù nhìn nhận tag tất cả');
  await bn.click('#tagxong');await bn.waitForTimeout(150);await mo(bn,'kết ca');await bn.click('#tagnut');await bn.waitForTimeout(150);await bn.click('#taggui');ok(/chọn người/.test(await bn.textContent('#tagbao')),'chưa chọn người thì nhắc');
  await bn.goBack();await bn.waitForTimeout(150);ok(await bn.isHidden('#tag')&&await bn.evaluate(()=>!document.querySelector('main').inert),'nút lùi đóng bảng, trang chủ bấm được');
  const moi=await may();ok(await moi.isVisible('#ai')&&await moi.isHidden('#tagmoi'),'chưa chọn tên thì chưa hiện popup');await moi.click('#aids button:text-is("Lê Chi")');await moi.waitForTimeout(250);ok(await moi.isVisible('#tagmoi'),'chọn tên xong hiện popup');
  tabs['Tag'].slice(1).forEach(r=>r[1]=new Date(Date.now()-15*864e5));ok(goi({type:'tagxem',ten:'Người Mới'}).tag.length===0,'quá 14 ngày không hiện');
  console.log(loi?loi+' lỗi':'Tất cả đạt');await b.close();srv.close();process.exit(loi?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
