// Optional local routine. No scores, free text, identity or clinical information.
(()=>{
 const container=document.querySelector('#mcJourney .mc-journey-stats')
 if(!container)return
 const texts={
 en:['My daily plan','Take a quiet pause','Check in with myself','Connect with someone','Remember on this device','Clear plan','Done today'],
 fr:['Mon programme quotidien','Faire une pause','Faire le point','Contacter un proche','Enregistrer sur cet appareil','Effacer','Fait aujourd’hui'],
 ha:['Tsarin yau','Huta na ɗan lokaci','Duba yadda nake ji','Tuntuɓi wani','Ajiye a wannan na’ura','Goge shiri','An gama yau'],
 ig:['Atụmatụ m taa','Zuo ike obere oge','Lelee mmetụta m','Kpọtụrụ mmadụ','Chekwaa na ngwaọrụ a','Hichapụ atụmatụ','Emechara taa'],
 yo:['Ètò mi fún òní','Sinmi díẹ̀','Ṣàyẹ̀wò bí mo ṣe ń rí lára','Bá ẹnìkan sọ̀rọ̀','Fipamọ́ sí ẹ̀rọ yìí','Pa ètò rẹ́','Ti ṣe lónìí'],
 pcm:['My plan for today','Rest small','Check how I dey feel','Talk to somebody','Remember for this device','Clear plan','Done today']}
 const key='mindcheck.routine.v1',day=()=>new Date().toLocaleDateString('en-CA')
 const card=document.createElement('section')
 card.className='mc-plan'
 container.after(card)
 let remember=false,selected=0,finished=''
 try{
  const v=JSON.parse(localStorage.getItem(key))
  if(v&&[0,1,2].includes(v.selected)){selected=v.selected;remember=true;finished=v.finished===day()?day():''}
 }catch{}
 function save(){
  try{
   if(remember)localStorage.setItem(key,JSON.stringify({selected,finished}))
   else localStorage.removeItem(key)
  }catch{remember=false;card.querySelector('[data-save]').checked=false;card.querySelector('[role=status]').textContent='Device storage unavailable.'}
 }
 function draw(){
  const t=texts[document.documentElement.lang]||texts.en
  card.innerHTML=`<label>${t[0]}<select aria-label="${t[0]}">${t.slice(1,4).map((s,i)=>`<option ${i===selected?'selected':''}>${s}</option>`).join('')}</select></label><label><input data-done type="checkbox" ${finished===day()?'checked':''}>${t[6]}</label><label><input type="checkbox" data-save ${remember?'checked':''}>${t[4]}</label><button type="button">${t[5]}</button><p role="status"></p>`
 }
 card.onchange=e=>{
  const el=e.target
  if(el.matches('select')){selected=el.selectedIndex;finished='';card.querySelector('[data-done]').checked=false}
  if(el.matches('[data-done]'))finished=el.checked?day():''
  if(el.matches('[data-save]'))remember=el.checked
  save()
 }
 card.onclick=e=>{if(e.target.matches('button')){selected=0;finished='';remember=false;draw();save();card.querySelector('select').focus()}}
 draw()
 window.addEventListener('mindcheck:languagechange',draw)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&finished&&finished!==day()){finished='';draw()}})
})()
