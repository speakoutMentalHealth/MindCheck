import {audit} from './accessibility.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
try{
 for(const width of [320,390,1366]){
  const p=await b.newPage({viewport:{width,height:844},serviceWorkers:'block'})
  const site='https://local.test'
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  await p.route('**/*',async r=>{
   const u=new URL(r.request().url())
   if(u.origin!==site)return r.abort()
   const file=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname
   if(!/^\/[a-zA-Z0-9_./-]+$/.test(file))return r.abort()
   try{
    const path=new URL('../..'+file,import.meta.url)
    const body=await readFile(path)
    await r.fulfill({body,contentType:({'mjs':'text/javascript','js':'text/javascript','html':'text/html','css':'text/css','png':'image/png'})[file.split('.').pop()]||'application/octet-stream'})
   }catch{await r.abort()}
  })
  await p.goto(site+'/screening/')
  await p.waitForURL('**/age-entry.html?next=private-screening')
  const skip=p.getByText('Skip intro',{exact:true})
  if(await skip.isVisible())await skip.click()
  await p.locator('[data-choice=adult]').click()
  await p.locator('#birthdate').fill('1990-01-01')
  await p.getByText('Continue',{exact:true}).click()
  await p.waitForURL('**/screening/')
  await p.locator('#phq').waitFor()
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.goto(site+'/index.html')
  await p.locator('.mc-primary-action').click()
  await p.locator('#mcOpenJourney').click()
  await p.locator('.mc-plan select').selectOption({index:1})
  await p.locator('[data-save]').check()
  await p.locator('[data-done]').check()
  await p.reload()
  await p.locator('[data-done]').waitFor({state:'attached'})
  assert(await p.locator('[data-done]').isChecked())
  await p.goto(site+'/assessment-centre.html')
  await p.locator('a[href="screening/"]').click()
  await p.locator('#phq').waitFor()
  await audit(p,'Private tools '+width)
  const requests=[]
  p.on('request',r=>requests.push(r.url()))
  for(const [id,max,total] of [['phq',3,27],['gad',3,21],['who',5,25],['pss',4,24],['phq4',3,12],['k6',4,24]]){
   await p.locator('#'+id).click()
   if(['who','pss'].includes(id)){
    assert.equal(await p.locator('fieldset').count(),0)
    assert(await p.getByText('Open original questionnaire ↗',{exact:true}).isVisible())
    if(id==='pss')assert((await p.getByText('Open original questionnaire ↗',{exact:true}).getAttribute('href')).endsWith('/pss.html'))
    await audit(p,'Companion intro '+id+' '+width)
    await p.locator('#completed').click()
   } else {assert(!((await p.locator('fieldset').first().innerText()).includes('completed form')))}
   if(id==='phq')await audit(p,'Self-check '+width)
   await p.locator('#show').click()
   assert(await p.locator('#result').isHidden())
   if(id==='phq'){
    await p.locator('input[name=q8][value="1"]').check()
    assert(await p.locator('#support').isVisible())
    await p.click('#continueCheck')
    await p.locator('input[name=q8][value="0"]').check()
    assert(await p.locator('#support').isHidden())
    assert.equal(await p.locator('progress').getAttribute('value'),'1')
   }
   await p.evaluate(n=>document.querySelectorAll('fieldset').forEach(f=>f.querySelector('input[value="'+n+'"]').click()),max)
   await p.locator('#show').click()
   assert((await p.locator('#result').innerText()).includes('· '+total+' /'))
   assert.equal(await p.locator('#result a[href="tel:+2348118103510"]').count(),1)
   if(id==='phq4')assert((await p.locator('#result').innerText()).includes('Anxiety subscore: 6/6'))
   if(id==='k6')assert((await p.locator('#result').innerText()).includes('cannot establish a condition'))
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   if(id==='phq'){
    await p.click('#continueCheck')
    assert(await p.locator('#result').evaluate(el=>el===document.activeElement))
   }
   await p.locator('input[name=q0][value="0"]').check()
   assert(await p.locator('#result').isHidden())
   await p.locator('#finish').click()
   assert.equal(await p.locator('input').count(),0)
  }
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  await p.goto(site+'/care/')
  assert(await p.locator('a[href="tel:+2349033126900"]').count())
  assert(await p.locator('a[href="tel:+2348118103510"]').count())
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await audit(p,'Personal calendar '+width)
  await p.click('#save')
  assert.match(await p.innerText('#status'),/future/)
  await p.fill('#when','2098-01-01T12:00')
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#save')])
  const ics=await readFile(await file.path(),'utf8')
  assert.match(ics,/SUMMARY:Personal reminder/)
  assert(!ics.includes('RRULE'))
  await p.selectOption('#series','4')
  const [weekly]=await Promise.all([p.waitForEvent('download'),p.click('#save')])
  const repeat=await readFile(await weekly.path(),'utf8')
  assert(repeat.includes('RRULE:FREQ=WEEKLY;COUNT=4'))
  assert(repeat.includes('TRIGGER:-PT15M'))
  assert.doesNotMatch(ics,/mindcheck|nagari|234903/i)
  assert.deepEqual(errors,[])
  if(width===390){
   await p.evaluate(()=>sessionStorage.clear())
   await p.goto(site+'/screening/')
   await p.waitForURL('**/age-entry.html?next=private-screening')
   if(await skip.isVisible())await skip.click()
   await p.locator('[data-choice=adult]').click()
   await p.locator('#birthdate').fill((new Date().getFullYear()-14)+'-01-01')
   await p.getByText('Continue',{exact:true}).click()
   await p.waitForURL('**/youth.html*')
   assert.equal(await p.locator('#phq').count(),0)
  }
  await p.close()
  console.log('Local screening checks passed at width',width)
 }
}finally{await b.close()}
