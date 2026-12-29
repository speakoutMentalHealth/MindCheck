import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const source=await readFile(new URL('./node_modules/axe-core/axe.min.js',import.meta.url),'utf8')
export async function audit(page,label){
 await page.evaluate(source)
 const issues=await page.evaluate(async()=>{
  const result=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})
  return result.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>[v.id,v.nodes.slice(0,4).map(n=>[n.target,n.failureSummary])])
 })
 console.log('Accessibility',label,JSON.stringify(issues))
 if(issues.length)process.exitCode=1
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' overflow')
}
