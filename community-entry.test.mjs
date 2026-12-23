import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('./age-entry.html',import.meta.url),'utf8');
const helper=source.match(/\/\/ COMMUNITY_ENTRY_BEGIN[^\n]*\n([\s\S]*?)\/\/ COMMUNITY_ENTRY_END/);
assert(helper,'Community entry resolver is present');
const context={URLSearchParams};
runInNewContext(helper[1],context);
const resolve=context.communityEntryDestination;
test('each adult destination is fixed and within MindCheck',()=>{
 const expected={checkin:'index.html?section=moodSection',buddy:'daily-life.html',assessments:'assessment-centre.html',calm:'index.html?section=homeSection',guide:'guide.html',report:'report.html'};
 for(const [id,path] of Object.entries(expected))assert.equal(resolve('adult','?entry='+id),path);
 assert.equal(resolve('adult',''),'index.html');
});
test('every under-18 journey stays in the youth entry regardless of requested adult page',()=>{
 for(const q of ['','?entry=guide','?entry=assessments','?entry=report','?entry=buddy','?entry=https://evil.example','?entry=checkin&entry=guide'])assert.equal(resolve('youth',q),'youth.html');
 assert.equal(resolve('unknown','?entry=guide'),'age-entry.html');
});
test('reject ambiguous, external, prototype, token and arbitrary destinations',()=>{
 for(const q of ['?entry=https://evil.example','?entry=//evil.example','?entry=javascript:alert(1)','?entry=../privacy.html','?entry=constructor','?entry=__proto__','?entry=guide&uid=other','?entry=guide&entry=report','?entry=%2F%2Fevil.example','?entry=GUIDE'])assert.equal(resolve('adult',q),'index.html');
});
test('navigation remains below real DOB validation and committed session markers; no token or DOB in route',()=>{
 const handler=source.slice(source.indexOf("form.addEventListener('submit',event=>{"),source.indexOf(' location.assign(destination);')+30);
 assert.match(handler,/const actual=age>=18\?'adult':'youth'/);
 assert.match(handler,/const destination=communityEntryDestination\(actual,location.search\)/);
 assert.match(handler,/sessionStorage\.setItem\('mc-age-entry-band',actual\)/);
 assert.match(handler,/sessionStorage\.setItem\('mc-age-entry-adult',actual==='adult'\?'1':'0'\)/);
 assert.match(handler,/catch\(_\)\{message.textContent=.*;return;\}/);
 assert.match(handler,/location.assign\(destination\)/);
 assert.doesNotMatch(helper[1],/fetch|localStorage|token|authorize|document\.cookie/);
});
