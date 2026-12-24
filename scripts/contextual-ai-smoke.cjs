/* Current guide regression: age-gated prepared guidance and My Buddy routing. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),net=require('node:net');
(async()=>{const server=spawn('python3',['-m','http.server','8799','--bind','127.0.0.1'],{stdio:'ignore'});let browser;
try{
 for(let n=0;n<50;n++){try{await new Promise((r,j)=>{const s=net.connect(8799,'127.0.0.1');s.on('connect',()=>{s.end();r()});s.on('error',j)});break}catch{await new Promise(r=>setTimeout(r,100))}}
 browser=await chromium.launch();const origin='http://127.0.0.1:8799/';
 for(const width of [320,390,768,1280]){
  const c=await browser.newContext({viewport:{width,height:740},serviceWorkers:'block'}),calls=[];
  await c.addInitScript(()=>{window.MindCheckVerifiedAdultAccess={getToken:async()=> 'mockpayload.mocksignature'};localStorage.setItem('mc_mood_history','PRIVATE-SYNTHETIC-TEST');});
  await c.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await c.route('https://mindcheck-guide.speakout-platform-api.workers.dev/**',r=>{calls.push(r.request().postData());return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({source:'gemini',answer:'Open the guide and choose an option.'})})});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin+'guide.html');await p.waitForURL('**/age-entry.html?next=guide');
  assert.equal(await p.locator('#mcLaunchIntro').isVisible(),false,'guide handoff skips decorative arrival only');
  await p.locator('[data-choice="adult"]').click();await p.locator('#birthdate').fill('1990-04-01');await p.locator('#continue').click();await p.waitForURL('**/guide.html');
  await p.goto(origin+'guide.html?topic=mood');await p.locator('#mcGuideAnswer').waitFor({state:'visible'});
  assert((await p.locator('#mcGuideAnswer').innerText()).trim().length>20,'prepared answer present');
  assert.equal(calls.length,0,'guide must not auto-send requests');
  assert.equal(await p.locator('#mcGuidePathways button').count(),4);assert.equal(await p.locator('.mc-guide-layout').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),width>700?2:1,'responsive guide columns');assert(await p.locator('#mcGuidePathways button').first().evaluate(e=>e.getBoundingClientRect().height>=44),'pathway touch target');
  assert.equal(await p.locator('#mcGuideTopics button').count(),6);
  assert.equal(await p.locator('#mcGuideUrgent').getAttribute('href'),'suicide-support.html');
  for(const [id,href] of [['everyday-plan','daily-life.html'],['screening-choice','assessment-centre.html'],['visit-prep','clinical-assessment-guide.html'],['support-options','resources.html']]){
    const button=p.locator('#mcGuidePathways [data-guide-topic="'+id+'"]');await button.click();
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('#mcGuideLink').getAttribute('href'),href);
    assert.equal(await p.locator('#mcGuideQuestion').evaluate(e=>e===document.activeElement),true);
    assert.equal(calls.length,0);
  }
  await p.locator('#mcGuideAI').click();await p.locator('#mcGuideAIAnswer').waitFor({state:'visible'});
  assert.deepEqual(calls.map(JSON.parse),[{question:'support-options',language:'en',adult:true}]);
  assert(!JSON.stringify(calls).includes('PRIVATE-SYNTHETIC-TEST'));
  await p.locator('#mcGuideAI').click();assert.equal(calls.length,1);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.goto(origin+'guide.html?topic=visit-prep');await p.locator('#mcGuideAnswer').waitFor({state:'visible'});
  assert.equal(await p.locator('#mcGuideLink').getAttribute('href'),'clinical-assessment-guide.html');
  assert.equal(calls.length,1);

  await p.goto(origin+'index.html');
  const guideEntry=p.locator('.mc-ai-guide-entry');
  const welcomeGuide=p.locator('#mcWelcomeGuideLink');
  assert.equal(await welcomeGuide.getAttribute('href'),'guide.html','existing welcome has an additional Guide entry');
  assert.equal(await p.locator('#mcHomeGuideLink').getAttribute('href'),'guide.html','dashboard offers the same Guide');
  assert.equal(await p.locator('#mcLaunchIntro').count(),1,'the original entrance still exists');
  assert.equal(await guideEntry.getAttribute('href'),'guide.html','Guide link targets dedicated page');
  await p.goto(new URL(await guideEntry.getAttribute('href'),p.url()).href);
  await p.locator('#mcGuideAnswer').waitFor({state:'visible'});
  await p.getByRole('link',{name:'AI roadmap',exact:true}).click();await p.waitForURL('**/mindcheck-ai.html');
  assert.equal(await p.locator('.phase').count(),3);
  await p.getByRole('link',{name:'Explore the guide',exact:true}).click();await p.waitForURL('**/guide.html');
  await p.locator('#mcGuideAnswer').waitFor({state:'visible'});
  await p.goto(origin+'index.html?section=moodSection');await p.waitForURL('**/daily-life.html');
  assert(await p.getByText('My Buddy',{exact:true}).first().isVisible(),'mood entry opens My Buddy');
  assert.equal(calls.length,1,'navigation must not send wellbeing data');
  assert.deepEqual(errors,[]);await c.close();console.log('PASS guide '+width+': age gate, prepared answer, no automatic AI requests, My Buddy route');
 }
}finally{await browser?.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
