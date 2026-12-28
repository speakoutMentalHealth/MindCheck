import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openDurableFixtureService,durableFixtureStatus} from './durable-fixture-service.mjs';

const participant='participant-alpha',reviewer='reviewer-alpha',liaison='fictional-liaison',billing='fictional-billing';
const free='free-fixture',paid='fee-fixture',unavailableRoom='unavailable-fixture';
const denied={ok:false,reason:'not-permitted'},unavailable={ok:false,reason:'fixture-store-unavailable'};
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'mindcheck-synthetic-'));
 const path=join(dir,'ledger.sqlite'),integrityKey=randomBytes(32),services=[];
 let now=1000;
 const open=(create=false,key=integrityKey)=>{const s=openDurableFixtureService({path,integrityKey:key,create,now:()=>now});services.push(s);return s;};
 const initial=open(true);
 t.after(()=>{for(const s of services)s.close();integrityKey.fill(0);rmSync(dir,{recursive:true,force:true});});
 return {dir,path,integrityKey,initial,open,setTime:v=>{now=v;}};
}
const token=(s,room,actor)=>{const result=s.issueFixtureSession({room,actor});assert.equal(result.ok,true);return result.token;};
const view=(s,credential)=>s.read(credential).view;
const act=(s,credential,action,extra={})=>s.apply(credential,{action,expectedRevision:view(s,credential)?.revision??0,...extra});
function roles(s,room){return {p:token(s,room,participant),r:token(s,room,reviewer),l:token(s,room,liaison),b:token(s,room,billing)};}
function pending(s,{p,r}){
 for(const action of ['grant-review','submit-review'])assert(act(s,p,action).ok);
 assert(act(s,r,'check-source',{variant:'exact'}).ok);
 for(const action of ['confirm-review','prepare-handoff'])assert(act(s,r,action).ok);
 assert(act(s,p,'grant-handoff').ok);assert(act(s,r,'prepare-request').ok);
}
function accepted(s,role){pending(s,role);assert(act(s,role.l,'accept-request').ok);}
function counts(path){
 const db=new DatabaseSync(path,{readOnly:true});
 try{return db.prepare('SELECT room, count(*) AS count FROM fixture_events GROUP BY room ORDER BY room').all().map(x=>({...x}));}
 finally{db.close();}
}

test('durable service remains explicitly synthetic without real authentication, storage or release',()=>{
 assert.equal(durableFixtureStatus.mode,'offline-fictional-only');
 for(const key of ['realAuthentication','realPatientStorage','externalServiceEnabled'])assert.equal(durableFixtureStatus[key],false);
 assert.equal(durableFixtureStatus.realClinicalRelease.allowed,false);
});
test('private fixture file and fresh opaque session tokens; no caller role injection',t=>{
 const {path,initial:s}=fixture(t);
 assert.equal(statSync(path).mode&0o077,0);
 const a=token(s,free,participant),b=token(s,free,participant);
 assert.notEqual(a,b);assert.match(a,/^[A-Za-z0-9_-]{43}$/);
 for(const input of [{room:free,actor:'super-admin'},{room:'actual-hospital',actor:participant},{room:free,actor:participant,approved:true},null])
  assert.deepEqual(s.issueFixtureSession(input),denied);
 assert.deepEqual(s.read('participant-alpha'),denied);
 assert.deepEqual(s.read('A'.repeat(43)),denied);
 assert(!readFileSync(path).includes(Buffer.from(a)));
});
test('sessions expire, revoke and reject clock rollback',t=>{
 const {initial:s,setTime}=fixture(t);
 const a=token(s,free,participant),b=token(s,free,participant);
 assert(s.read(a).ok);assert(s.revokeSession(a).ok);
 assert.deepEqual(s.read(a),denied);assert.deepEqual(s.revokeSession(a),denied);
 setTime(1299);assert(s.read(b).ok);setTime(1300);assert.deepEqual(s.read(b),denied);
 const c=token(s,free,participant);setTime(1299);assert.deepEqual(s.read(c),denied);
});
test('room access is bound to session; paid and free data remain separate',t=>{
 const {initial:s}=fixture(t),a=roles(s,free),b=roles(s,paid);
 accepted(s,a);
 assert.equal(view(s,a.p).requestStatus,'accepted');
 assert.equal(view(s,b.p).requestStatus,'not-requested');
 assert.deepEqual(s.read(b.r),denied);assert.deepEqual(s.read(b.l),denied);
 assert.deepEqual(s.apply(b.p,{action:'grant-review',expectedRevision:0,room:free}),denied);
 assert.deepEqual(view(s,b.p).record.reviewConsent,false);
});
test('role separation and limited billing/liaison projections persist through database service',t=>{
 const {initial:s}=fixture(t),a=roles(s,paid);const before=view(s,a.b);
 assert.deepEqual(s.read(a.r),denied);assert.deepEqual(s.read(a.l),denied);
 pending(s,a);
 assert.deepEqual(view(s,a.b),before);
 assert.deepEqual(Object.keys(before).sort(),['feeStatus','fundingTrack','mode','role'].sort());
 assert.deepEqual(Object.keys(view(s,a.l)).sort(),['actualReferralSent','mode','requestReference','requestStatus','revision','role'].sort());
 for(const who of [a.p,a.r,a.b])assert.deepEqual(act(s,who,'accept-request'),denied);
 assert.deepEqual(act(s,a.l,'confirm-review'),denied);
 assert.deepEqual(act(s,a.r,'rehearse-handoff'),denied);
 assert(act(s,a.l,'accept-request').ok);assert(act(s,a.r,'rehearse-handoff').ok);
 assert(act(s,a.r,'rehearse-follow-up').ok);
 assert.equal(view(s,a.p).record.followUpRehearsed,true);
 for(const field of ['actualReferralSent','paymentProcessed','modelInvoked','appointmentBooked'])assert.equal(view(s,a.p)[field],false);
});
test('complete accepted workflow replays after restart; all old bearer sessions are invalid',t=>{
 const {initial:s,open}=fixture(t),a=roles(s,free);
 accepted(s,a);assert(act(s,a.r,'rehearse-handoff').ok);assert(act(s,a.r,'rehearse-follow-up').ok);
 const saved=view(s,a.p);s.close();const reopened=open();
 for(const credential of Object.values(a))assert.deepEqual(reopened.read(credential),denied);
 const p=token(reopened,free,participant),r=token(reopened,free,reviewer);
 assert.deepEqual(view(reopened,p),saved);assert.equal(view(reopened,r).record.followUpRehearsed,true);
});
test('existing consent withdrawal survives restart and invalidates separate reviewer/liaison sessions',t=>{
 const {initial:s,open}=fixture(t),a=roles(s,free);pending(s,a);
 assert(act(s,a.p,'withdraw-review').ok);
 assert.deepEqual(s.read(a.r),denied);assert.deepEqual(s.read(a.l),denied);
 s.close();const reopened=open(),b=roles(reopened,free);
 assert.deepEqual(reopened.read(b.r),denied);assert.deepEqual(reopened.read(b.l),denied);
 assert.equal(view(reopened,b.p).requestStatus,'withdrawn');
 assert.equal(view(reopened,b.p).record.handoffConsent,false);
});
test('separate SQLite connections serialize updates and reject stale duplicate revision',t=>{
 const {initial:s,open,path}=fixture(t);const other=open(),a=token(s,free,participant),b=token(other,free,participant);
 const rev=view(s,a).revision;assert.equal(view(other,b).revision,rev);
 assert(s.apply(a,{action:'grant-review',expectedRevision:rev}).ok);
 assert.deepEqual(other.apply(b,{action:'withdraw-review',expectedRevision:rev}),{ok:false,reason:'refresh-required'});
 assert.equal(view(other,b).record.reviewConsent,true);
 assert(other.apply(b,{action:'withdraw-review',expectedRevision:rev+1}).ok);
 assert.equal(view(s,a).record.reviewConsent,false);
 assert.deepEqual(counts(path),[{room:free,count:2}]);
});
test('invalid payloads and denied commands leave no persisted event or private input',t=>{
 const {initial:s,path}=fixture(t),p=token(s,free,participant),marker='PRIVATE-TEST-MARKER';
 const command={action:'grant-review',expectedRevision:0};
 for(const extra of [{notes:marker},{actor:reviewer},{fee:'5000'},{provider:'live'},{room:paid},{variant:'exact'}])
  assert.deepEqual(s.apply(p,{...command,...extra}),denied);
 assert.deepEqual(s.apply(p,{action:'check-source',expectedRevision:0,variant:marker}),denied);
 assert.deepEqual(s.apply(p,{action:'confirm-review',expectedRevision:0}),denied);
 assert.deepEqual(counts(path),[]);
 assert(!readFileSync(path).includes(Buffer.from(marker)));
});
test('decline, unanswered and unavailable workflows preserve professional fallback without a booking',t=>{
 const {initial:s}=fixture(t),a=roles(s,free),b=roles(s,paid),c=roles(s,unavailableRoom);
 pending(s,a);assert(act(s,a.l,'decline-request').ok);
 pending(s,b);assert(act(s,b.r,'mark-unanswered').ok);
 pending(s,c);
 for(const [roles,status] of [[a,'declined'],[b,'expired'],[c,'unavailable']]){
  const state=view(s,roles.p);assert.equal(state.requestStatus,status);assert.equal(state.professionalFallbackRequired,true);
  assert.deepEqual(s.read(roles.l),denied);assert.deepEqual(act(s,roles.r,'rehearse-handoff'),denied);
 }
});
test('modified events fail closed with no further write, even while database service stays open',t=>{
 const {initial:s,path}=fixture(t),p=token(s,free,participant);assert(act(s,p,'grant-review').ok);
 const db=new DatabaseSync(path);
 try{db.prepare('UPDATE fixture_events SET actor=? WHERE room=? AND seq=1').run(reviewer,free);}
 finally{db.close();}
 assert.deepEqual(s.read(p),unavailable);
 assert.deepEqual(s.apply(p,{action:'submit-review',expectedRevision:1}),unavailable);
 assert.deepEqual(counts(path),[{room:free,count:1}]);
});
test('deleted trailing event cannot match the separately authenticated head',t=>{
 const {initial:s,path,open}=fixture(t),p=token(s,free,participant);
 assert(act(s,p,'grant-review').ok);assert(act(s,p,'submit-review').ok);s.close();
 const db=new DatabaseSync(path);try{db.prepare('DELETE FROM fixture_events WHERE room=? AND seq=2').run(free);}finally{db.close();}
 assert.throws(()=>open(),/Unable to open verified fixture database/);
});
test('modified head, wrong key and unrelated file are rejected without enabling sessions',t=>{
 const {initial:s,path,dir,open}=fixture(t);s.close();
 assert.throws(()=>open(false,randomBytes(32)),/Unable to open verified fixture database/);
 const other=join(dir,'not-fixture.sqlite');writeFileSync(other,'not a fixture',{mode:0o600});
 assert.throws(()=>openDurableFixtureService({path:other,integrityKey:randomBytes(32)}),/Unable to open verified fixture database/);
 const db=new DatabaseSync(path);try{db.prepare('UPDATE fixture_heads SET seq=1 WHERE room=?').run(free);}finally{db.close();}
 assert.throws(()=>open(),/Unable to open verified fixture database/);
});
test('existing database cannot be silently overwritten; invalid key and relative paths denied',t=>{
 const {path,integrityKey,open}=fixture(t);
 assert.throws(()=>open(true));
 assert.throws(()=>openDurableFixtureService({path,integrityKey:Buffer.alloc(16)}),TypeError);
 assert.throws(()=>openDurableFixtureService({path:'relative.sqlite',integrityKey}),TypeError);
});
test('session capacity bounded; revocation releases a slot; closed service cannot issue or read',t=>{
 const {initial:s}=fixture(t);const tokens=Array.from({length:32},()=>token(s,free,participant));
 assert.deepEqual(s.issueFixtureSession({room:free,actor:participant}),denied);
 assert(s.revokeSession(tokens[0]).ok);assert(token(s,free,participant));
 s.close();assert.deepEqual(s.read(tokens[1]),denied);assert.deepEqual(s.issueFixtureSession({room:free,actor:participant}),denied);
});
