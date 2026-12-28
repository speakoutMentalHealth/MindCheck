import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
try{
 for(const width of [375,1366]){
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
  await p.waitForURL('**/age-entry.html')
  const skip=p.getByText('Skip intro',{exact:true})
  if(await skip.isVisible())await skip.click()
  await p.locator('[data-choice=adult]').click()
  await p.locator('#birthdate').fill('1990-01-01')
  await p.getByText('Continue',{exact:true}).click()
  await p.waitForURL('**/index.html*')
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
  const requests=[]
  p.on('request',r=>requests.push(r.url()))
  for(const [id,max,total] of [['phq',3,27],['gad',3,21],['who',5,25],['pss',4,24]]){
   await p.locator('#'+id).click()
   await p.locator('#show').click()
   assert(await p.locator('#result').isHidden())
   if(id==='phq'){
    await p.locator('input[name=q8][value="1"]').check()
    assert(await p.locator('#support').isVisible())
   }
   await p.evaluate(n=>document.querySelectorAll('fieldset').forEach(f=>f.querySelectorAll('input')[n].click()),max)
   await p.locator('#show').click()
   assert((await p.locator('#result').innerText()).includes('· '+total+' /'))
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await p.locator('#finish').click()
   assert.equal(await p.locator('input').count(),0)
  }
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  await p.goto(site+'/care/')
  assert(await p.locator('a[href="tel:+2349033126900"]').count())
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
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
  await p.close()
  console.log('Local screening checks passed at width',width)
 }
}finally{await b.close()}
