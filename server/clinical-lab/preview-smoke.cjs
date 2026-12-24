const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const {createPreviewServer}=await import('./preview.mjs');
 const server=createPreviewServer();
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!r.url().startsWith(base+'/'))external.push(r.url());});
  await page.goto(base);
  await page.getByText('Ready to rehearse with fictional information.').waitFor();
  await page.getByText('fixture-v1',{exact:true}).waitFor();
  for(const width of [320,390,1280]){
   await page.setViewportSize({width,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow at '+width);
  }
  async function click(label){await Promise.all([page.waitForResponse(r=>r.url()===base+'/api/action'&&r.status()===200),page.getByRole('button',{name:label,exact:true}).click()]);}
  await click('Professional');await page.getByText('No assessment is visible without participant consent and submission.').waitFor();
  await click('Participant');await click('Grant review consent');await click('Send for review');
  await click('Professional');await click('Check draft against source');await click('Confirm fictional review');await click('Prepare fictional handoff');
  assert.ok(await page.getByRole('button',{name:'Rehearse handoff',exact:true}).isDisabled());
  await click('Participant');await click('Grant handoff consent');await click('Professional');await click('Rehearse handoff');await click('Rehearse follow-up');
  await page.getByText('Fictional handoff rehearsed · Fictional follow-up rehearsed',{exact:true}).waitFor();
  await click('Participant');await click('Withdraw review consent');await click('Professional');await page.getByText('No assessment is visible without participant consent and submission.').waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('Fictional workflow browser smoke: consent, review, handoff, follow-up, revocation, three responsive widths and zero external requests passed.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
