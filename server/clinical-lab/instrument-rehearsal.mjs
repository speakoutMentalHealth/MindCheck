// Engineering-only arithmetic fixtures. Not a real mental health questionnaire,
// clinical instrument, scoring method, patient input API or approval mechanism.
const freeze=Object.freeze;
const makeVersion=(id,items)=>freeze({id,instrument:'DEMO-INSTRUMENT',items:freeze(items),values:freeze([0,1,2]),status:'fictional-only'});
const versions=freeze({
 'fixture-v1':makeVersion('fixture-v1',['token-a','token-b','token-c']),
 'fixture-v2':makeVersion('fixture-v2',['token-a','token-b','token-c','token-d']),
});
const entry=(key,value)=>freeze([key,value]);
const scenario=(version,responses,hold=false)=>freeze({version,responses:freeze(responses),hold});
const fixtures=freeze({
 'demo-complete':scenario('fixture-v1',[entry('token-a',1),entry('token-b',2),entry('token-c',1)]),
 'demo-incomplete':scenario('fixture-v1',[entry('token-a',1),entry('token-b',2)]),
 'demo-review':scenario('fixture-v1',[entry('token-a',1),entry('token-b',2),entry('token-c',1)],true),
 'test-v2-complete':scenario('fixture-v2',[entry('token-a',0),entry('token-b',2),entry('token-c',1),entry('token-d',2)]),
 'test-duplicate':scenario('fixture-v1',[entry('token-a',1),entry('token-a',2),entry('token-c',1)]),
 'test-unknown-item':scenario('fixture-v1',[entry('token-a',1),entry('token-x',2),entry('token-c',1)]),
 'test-out-of-range':scenario('fixture-v1',[entry('token-a',1),entry('token-b',3),entry('token-c',1)]),
 'test-wrong-type':scenario('fixture-v1',[entry('token-a',1),entry('token-b','2'),entry('token-c',1)]),
 'test-zero':scenario('fixture-v1',[entry('token-a',0),entry('token-b',0),entry('token-c',0)]),
 'test-max':scenario('fixture-v1',[entry('token-a',2),entry('token-b',2),entry('token-c',2)]),
 'test-hold-incomplete':scenario('fixture-v1',[entry('token-a',1)],true)
});
const closed=(id,table)=>typeof id==='string'&&Object.hasOwn(table,id);
const rejected=reason=>freeze({ok:false,reason,fictionalTotal:null});
export function listFictionalVersions(){
 return freeze(Object.values(versions));
}
// Only predeclared fictional scenarios can enter this function. There is no
// arbitrary response submission, instrument loader, threshold, diagnosis,
// clinical interpretation, clinical scoring, or ability to enable real use.
export function evaluateFictionalInstrument(fixtureId,versionId){
 if(!closed(fixtureId,fixtures)||!closed(versionId,versions))return rejected('unknown-fixture-or-version');
 const scenario=fixtures[fixtureId],version=versions[versionId];
 if(scenario.version!==version.id)return rejected('version-mismatch');
 const seen=new Set();
 let sum=0;
 for(const [key,value] of scenario.responses){
  if(!version.items.includes(key)||seen.has(key)||!version.values.includes(value))return rejected('invalid-fixture-response');
  seen.add(key);sum+=value;
 }
 const complete=seen.size===version.items.length;
 const status=scenario.hold?'manual-review':complete?'complete':'incomplete';
 return freeze({ok:true,instrument:version.instrument,instrumentVersion:version.id,status,
  responsesRecorded:seen.size,expectedResponses:version.items.length,
  fictionalTotal:status==='complete'?sum:null,reviewRequired:true,modelInvoked:false});
}
