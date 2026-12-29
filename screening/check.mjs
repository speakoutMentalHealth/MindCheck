import {score,rules} from './score.mjs'
import {items} from './questions.mjs'
const $=s=>document.querySelector(s),screen=$('#screen'),support=$('#support')
function allowed(){try{return sessionStorage.getItem('mc-age-entry-band')==='adult'&&sessionStorage.getItem('mc-age-entry-adult')==='1'}catch{return false}}
const choices={who:['At no time','Some of the time','Less than half the time','More than half the time','Most of the time','All of the time'],k6:['All of the time','Most of the time','Some of the time','A little of the time','None of the time'],pss:['Never','Almost never','Sometimes','Fairly often','Very often']}
const companion={who:{form:'https://cdn.who.int/media/docs/default-source/mental-health/who-5_english-original4da539d6ed4b49389e3afe47cda2326a.pdf',scoring:'https://www.who.int/publications/m/item/who-ucn-msd-mhe-2024.01'},pss:{form:'https://www.cmu.edu/dietrich/psychology/stress-immunity-disease-lab/scales/html/pss.html',scoring:'https://www.cmu.edu/dietrich/psychology/stress-immunity-disease-lab/scales/html/pssscoring.html'}}
const links={phq4:'https://pubmed.ncbi.nlm.nih.gov/19996233/',k6:'https://rckessler.scholars.harvard.edu/k10-and-k6-scales'}
const attribution={phq4:'PHQ-4: Kroenke, Spitzer, Williams & Löwe (2009).',k6:'K6: © Ronald C. Kessler, PhD, 2003. Kessler et al., Archives of General Psychiatry (2003), 60:184–189.'}
let current=''
function reset(){
 screen.replaceChildren();screen.hidden=true;support.hidden=true;current=''
 document.querySelectorAll('#tools button').forEach(b=>b.setAttribute('aria-pressed','false'))
}
function select(k,confirmed=false){
 reset();current=k
 const r=rules[k],options=choices[k]||['Not at all','Several days','More than half the days','Nearly every day']
 $('#'+k).setAttribute('aria-pressed','true')
 const head=`<div class="check-head"><div><span class="mode-label">${companion[k]?'Score companion':'Private self-check'}</span><h2 tabindex="-1">${r.name} · ${r.title}</h2></div><button class="ghost" id="clear">Clear & exit</button></div><p class="sub">${r.period} · ${r.count} items</p>`
 if(companion[k]&&!confirmed){
  screen.innerHTML=`${head}<div class="companion-intro"><h3>Read and complete the original form first</h3><p>This tool calculates a score from a completed, authorised questionnaire. We don't display the instrument questions here. Please don't guess or answer without the original form.</p><ol><li><a class="btn wide" href="${companion[k].form}" target="_blank" rel="noopener noreferrer">Open original questionnaire ↗</a><p class="sub">Opens the publisher's site in a new tab. MindCheck sends no responses.</p></li><li><button id="completed" class="ghost wide">I already completed the form</button></li></ol><p><a href="${companion[k].scoring}" target="_blank" rel="noopener noreferrer">Publisher's scoring reference ↗</a></p></div>`
  screen.hidden=false;$('#clear').onclick=()=>{reset();$('#'+k).focus()};$('#completed').onclick=()=>select(k,true)
  screen.querySelector('h2').focus();screen.scrollIntoView({block:'start'});return
 }
 screen.innerHTML=`${head}${companion[k]?`<p>Transfer each original response in order from your completed form. <a href="${companion[k].form}" target="_blank" rel="noopener noreferrer">View original form ↗</a></p>`:k==='k6'?'<p>During the past 30 days, about how often did you feel…</p>':'<p>Over the last two weeks, how often have you been bothered by these problems?</p>'}${attribution[k]?`<p class="sub">${attribution[k]} <a href="${links[k]}" target="_blank" rel="noopener noreferrer">Source ↗</a></p>`:''}
 <div class="progress"><span id="progress" role="status"></span><progress aria-label="Questions answered" value="0" max="${r.count}"></progress></div><div id="questions">${Array.from({length:r.count},(_,i)=>`<fieldset><legend>${i+1}. ${items[k]?.[i]||'Item on your completed '+r.name+' form'}</legend><div class="choices">${options.map((v,n)=>`<label><input type="radio" autocomplete="off" name="q${i}" value="${k==='k6'?4-n:n}">${v}</label>`).join('')}</div></fieldset>`).join('')}</div>
 <p id="missing" role="alert"></p><button id="show" class="wide">See my result</button><div id="result" hidden tabindex="-1"></div><button id="finish" class="ghost wide">Clear answers</button>`
 screen.hidden=false
 const clear=()=>{reset();$('#'+k).focus()}
 $('#finish').onclick=$('#clear').onclick=clear
 const values=()=>Array.from(screen.querySelectorAll('fieldset'),f=>f.querySelector(':checked')?.value)
 const update=()=>{
  const v=values()
  const count=v.filter(x=>x!==undefined).length
  $('#progress').textContent=count+' of '+r.count+' answered'
  $('progress').value=count
  $('#missing').textContent=''
  $('#result').replaceChildren();$('#result').hidden=true
  if(k==='phq'&&v[8]==='0')support.hidden=true
  if(k==='phq'&&Number(v[8])>0&&support.hidden){support.hidden=false;support.focus();support.scrollIntoView({block:'center'})}
 }
 $('#questions').onchange=update;update()
 $('#show').onclick=()=>{
  const v=values(),missing=v.indexOf(undefined)
  if(missing>=0){$('#missing').textContent='Please complete item '+(missing+1)+' or clear your answers.';const f=screen.querySelectorAll('fieldset')[missing];f.querySelector('input').focus();f.scrollIntoView({block:'center'});return}
  const result=score(k,v.map(Number)),out=$('#result')
  out.innerHTML=`<h2>${r.name} · ${result.total} / ${r.count*r.max}${result.percent===null?'':' · '+result.percent+'%'}</h2><p>${result.label}</p>${result.subscales?`<p>Anxiety subscore: ${result.subscales.anxiety}/6 · Mood subscore: ${result.subscales.depression}/6. A subscore of 3 or above suggests further assessment may be helpful.</p>`:''}<p>This is a screening result. A professional can help you interpret it in context.</p><p><a href="tel:+2348118103510">Call SpeakOut for non-emergency consultation &amp; referral enquiries</a></p><p><a href="../care/">Choose a provider or plan a follow-up</a></p><a href="../suicide-support.html">Support and safety resources</a>`
  out.hidden=false;if(result.attention)support.hidden=false;const target=result.attention?support:out;target.focus();target.scrollIntoView({block:'center'})
 }
 screen.querySelector('h2').focus();screen.scrollIntoView({block:'start'})
}
$('#continueCheck').onclick=()=>{
 const target=$('#result')&&!$('#result').hidden?$('#result'):screen.querySelector('input[name=q8]:checked')
 target?.focus()
 target?.scrollIntoView({block:'center'})
}
function start(){
 if(!allowed()){location.replace('../age-entry.html?next=private-screening');return}
 reset();$('#tools').innerHTML=['phq4','phq','gad','k6','who','pss'].map(key=>[key,rules[key]]).map(([k,r])=>`<button id="${k}" aria-pressed="false"><strong>${r.title}</strong><span>${r.name}</span><small>${r.count} items · ${companion[k]?'Needs original form':'Questions included'}</small></button>`).join('')
 $('#content').hidden=false
 for(const b of $('#tools').children)b.onclick=()=>{if(current&&screen.querySelector(':checked')&&!confirm('Clear these answers and start again?'))return;select(b.id)}
}
window.addEventListener('pagehide',()=>{reset();$('#content').hidden=true})
window.addEventListener('pageshow',e=>{if(e.persisted)start()})
start()
