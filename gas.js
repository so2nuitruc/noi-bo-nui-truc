// Chạy Ma.gs thật trên Sheet giả, dùng chung cho thu.js và thu-nemda.js
const fs=require('fs'),vm=require('vm'),cr=require('crypto');
module.exports=MA=>{const tabs={},cache={},props={};
const o=v=>typeof v==='string'&&v[0]==="'"?v.slice(1):v;
const sh=n=>{const R=tabs[n]=tabs[n]||[];return{
  appendRow:r=>R.push(r.map(o)),setFrozenRows(){},getLastRow:()=>R.length,getMaxRows:()=>1000,insertRowsAfter(){},
  deleteRow:i=>R.splice(i-1,1),deleteRows:(i,k)=>R.splice(i-1,k),getLastColumn:()=>Math.max(0,...R.map(r=>r.length)),
  getDataRange:()=>({getValues:()=>R.map(r=>r.slice())}),
  getRange:(r,c,h=1,w=1)=>({getValue:()=>(R[r-1]||[])[c-1]??'',setValue:v=>{R[r-1][c-1]=o(v)},setValues:v=>v.forEach((x,i)=>x.forEach((y,j)=>{(R[r-1+i]=R[r-1+i]||[])[c-1+j]=o(y)})),setNumberFormat(){},getValues:()=>R.slice(r-1,r-1+h).map(x=>Array.from({length:w},(_,i)=>x[c-1+i]??''))})}};
const ss={getSheetByName:n=>tabs[n]?sh(n):null,insertSheet:sh};
const ctx=vm.createContext({console,Date,SpreadsheetApp:{getActive:()=>ss,flush(){}},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  CacheService:{getScriptCache:()=>({get:k=>cache[k],put:(k,v)=>{cache[k]=v}})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>{props[k]=v}})},
  Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>[...cr.createHash('sha256').update(s).digest()],computeHmacSha256Signature:(a,k)=>[...cr.createHmac('sha256',k).update(a).digest()],getUuid:()=>cr.randomUUID()},
  ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})}});
for(const f of[MA])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const daGui=[];ctx.tbGui_=(may,tin)=>daGui.push({may:may.map(m=>m[0]).sort().join(),tin});
ctx.tbDangKy_=s=>{tabs['Thông báo']=tabs['Thông báo']||[['endpoint','p256dh','auth']];if(!tabs['Thông báo'].some(r=>r[0]===s.endpoint))tabs['Thông báo'].push([s.endpoint,'p','a']);return{ok:true}};
tabs['Chủ trang']=[['Mật khẩu','matkhau9']];
return{ctx,tabs,daGui,goi:x=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(x)}}))}};
