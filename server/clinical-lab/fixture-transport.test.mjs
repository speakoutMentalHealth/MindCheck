import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {request} from 'node:http';
import {openDurableFixtureService} from './durable-fixture-service.mjs';
import {startFixtureTransport} from './fixture-transport.mjs';

async function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'mindcheck-transport-'));
 const s=openDurableFixtureService({path:join(dir,'test.sqlite'),integrityKey:randomBytes(32),create:true});
 const transport=await startFixtureTransport(s);
 t.after(async()=>{await transport.close();s.close();rmSync(dir,{recursive:true,force:true});});
 const token=(actor,room='free-fixture')=>{const r=s.issueFixtureSession({actor,room});assert(r.ok);return r.token;};
 const roles={participant:token('participant-alpha'),reviewer:token('reviewer-alpha'),liaison:token('fictional-liaison'),billing:token('fictional-billing')};
 async function call(path,credential,body,overrides={}){
  const method=body===undefined?'GET':'POST';
  const res=await fetch(transport.base+path,{method,headers:{Origin:transport.base,...(credential?{Authorization:'Bearer '+credential}:{}),...(body===undefined?{}:{'Content-Type':'application/json'}),...overrides},...(body===undefined?{}:{body:typeof body==='string'?body:JSON.stringify(body)})});
  return {status:res.status,json:await res.json(),headers:res.headers};
 }
 async function act(credential,action,extra={}){
  const current=await call('/fixture/state',credential);
  return call('/fixture/action',credential,{action,expectedRevision:current.json?.view?.revision??0,...extra});
 }
 return {s,transport,roles,call,act,token};
}
test('transport binds only to IPv4 loopback and requires authenticated fixture session and exact origin',async t=>{
 const {transport,roles,call}=await fixture(t);
 assert.match(transport.base,/^http:\/\/127\.0\.0\.1:\d+$/);
 const ok=await call('/fixture/state',roles.participant);assert.equal(ok.status,200);
 assert.equal(ok.headers.get('cache-control'),'no-store');
 assert.equal(ok.headers.get('access-control-allow-origin'),null);
 assert.equal(ok.headers.get('x-content-type-options'),'nosniff');
 assert.equal((await call('/fixture/state',null)).status,403);
 assert.equal((await call('/fixture/state','A'.repeat(43))).status,403);
 assert.equal((await call('/fixture/state',roles.participant,undefined,{Origin:'https://untrusted.example'})).status,403);
});
test('host, query, arbitrary routes and direct token issuance are rejected',async t=>{
 const {transport,roles,call}=await fixture(t);
 assert.equal((await call('/fixture/state?room=fee-fixture',roles.participant)).status,404);
 assert.equal((await call('/fixture/session/issue',roles.participant,{actor:'reviewer-alpha'})).status,404);
 assert.equal((await call('/api/clinical',roles.participant)).status,404);
 const status=await new Promise((resolve,reject)=>{
  const req=request(transport.base+'/fixture/state',{headers:{Host:'not-loopback.example',Origin:transport.base,Authorization:'Bearer '+roles.participant}},res=>{res.resume();res.once('end',()=>resolve(res.statusCode));});req.once('error',reject);req.end();
 });
 assert.equal(status,403);
});
test('malformed, oversized, wrong MIME, and injected role or clinical data are refused',async t=>{
 const {roles,call}=await fixture(t),p=roles.participant;
 assert.equal((await call('/fixture/action',p,'{')).status,400);
 assert.equal((await call('/fixture/action',p,'x'.repeat(600))).status,413);
 assert.equal((await call('/fixture/action',p,{action:'grant-review',expectedRevision:0},{'Content-Type':'text/plain'})).status,415);
 assert.equal((await call('/fixture/action',p,{action:'grant-review',expectedRevision:0,actor:'reviewer-alpha',notes:'PRIVATE-SYNTHETIC'})).status,403);
 assert.equal((await call('/fixture/state',p)).json.view.revision,0);
});
test('authenticated HTTP workflow, partner acceptance, billing isolation and revocation',async t=>{
 const {roles,call,act}=await fixture(t),{participant:p,reviewer:r,liaison:l,billing:b}=roles;
 assert.equal((await call('/fixture/state',r)).status,403);
 for(const action of ['grant-review','submit-review'])assert.equal((await act(p,action)).status,200);
 assert.equal((await act(r,'check-source',{variant:'exact'})).status,200);
 for(const action of ['confirm-review','prepare-handoff'])assert.equal((await act(r,action)).status,200);
 assert.equal((await act(r,'prepare-request')).status,403);
 assert.equal((await act(p,'grant-handoff')).status,200);
 assert.equal((await act(r,'prepare-request')).status,200);
 assert.equal((await act(r,'rehearse-handoff')).status,403);
 assert.equal((await act(r,'accept-request')).status,403);
 const limited=(await call('/fixture/state',l)).json.view;
 assert(!Object.hasOwn(limited,'record'));assert(!Object.hasOwn(limited,'fundingTrack'));
 const finance=(await call('/fixture/state',b)).json.view;
 assert(!Object.hasOwn(finance,'record'));assert(!Object.hasOwn(finance,'requestStatus'));
 assert.equal((await act(l,'accept-request')).status,200);
 assert.equal((await act(r,'rehearse-handoff')).status,200);
 assert.equal((await act(r,'rehearse-follow-up')).status,200);
 assert.equal((await call('/fixture/state',p)).json.view.actualReferralSent,false);
 assert.equal((await act(p,'withdraw-review')).status,200);
 assert.equal((await call('/fixture/state',r)).status,403);
 assert.equal((await call('/fixture/state',l)).status,403);
});
test('stale write is a conflict and logout immediately revokes a token',async t=>{
 const {roles,call}=await fixture(t),p=roles.participant;
 assert.equal((await call('/fixture/action',p,{action:'grant-review',expectedRevision:0})).status,200);
 assert.equal((await call('/fixture/action',p,{action:'withdraw-review',expectedRevision:0})).status,409);
 assert.equal((await call('/fixture/session/logout',p,{})).status,200);
 assert.equal((await call('/fixture/state',p)).status,403);
});
