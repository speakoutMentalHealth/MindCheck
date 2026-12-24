const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {expectedServiceWorker,checkServiceWorker}=require('./community-live-audit.cjs');
const source=fs.readFileSync(join(__dirname,'..','sw.js'));
const expected=expectedServiceWorker(source);

test('exact checked-out service worker passes and a stale cache cannot pass',()=>{
 assert(checkServiceWorker(source,expected));
 const stale=Buffer.from(source.toString().replace(expected.marker,"const CACHE = 'mc-v76-autoorbit-20261104';"));
 assert.equal(checkServiceWorker(stale,expected),false);
});
test('same cache version but different contents cannot pass',()=>{
 assert.equal(checkServiceWorker(Buffer.concat([source,Buffer.from('\n// modified')]),expected),false);
 assert.equal(checkServiceWorker(Buffer.from(expected.marker),expected),false);
 assert.equal(checkServiceWorker(Buffer.from('<html>fallback</html>'),expected),false);
});
test('missing or ambiguous cache declaration fails closed',()=>{
 assert.throws(()=>expectedServiceWorker(Buffer.from('const OTHER = 1;')));
 assert.throws(()=>expectedServiceWorker(Buffer.concat([source,Buffer.from('\n'+expected.marker+'\n')])));
});
test('new cache versions derive exact expectations from the new checkout, not yesterday’s hardcoded token',()=>{
 const next=Buffer.from(source.toString().replace(expected.marker,"const CACHE = 'mc-v999-next-release';"));
 const newExpected=expectedServiceWorker(next);
 assert(checkServiceWorker(next,newExpected));
 assert.equal(checkServiceWorker(source,newExpected),false);
});
