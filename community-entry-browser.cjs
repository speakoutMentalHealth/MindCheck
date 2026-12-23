/* Isolated browser acceptance: only synthetic DOBs and fixture destination pages. */
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname;
const targets=new Set(['/index.html','/youth.html','/assessment-centre.html','/daily-life.html','/guide.html','/report.html']);
const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  res.setHeader('Cache-Control','no-store');
  if(targets.has(u.pathname)){res.setHeader('Content-Type','text/html');res.end('<h1>Synthetic destination</h1>');return;}
  const relative=decodeURIComponent(u.pathname).replace(/^\//,'');
  const file=path.resolve(root,relative);if(!file.startsWith(root+path.sep)){res.writeHead(404);res.end();return;}
  const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.mjs':'application/javascript','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));
 }catch{res.writeHead(404);res.end();}
});
(async()=>{
 let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const dob=age=>String(new Date().getFullYear()-age)+'-01-01';
  async function journey({entry,age,choice='adult',target,failStorage=false}){
   const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
   try{
    await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    if(failStorage)await ctx.addInitScript(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='mc-age-entry-band')throw new Error('Synthetic disabled storage');return set.call(this,key,value);};});
    const page=await ctx.newPage();
    await page.goto(origin+'/age-entry.html'+entry,{waitUntil:'domcontentloaded'});
    await page.locator('[data-choice="'+choice+'"]').click({timeout:25000});
    await page.locator('#birthdate').fill(dob(age));await page.locator('#continue').click();
    if(failStorage){await page.waitForFunction(()=>document.getElementById('message')?.textContent.includes('cannot save'));assert.match(page.url(),/age-entry\.html/);return;}
    await page.waitForURL(origin+target,{timeout:15000});
    const markers=await page.evaluate(()=>({band:sessionStorage.getItem('mc-age-entry-band'),adult:sessionStorage.getItem('mc-age-entry-adult'),group:sessionStorage.getItem('mc-age-entry-youth-group')}));
    assert.equal(markers.band,age>=18?'adult':'youth');assert.equal(markers.adult,age>=18?'1':'0');
    assert.equal(markers.group,age>=18?'':age<13?'child':'teen');
    assert(!page.url().includes(dob(age)));
   }finally{await ctx.close();}
  }
  await journey({entry:'?entry=assessments',age:25,target:'/assessment-centre.html'});
  await journey({entry:'?entry=checkin',age:25,target:'/index.html?section=moodSection'});
  await journey({entry:'?entry=guide',age:10,target:'/youth.html'});
  await journey({entry:'?entry=report',age:15,target:'/youth.html'});
  await journey({entry:'?entry=guide',age:25,choice:'youth',target:'/guide.html'});
  await journey({entry:'?entry=https%3A%2F%2Fevil.example',age:25,target:'/index.html'});
  await journey({entry:'?entry=guide',age:25,failStorage:true});
  console.log('Seven synthetic browser age-entry journeys passed.');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exitCode=1;});
