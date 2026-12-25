// Offline synthetic engineering service. No HTTP listener, real identity,
// patient data, clinical instrument, provider connection, charges or bookings.
// Only the trusted test harness may issue fictional actor sessions.
import {DatabaseSync} from 'node:sqlite';
import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {closeSync,lstatSync,openSync} from 'node:fs';
import {isAbsolute} from 'node:path';
import {createFictionalReferralAccessLab} from './referral-access-rehearsal.mjs';
import {clinicalReleaseDecision} from './pilot.mjs';

const freeze=Object.freeze;
const rooms=freeze({
 'free-fixture':freeze({track:'free-or-sponsored',availability:'fictional-available'}),
 'fee-fixture':freeze({track:'fee-bearing',availability:'fictional-available'}),
 'unavailable-fixture':freeze({track:'free-or-sponsored',availability:'fictional-unavailable'}),
});
const actors=freeze(['participant-alpha','reviewer-alpha','fictional-liaison','fictional-billing']);
const actions=freeze(['grant-review','withdraw-review','submit-review','check-source','confirm-review','return-review','prepare-handoff','grant-handoff','withdraw-handoff','prepare-request','accept-request','decline-request','mark-unanswered','rehearse-handoff','rehearse-follow-up']);
const variants=freeze(['exact','wrong-value','extra-field','missing-field']);
const maxEvents=512,maxSessions=32,sessionSeconds=300,applicationId=0x4d434c42,formatVersion=1;
const deny=()=>freeze({ok:false,reason:'not-permitted'});
const unavailable=()=>freeze({ok:false,reason:'fixture-store-unavailable'});
const knownRoom=id=>typeof id==='string'&&Object.hasOwn(rooms,id);
const exact=(v,keys)=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&
 Object.keys(v).sort().join(',')===[...keys].sort().join(',');
const tokenHash=token=>createHash('sha256').update(token).digest('hex');
const tokenShape=token=>typeof token==='string'&&/^[A-Za-z0-9_-]{43}$/.test(token);
const equalMac=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&
 timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
const validCommand=c=>typeof c?.action==='string'&&actions.includes(c.action)&&
 exact(c,c.action==='check-source'?['action','expectedRevision','variant']:['action','expectedRevision'])&&
 Number.isSafeInteger(c.expectedRevision)&&c.expectedRevision>=0&&
 (c.action!=='check-source'||variants.includes(c.variant));
const canonical=c=>({action:c.action,expectedRevision:c.expectedRevision,...(c.action==='check-source'?{variant:c.variant}:{})});

// Trusted test harness supplies a newly generated fixture-only HMAC key and
// temporary absolute file path. Never accept an uploaded/existing clinical DB
// or real credential. A prior fixture DB can only be reopened with its key.
export function openDurableFixtureService({path,integrityKey,create=false,now=()=>Math.floor(Date.now()/1000)}={}){
 if(typeof path!=='string'||!isAbsolute(path)||!path.endsWith('.sqlite')||
   !Buffer.isBuffer(integrityKey)||integrityKey.length!==32||typeof now!=='function'||typeof create!=='boolean')
  throw new TypeError('A temporary fixture database path and 32-byte fixture integrity key are required');
 if(create){
  const fd=openSync(path,'wx',0o600);closeSync(fd);
 }else{
  const stat=lstatSync(path);
  if(!stat.isFile()||stat.isSymbolicLink()||(stat.mode&0o077)!==0)throw new Error('Not a private fixture database');
 }
 const key=Buffer.from(integrityKey);
 let db,closed=false;
 const sessions=new Map();
 const mac=fields=>createHmac('sha256',key).update(JSON.stringify(fields)).digest('hex');
 const root=room=>mac(['fixture-root',formatVersion,room]);
 const headMac=(room,seq,tail)=>mac(['fixture-head',formatVersion,room,seq,tail]);
 const eventMac=(room,seq,actor,command,prev)=>mac(['fixture-event',formatVersion,room,seq,actor,command.action,command.expectedRevision,command.variant??null,prev]);
 const assertStore=condition=>{if(!condition)throw Error('Fixture ledger integrity check failed');};
 function transaction(write,run){
  db.exec(write?'BEGIN IMMEDIATE':'BEGIN');
  try{const result=run();db.exec('COMMIT');return result;}
  catch(error){try{db.exec('ROLLBACK');}catch{}throw error;}
 }
 function rebuild(room){
  const head=db.prepare('SELECT seq, tail, seal FROM fixture_heads WHERE room=?').get(room);
  assertStore(head&&Number.isSafeInteger(head.seq)&&head.seq>=0&&head.seq<=maxEvents&&equalMac(head.seal,headMac(room,head.seq,head.tail)));
  const rows=db.prepare('SELECT seq, actor, action, expected_revision AS expectedRevision, variant, prev, seal FROM fixture_events WHERE room=? ORDER BY seq LIMIT 513').all(room);
  assertStore(rows.length===head.seq);
  const {track,availability}=rooms[room],lab=createFictionalReferralAccessLab(track,availability);
  let tail=root(room);
  for(let i=0;i<rows.length;i++){
   const row=rows[i],command={action:row.action,expectedRevision:row.expectedRevision,...(row.variant!==null?{variant:row.variant}:{})};
   assertStore(row.seq===i+1&&row.expectedRevision===i&&actors.includes(row.actor)&&validCommand(command)&&
    equalMac(row.prev,tail)&&equalMac(row.seal,eventMac(room,row.seq,row.actor,command,tail)));
   const result=lab.apply(row.actor,command);assertStore(result.ok);
   tail=row.seal;
  }
  assertStore(equalMac(tail,head.tail));
  return {lab,head};
 }
 try{
  db=new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=1000; PRAGMA synchronous=FULL;');
  if(create){
   transaction(true,()=>{
    db.exec(`PRAGMA application_id=${applicationId}; PRAGMA user_version=${formatVersion};
     CREATE TABLE fixture_heads(room TEXT PRIMARY KEY,seq INTEGER NOT NULL CHECK(seq>=0),tail TEXT NOT NULL,seal TEXT NOT NULL) STRICT;
     CREATE TABLE fixture_events(room TEXT NOT NULL REFERENCES fixture_heads(room),seq INTEGER NOT NULL CHECK(seq>0),
      actor TEXT NOT NULL,action TEXT NOT NULL,expected_revision INTEGER NOT NULL,variant TEXT,
      prev TEXT NOT NULL,seal TEXT NOT NULL,PRIMARY KEY(room,seq)) STRICT;`);
    const insert=db.prepare('INSERT INTO fixture_heads(room,seq,tail,seal) VALUES(?,?,?,?)');
    for(const room of Object.keys(rooms)){const tail=root(room);insert.run(room,0,tail,headMac(room,0,tail));}
   });
  }
  // Reject databases outside this explicit fixture schema. Verification of
  // signed heads also refuses an incorrect key, missing room or changed log.
  assertStore(db.prepare('PRAGMA application_id').get().application_id===applicationId&&
   db.prepare('PRAGMA user_version').get().user_version===formatVersion);
  transaction(false,()=>{
   assertStore(db.prepare('SELECT COUNT(*) AS count FROM fixture_heads').get().count===Object.keys(rooms).length);
   for(const room of Object.keys(rooms))rebuild(room);
  });
 }catch(error){try{db?.close();}catch{}key.fill(0);throw new Error('Unable to open verified fixture database',{cause:error});}

 function time(){try{const t=now();return Number.isSafeInteger(t)&&t>=0&&t<=Number.MAX_SAFE_INTEGER-sessionSeconds?t:null;}catch{return null;}}
 function session(token){
  if(closed||!tokenShape(token))return null;
  const hash=tokenHash(token),s=sessions.get(hash),t=time();
  if(!s)return null;
  if(t===null||t<s.issuedAt||t>=s.expiresAt){sessions.delete(hash);return null;}
  return s;
 }
 // No unauthenticated sign-in route. This creates synthetic role-bound
 // capabilities for a local automated harness, not professionally verified identities.
 function issueFixtureSession(input){
  if(closed||!exact(input,['room','actor'])||!knownRoom(input.room)||!actors.includes(input.actor))return deny();
  const t=time();if(t===null)return deny();
  for(const [hash,s] of sessions)if(t<s.issuedAt||t>=s.expiresAt)sessions.delete(hash);
  if(sessions.size>=maxSessions)return deny();
  const token=randomBytes(32).toString('base64url');
  sessions.set(tokenHash(token),freeze({room:input.room,actor:input.actor,issuedAt:t,expiresAt:t+sessionSeconds}));
  return freeze({ok:true,token,expiresAt:t+sessionSeconds,mode:'fictional-session-only'});
 }
 function revokeSession(token){
  if(closed||!tokenShape(token))return deny();
  return sessions.delete(tokenHash(token))?freeze({ok:true}):deny();
 }
 function read(token){
  const s=session(token);if(!s)return deny();
  try{return transaction(false,()=>rebuild(s.room).lab.read(s.actor));}
  catch{return unavailable();}
 }
 function apply(token,command){
  const s=session(token);if(!s||!validCommand(command))return deny();
  const clean=canonical(command);
  try{return transaction(true,()=>{
   const {lab,head}=rebuild(s.room);
   if(head.seq>=maxEvents)return unavailable();
   const result=lab.apply(s.actor,clean);
   if(!result.ok)return result;
   const seq=head.seq+1,seal=eventMac(s.room,seq,s.actor,clean,head.tail);
   db.prepare('INSERT INTO fixture_events(room,seq,actor,action,expected_revision,variant,prev,seal) VALUES(?,?,?,?,?,?,?,?)').run(s.room,seq,s.actor,clean.action,clean.expectedRevision,clean.variant??null,head.tail,seal);
   const changed=db.prepare('UPDATE fixture_heads SET seq=?,tail=?,seal=? WHERE room=? AND seq=? AND tail=?').run(seq,seal,headMac(s.room,seq,seal),s.room,head.seq,head.tail);
   assertStore(changed.changes===1);
   return result;
  });}catch{return unavailable();}
 }
 function close(){if(!closed){closed=true;sessions.clear();try{db.close();}finally{key.fill(0);}}}
 return freeze({issueFixtureSession,revokeSession,read,apply,close});
}
export const durableFixtureStatus=freeze({
 mode:'offline-fictional-only',database:'local-sqlite-fixture-ledger',
 realAuthentication:false,realPatientStorage:false,externalServiceEnabled:false,
 realClinicalRelease:clinicalReleaseDecision('assessment-summary','production')
});
