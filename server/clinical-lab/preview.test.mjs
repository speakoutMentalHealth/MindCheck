import {test} from 'node:test';
import assert from 'node:assert/strict';
import {request} from 'node:http';
import {createPreviewServer} from './preview.mjs';
async function withServer(run){
 const s=createPreviewServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+s.address().port;
 try{await run(base,s.address().port);}finally{await new Promise(r=>s.close(r));}
}
const post=(base,body,headers={})=>fetch(base+'/api/action',{method:'POST',headers:{Origin:base,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
test('preview only exposes known local assets and APIs; security headers',()=>withServer(async base=>{
 for(const path of ['/','/app.js','/style.css','/api/state']){
  const r=await fetch(base+path);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.match(r.headers.get('content-security-policy'),/default-src 'none'/);assert.equal(r.headers.get('access-control-allow-origin'),null);await r.text();
 }
 assert.equal((await fetch(base+'/pilot.mjs')).status,404);
 assert.equal((await fetch(base+'/api/action')).status,404);
}));
test('denies foreign origins, content types, malformed data and unsupported input',()=>withServer(async base=>{
 assert.equal((await post(base,{action:'grant-review'},{Origin:'https://example.invalid'})).status,403);
 assert.equal((await post(base,{action:'grant-review'},{'Content-Type':'text/plain'})).status,403);
 const blocked=await post(base,{action:'grant-review',patient:'fictional unapproved input'});assert.equal(blocked.status,400);assert.ok(!(await blocked.text()).includes('fictional unapproved input'));
 assert.equal((await fetch(base+'/api/action',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:'{'})).status,400);
 const large=await post(base,{action:'grant-review',extra:'x'.repeat(800)});assert.equal(large.status,413);
 assert.equal((await(await fetch(base+'/api/state')).json()).reviewConsent,false);
}));
test('rejects non-loopback host header even when TCP is local',()=>withServer(async (base,port)=>{
 const status=await new Promise((resolve,reject)=>{const r=request({hostname:'127.0.0.1',port,path:'/api/state',headers:{Host:'example.invalid'}},res=>{res.resume();resolve(res.statusCode);});r.on('error',reject);r.end();});assert.equal(status,403);
}));
test('HTTP enforces role and consent rules, no persistence across different instances',async()=>{
 await withServer(async base=>{
  assert.equal((await post(base,{action:'submit-review'})).status,400);
  for(const action of [{action:'grant-review'},{action:'submit-review'},{action:'switch-role',role:'professional'},{action:'check-draft'},{action:'confirm-review'},{action:'prepare-referral'}])assert.equal((await post(base,action)).status,200);
  assert.equal((await post(base,{action:'rehearse-handoff'})).status,400);
  assert.equal((await(await fetch(base+'/api/state')).json()).modelInvoked,false);
 });
 await withServer(async base=>assert.equal((await(await fetch(base+'/api/state')).json()).reviewConsent,false));
});
