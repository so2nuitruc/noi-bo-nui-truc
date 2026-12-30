// Thử tag và trả lời trong Ném đá giấu tay: app tổng thật + Index.html thật + Ma.gs thật trong Chromium. node thu-nemda.js <Ma.gs> <Index.html> <thư mục app tổng>
const fs=require('fs'),path=require('path'),{chromium}=require('/opt/node-tools/node_modules/playwright');
const [,,MA,IX,APP]=process.argv,{ctx,tabs,daGui,goi}=require('./gas.js')(MA),D=process.env.ANH||'/tmp/t/';
let loi=0;const ok=(d,t)=>{console.log(d?'  đạt ':'  SAI ',t);if(!d)loi++};
const KHUNG='https://n-thu-script.googleusercontent.com/',U='https://so2nuitruc.github.io/noi-bo-nui-truc/';
const SHIM=`<script>window.google={script:{get run(){let a,b;const p=new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>(a=f,p):k==='withFailureHandler'?f=>(b=f,p):(...x)=>{gas(k,JSON.stringify(x)).then(r=>{r=JSON.parse(r);r.loi?b&&b(Error(r.loi)):a&&a(r.kq)})}});return p}}}</script>`;
(async()=>{
  const b=await chromium.launch(),cors={'access-control-allow-origin':'*'};
  const may=async toi=>{
    const c=await b.newContext({viewport:{width:360,height:740},serviceWorkers:'block',deviceScaleFactor:2});
    await c.route('**/*',rt=>{const q=rt.request(),u=q.url();
      if(u.startsWith(U)){const f=path.join(APP,u.slice(U.length).split(/[?#]/)[0]||'index.html');return fs.existsSync(f)?rt.fulfill({path:f,headers:cors}):rt.fulfill({status:404})}
      if(u.startsWith(KHUNG))return rt.fulfill({contentType:'text/html',body:fs.readFileSync(IX,'utf8').replace('<head>','<head>'+SHIM)});
      if(u.includes('script.google.com')){if(q.method()!=='POST')return rt.fulfill({contentType:'text/html',body:'<body style="margin:0"><iframe src="'+KHUNG+'" style="border:0;width:100%;height:100vh"></iframe>'});
        const x=JSON.parse(q.postData());return rt.fulfill({contentType:'application/json',headers:cors,body:JSON.stringify(x.type==='nhansu'?{ok:true,ten:['Nguyễn An','Nguyễn An Bình','Lê Chi','Phạm Dung']}:goi(x))})}
      rt.abort()});
    await c.exposeBinding('gas',(_,ham,x)=>{try{return JSON.stringify({kq:ctx[ham](...JSON.parse(x))??null})}catch(e){return JSON.stringify({loi:e.message})}});
    await c.addInitScript(t=>{try{if(top===window)localStorage.toi||localStorage.setItem('toi',t)}catch(e){}},JSON.stringify(toi));
    const p=await c.newPage();p.on('pageerror',e=>ok(false,'lỗi trang: '+e.message));await p.goto(U);await p.waitForTimeout(300);return p};
  const vao=async p=>{await p.click('.card:has-text("giấu tay")');const f=p.frameLocator('#frame').frameLocator('iframe');await f.locator('#viet .ic[aria-label="Tag người"]').waitFor();return f};
  const an=await may({ten:'Nguyễn An'}),fa=await vao(an);
  await fa.locator('#chu').pressSequentially('Cảm ơn @binh');await an.waitForTimeout(300);
  ok((await fa.locator('#viet .bten button').allTextContents()).join()==='Nguyễn An Bình','gõ @ kèm chữ không dấu thì lọc đúng tên');await an.screenshot({path:D+'nd-go.png'});
  await fa.locator('#viet .bten button').click();ok(await fa.locator('#chu').inputValue()==='Cảm ơn @Nguyễn An Bình ','chọn tên thì điền vào chữ');
  await fa.locator('#viet .chinh').click();await fa.locator('article').waitFor();await an.waitForTimeout(200);
  let r=tabs['Tag'].at(-1);ok(r[2]==='Ai đó'&&r[3]==='Nguyễn An Bình','bài viết: chỉ tag đúng người, người tag là Ai đó');
  ok(!JSON.stringify([tabs['Tag'].slice(1),tabs['Ý kiến'].slice(1)]).replace(/Nguyễn An Bình/g,'').includes('Nguyễn An'),'không ghi tên người viết bài');
  ok(await fa.locator('article .tagten').textContent()==='@Nguyễn An Bình','tên được tag nổi màu');
  const binh=await may({ten:'Nguyễn An Bình'});ok(/Ai đó đã tag bạn.*Ném đá giấu tay.*Cảm ơn/.test(await binh.textContent('#tagmoi')),'người được tag thấy popup');
  await binh.click('#tagmoids button');const fb=binh.frameLocator('#frame').frameLocator('iframe');await fb.locator('article.toden').waitFor({timeout:4000});ok(true,'nút Mở tới đúng bài');
  const viet=async(p,f,chu,hien)=>{const m=f.locator('article .mo').first();if(await m.getAttribute('aria-expanded')!=='true')await m.click();await f.locator('article form textarea').fill(chu);await f.locator('.chon label').nth(hien?1:0).click();await f.locator('article form .chinh').click();await p.waitForFunction(()=>1);await p.waitForTimeout(350)};
  await viet(binh,fb,'Bình luận một của Bình',true);await viet(binh,fb,'Bình luận hai ẩn danh',false);
  daGui.length=0;const chi=await may({ten:'Lê Chi'}),fc=await vao(chi);await fc.locator('article .mo').click();
  await fc.locator('li',{hasText:'luận một'}).locator('[aria-label="Trả lời"]').click();await chi.waitForTimeout(300);ok(/Trả lời Nguyễn An Bình: Bình luận một/.test(await fc.locator('.dangtra').textContent()),'bấm Trả lời hiện đang trả lời ai');
  await viet(chi,fc,'Đồng ý với bạn',true);
  const thu=await fc.locator('article li .chu').allTextContents();ok(thu.join('|')==='Bình luận một của Bình|Đồng ý với bạn|Bình luận hai ẩn danh','câu trả lời nằm ngay dưới bình luận gốc: '+thu.join('|'));
  ok(await fc.locator('li.con .trich').textContent()==='Trả lời Nguyễn An Bình: Bình luận một của Bình'&&await fc.locator('.dangtra').isHidden(),'có trích lời, gửi xong thôi trả lời');
  r=tabs['Tag'].at(-1);ok(r[2]==='Lê Chi'&&r[3]==='Nguyễn An Bình','trả lời người hiện tên thì báo người đó');
  const n=tabs['Tag'].length;await fc.locator('li',{hasText:'luận hai'}).locator('[aria-label="Trả lời"]').click();await viet(chi,fc,'Trả lời ẩn danh',true);ok(tabs['Tag'].length===n,'trả lời người ẩn danh thì không ghi tag, không lộ ai');
  await chi.screenshot({path:D+'nd-traloi.png'});
  await binh.click('#back');await binh.waitForTimeout(400);ok(/Lê Chi đã tag bạn.*Trả lời bình luận của bạn: Đồng ý/.test(await binh.textContent('#tagmoi')),'người được trả lời thấy popup');await binh.screenshot({path:D+'nd-popup.png'});
  await viet(chi,fc,'@Tất cả mọi người họp nhé',false);r=tabs['Tag'].at(-1);ok(r[2]==='Ai đó'&&r[3]==='Tất cả','bình luận ẩn danh tag tất cả');
  await chi.click('#back');await chi.waitForTimeout(400);ok(await chi.isHidden('#tagmoi'),'người gửi ẩn danh không tự nhận');
  // Máy chủ
  tabs['Thông báo']=[['endpoint','p256dh','auth'],['m-an','','','Nguyễn An'],['m-la','','','']];daGui.length=0;const yk=tabs['Ý kiến'][1][0];
  ctx.gui({ma:'thu-mc-0001',yk,chu:'@Nguyễn An ơi',ten:'Bù nhìn',bn:'sai',tag:['Nguyễn An','Lê Chi']});ctx.bao('thu-mc-0001');
  ok(tabs['Tag'].at(-1)[2]==='Ai đó','giả danh Bù nhìn không được');ok(tabs['Tag'].at(-1)[3]==='Nguyễn An','tên không có trong chữ thì không tag');
  ok(daGui.filter(d=>d.tin.loai==='tag').map(d=>d.may).join()==='m-an','thông báo tag tới đúng máy');
  daGui.length=0;ctx.gui({ma:'thu-mc-0002',yk,chu:'@Nguyễn An nữa',ten:'',tag:['Nguyễn An']});ctx.bao('thu-mc-0002');ok(daGui.map(d=>(d.tin.loai||'chung')+':'+d.may).join()==='tag:m-an,chung:m-la','máy đã báo tag thì không báo thêm thông báo chung');
  let e1='';try{ctx.gui({ma:'thu-mc-0003',yk,chu:'x',tra:'khong-co-9'})}catch(e){e1=e.message}ok(/đã bị xoá/.test(e1),'bình luận gốc mất thì báo rõ');
  ctx.xoa(yk,require('crypto').createHash('sha256').update('bunhin|matkhau9').digest('hex'));ok(tabs['Tag'].length===1&&tabs['Bình luận'].length===1,'xoá bài thì xoá cả tag của bài');
  console.log(loi?loi+' lỗi':'Tất cả đạt');await b.close();process.exit(loi?1:0);
})().catch(e=>{console.error(e.message);process.exit(1)});
