// Run with Playwright and Chromium installed on a test machine. No real network or data.
import {chromium} from 'playwright'
import {service} from './service.mjs'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
const origin='http://127.0.0.1:8920',base=origin+'/outreach/'
const api=service(':memory:',randomBytes(32),origin)
const org=api.addOrg('Test NGO'),owner=api.grant(org,'manager'),clinician=api.grant(org,'clinician')
api.db.exec('UPDATE orgs SET clinical=1')
await new Promise(resolve=>api.server.listen(8920,'127.0.0.1',resolve))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
try{
 const p=await browser.newPage({viewport:{width:390,height:844}})
 await p.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
 const click=name=>p.getByRole('button',{name,exact:true}).first().click()
 const login=async key=>{await p.goto(base);await p.getByLabel('Access key').fill(key);await click('Open workspace')}
 await login(owner)
 await click('＋ New event')
 for(const [name,value] of Object.entries({title:'Fictional day',day:'2027-03-12',target:'80',venue:'Example hall'}))await p.locator('[name='+name+']').fill(value)
 await click('Save event');await click('Open event');await click('Link & QR')
 const link=await p.locator('dialog a').getAttribute('href')
 assert(link.startsWith(base+'#event='))
 await p.locator('canvas').waitFor()
 await click('Close')
 const q=await browser.newPage({viewport:{width:1366,height:844}})
 await q.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
 await q.goto(link);await q.getByRole('checkbox').check()
 await q.getByRole('button',{name:'Check in',exact:true}).click()
 await q.getByText('Check-in recorded.',{exact:false}).waitFor()
 await q.getByText('Review callback consent').click()
 await q.getByLabel('Telephone').fill('00000000000')
 await q.locator('dialog input[type=checkbox]').check()
 await q.getByText('Request callback',{exact:true}).click()
 await q.getByText('Request received').waitFor()
 const receipt=await q.locator('dialog strong').innerText()
 await click('Sign out');await login(clinician)
 await click('Referrals');await click('Review request');await click('Reveal callback number')
 await p.getByText('00000000000').waitFor();await click('Save update')
 await p.locator('main').getByText('Contacted',{exact:true}).waitFor()
 await q.locator('dialog button').click()
 await q.getByText('Withdraw a request').click()
 await q.getByLabel('Withdrawal code').fill(receipt)
 await q.getByText('Remove my request').click()
 await q.getByText('Withdrawal processed').waitFor()
 assert.equal(api.route('dashboard',{},clinician).cases.length,0)
 assert.equal(api.route('dashboard',{},owner).events[0].visits,1)
 console.log('Passed manager, participant, clinician and withdrawal journeys')
}finally{await browser.close();api.server.close();api.db.close()}
