'use strict'
const $=s=>document.querySelector(s),root=$('#app'),dialog=$('#modal')
const live=!!$('meta[name="outreach-service"]'),home='https://mindcheck.speakoutmentalhealth.org/'
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const today=()=>new Date().toISOString().slice(0,10)
const fmt=d=>new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
const mark='<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="16" fill="#c6f5d4"/><path fill="none" stroke="#093e35" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M24 37C3 23 12 9 24 17C36 9 45 23 24 37ZM10 25h9l3-5 4 10 3-5h9"/></svg>'
const brand='<div class="brand">'+mark+'<div>MindCheck<small>OUTREACH</small></div></div>'
const paths={Alerts:'M3 5h18v14H3zM3 5l9 8 9-8',Partners:'M3 21V7l9-4 9 4v14zM10 21v-8h4v8',Activity:'M2 12h6l3-9 4 18 2-9h5',Training:'M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3zM12 7v14',Overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',Events:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',Referrals:'M4 12h5l2-6 3 12 2-6h5M3 3h18v18H3z',Reports:'M4 20V10M11 20V4M18 20v-7M2 21h20',Organisation:'M3 21h18M5 21V6l7-3 7 3v15M9 10h1m4 0h1M9 14h1m4 0h1M11 21v-3h2v3'}
const icon=k=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const illustration=`<svg class="art" viewBox="0 0 360 260" aria-hidden="true"><circle cx="184" cy="130" r="115" fill="#287b63"/><g fill="none" stroke="#83cdae" opacity=".55"><circle cx="184" cy="130" r="90"/><circle cx="184" cy="130" r="135"/><path d="M0 155Q88 68 180 146T380 117M0 177Q88 90 180 168T380 139"/></g><g transform="translate(12 0)"><path fill="#ffbc7e" d="M43 226v-30a48 48 0 0 1 96 0v30Z"/><circle fill="#9b5139" cx="91" cy="117" r="29"/><path fill="#0b352d" d="M61 116q-4-39 31-39t29 39q-24 0-38-15-6 13-22 15"/><path fill="#91dfb1" d="M200 228v-36a47 47 0 0 1 94 0v36Z"/><circle fill="#713e32" cx="248" cy="112" r="30"/><path fill="#122f28" d="M218 120q-15-36 12-38 18-23 38-1 22 6 10 36l-14-19q-26 10-42 3Z"/><path fill="#fff6d8" d="M110 246v-46a58 58 0 0 1 116 0v46Z"/><circle fill="#bc6f46" cx="168" cy="108" r="34"/><path fill="#f3a865" d="M134 117q-17-47 20-53-6-32 23-29 21 2 16 29 22 13 9 51-5-15-13-26-26 15-55 13Z"/><path d="M167 207q-30-20-12-29 8-3 12 5 9-13 18-1 5 12-18 25" fill="#258565"/></g></svg>`
const button=(act,label,cls='ghost',id='')=>`<button type="button" class="${cls}" data-act="${act}" data-id="${esc(id)}">${label}</button>`
let data=null,token='',view='Overview',chosen='',timer,toastTimer,busy=false
const manager=()=>data.role==='manager'
const clinical=()=>data.role==='clinician'&&data.org.clinical
const logo=o=>o.logo?`<img alt="Organisation logo" class="logoImg" src="${esc(o.logo)}">`:''
function tell(msg){$('#notice').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#notice').textContent='',4500)}
function modal(title,body){
 dialog.innerHTML=`<div class="bar"><h2 id="dialogTitle">${title}</h2>${button('close','Close')}</div>${body}`
 if(!dialog.open)dialog.showModal()
}
dialog.onclose=()=>{dialog.replaceChildren();clearTimeout(timer)}
function fail(e){const el=dialog.open?dialog.querySelector('.error'):$('.error');if(el)el.textContent=e.message;else tell(e.message)}
async function api(path,body={},credential=token){
 if(!live)throw Error('Open the organisation workspace to continue.')
 const generation=session
 const headers={'Content-Type':'application/json'}
 if(credential)headers.Authorization='Bearer '+credential
 const r=await fetch('/outreach/api/'+path,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(12000)})
 if(generation!==session)throw Error('This session has ended.')
 if(r.status===403&&['application-status','cancel-application'].includes(path))throw Error('Check the original application key. Tracking ends 30 days after submission.')
 if(r.status===409&&path==='cancel-application')throw Error('The application has already been reviewed. Check its status again.')
 if(r.status===401){logout();throw Error('Access unavailable. Check your key or sign in again. Pending applications need approval.')}
 if(r.status===429)throw Error('Too many requests. Please wait before trying again.')
 if(r.status===503)throw Error('Registration awaits administrator activation. Please contact SpeakOut.')
 if(!r.ok)throw Error(r.status===404?'This event is closed or unavailable.':'Could not complete this request. Check access and try again.')
 const value=await r.json()
 if(generation!==session)throw Error('This session has ended.')
 return value
}
const adminOrigin='https://speakoutmentalhealth.org'
let authPopup=null,lastSync=0,session=0
window.addEventListener('message',event=>{
 if(!live||location.hostname!=='mindcheck-outreach.speakout-platform-api.workers.dev'||!authPopup||event.origin!==adminOrigin||event.source!==authPopup||event.data?.type!=='speakout-outreach-auth'||typeof event.data.token!=='string'||!$('#login'))return
 authPopup=null
 perform(async()=>{token=event.data.token;active=Date.now();await refresh()})
})
function signIn(){
 root.innerHTML=`<main class="gateway" id="main">
 <header class="bar">${brand}<a class="backlink" href="${home}">← MindCheck</a></header>
 <div class="accessGrid"><section class="welcome">
 <div class="intro"><span class="eyebrow">Organisation workspace</span>
 <h1>Bring care to your community.</h1>
 <p>Plan an outreach, invite people with a QR code and track attendance across your events.</p></div>
 ${illustration}
 <div class="footnote">SpeakOut Mental Health Outreach</div></section>
 <div class="accessPanel">
 <section class="accessForm"><h2>Organisation sign-in</h2><p>Use the private key issued to you by your organisation.</p>
 <form id="login" class="stack"><label for="accessKey">Access key</label><span class="secret"><input id="accessKey" type="password" name="key" required maxlength="120" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="none" placeholder="Enter your access key"><button type="button" data-act="reveal" aria-label="Show private key">Show</button></span><button>Open workspace</button><div role="alert" class="error"></div></form>
 <p>${button("track","Check application status")}</p></section><section class="join"><a href="#facilities">Hospital or health centre? Join here →</a><h3>New to Outreach?</h3><div id="availability" role="status">Checking availability…</div></section>
 ${location.hostname==='mindcheck-outreach.speakout-platform-api.workers.dev'?'<div class="owner">'+button('google','Administrator sign-in','ghost')+'</div>':''}
 </div></div>
 <footer class="bar"><small>Keep your access key private.</small><a href="mailto:speaaakout@gmail.com?subject=Outreach%20partnership">Contact SpeakOut ↗</a></footer></main>`
 const slot=$('#availability')
 api('status').then(state=>{
 if(!slot.isConnected)return
 slot.innerHTML=state.applications?'<p>Apply with your organisation’s public details. Professional and Enterprise plans require a quote and manual approval.</p>'+button('apply','Apply for access','light'):'<p>Applications are closed. Contact SpeakOut for partnership enquiries.</p>'
 }).catch(()=>{slot.innerHTML='<p>Could not check availability. Check your connection and retry.</p>'+button('retry','Retry')})
}
function clearSession(){
 session++
 document.title=normalTitle
 clearTimeout(toastTimer)
 $('#notice').textContent=''
 lastSync=0
 authPopup=null;token='';data=null;view='Overview';chosen='';dialog.close();dialog.replaceChildren()
}
function logout(){clearSession();signIn()}
async function refresh(){if(live){const current=token;const fresh=await api('dashboard');if(current!==token)return;data=fresh;lastSync=Date.now()}render()}
const status=e=>`<span class="pill ${e.open?'':'amber'}">${e.open?'Open':'Closed'}</span>`
const total=()=>data.events.reduce((v,e)=>v+e.visits,0)
const eventBy=id=>data.events.find(e=>e.id===id)
function list(){
 return data.events.map(e=>`<div class="item"><div class="bar"><b>${esc(e.title)}</b>${status(e)}</div><small>${fmt(e.day)} · ${esc(e.venue)}</small><p>${e.visits} check-ins · Target ${e.target}</p><div class="row">${e.open?button('invite','Link & QR','light',e.id):''}${button('report','Report','ghost',e.id)}${manager()?button('toggle',e.open?'Close event':'Open event','ghost',e.id):''}</div></div>`).join('')||'<p>No events yet.</p>'
}
function overview(){
 if(data.role==='clinician')return clinicalHome()
 const e=data.events.find(e=>e.open)
 return `<div class="hero">${illustration}<p class="eyebrow">${e?'Open for check-in':'Plan your next event'}</p><h2>${e?esc(e.title):'Bring support closer.'}</h2><p>${e?fmt(e.day)+' · '+esc(e.venue):'Create an event and share a QR code with your community.'}</p><div class="row">${e?button('invite','View event QR ↗','light',e.id):button('nav','View events','light','Events')}${button('nav','View reports','ghost','Reports')}</div></div>
 <div class="stats">${[['Check-ins',total(),'All events'],['Open events',data.events.filter(e=>e.open).length,'Accepting visits'],['Events',data.events.length,'Open and closed']].map(([a,b,c])=>`<div class="card"><b>${a}</b><div class="num">${b}</div><small>${c}</small></div>`).join('')}</div>
 ${programme()}<div class="split"><div class="card"><h2>Programme activity</h2>${data.events.slice(0,4).map(x=>`<section><div class="bar"><b>${esc(x.title)}</b><small>${x.visits} / ${x.target}</small></div><progress aria-label="${esc(x.title)} attendance" max="${x.target}" value="${Math.min(x.target,x.visits)}"></progress></section>`).join('')||'No activity yet.'}</div>
 <div class="card"><h2>Before doors open</h2><p>Scan the event QR. Confirm who will handle requests for support and where to find urgent help.</p>${button('guide','Open field guide')}</div></div>`
}
function referrals(){
 const order=['Overdue','Due today','New request','Awaiting review','Scheduled','Closed']
 const sorted=[...data.cases].sort((a,b)=>order.indexOf(a.priority)-order.indexOf(b.priority)||a.due.localeCompare(b.due)||a.created-b.created)
 return `<section class="card"><h2>Clinical follow-up</h2><p>${'Only requests with callback consent appear here.'} This queue is not monitored for emergencies.</p><small>Dates use West Africa Time. No automatic calls are placed.</small>${sorted.map(c=>`<div class="item"><div class="bar"><strong>Case ${esc(c.id.slice(-6))}</strong><span class="pill">${esc(c.state)}</span></div><p><b>${esc(c.priority)}</b> · ${esc(eventBy(c.event)?.title)} ${c.due?' · Due '+fmt(c.due):''}</p>${c.state==='Closed'?'Contact removed':button('manage','Review request','light',c.id)}</div>`).join('')||'No callback requests.'}</section>`
}
function report(){
 const rows=chosen?[eventBy(chosen)].filter(Boolean):data.events
 return `<section class="card">${logo(data.org)}<p class="eyebrow">MindCheck Outreach · ${'Participation report'}</p><h2>${esc(data.org.name)}</h2><p>Prepared ${fmt(today())}</p><label class="noprint">Event<select id="scope"><option value="">All events</option>${data.events.map(e=>`<option ${chosen===e.id?'selected':''} value="${esc(e.id)}">${esc(e.title)}</option>`).join('')}</select></label>
 ${rows.map(e=>`<div class="item"><b>${esc(e.title)}</b><small>${fmt(e.day)} · ${esc(e.venue)}</small><p>${e.visits} check-ins · ${Math.round(100*e.visits/e.target)}% of target (${e.target})</p>${insight(e)}</div>`).join('')}
 <p class="sub">Check-ins count participating browser sessions. They cannot establish unique attendance, screening completion or clinical outcomes.</p><div class="row">${button('print','Print / Save PDF','')}${button('csv','Download CSV')}</div></section>`
}
function org(){
 return `<section class="card stack">${logo(data.org)}<h2>${esc(data.org.name)}</h2><p>${esc(data.org.tier)} edition · ${esc(data.role)}</p>${manager()?'<label>Partner logo · PNG or JPEG, up to 2 MB<input id="upload" type="file" accept="image/png,image/jpeg"></label>'+button('remove','Remove logo'):''}
 <p>Callback requests are ${data.org.clinical?'enabled':'disabled pending clinical approval'}.</p></section><section class="card"><h2>Programme options</h2><p><b>Community</b> · Humanitarian outreaches</p><p><b>Professional</b> · Institutional programmes</p><p><b>Enterprise</b> · Custom deployments</p><a href="mailto:speaaakout@gmail.com?subject=MindCheck%20Outreach">Discuss a partnership ↗</a></section>`
}
const normalTitle=document.title
function render(){
 if(!data)return
 if(data.role==='administrator')document.title='('+data.applications.filter(a=>a.stage==='Pending').length+') MindCheck reviews'
 const pages=data.role==='administrator'?{Overview:adminHome,Partners:directory,Activity:operations,Alerts:alerts}:{Overview:overview,Events:()=>'<section class="card"><h2>Events</h2>'+list()+'</section>',...(clinical()?{Referrals:referrals}:{}),...(data.role==='clinician'?{Training:training}:{}),Reports:report,Organisation:org}
 if(!pages[view])view='Overview'
 root.innerHTML=`<div class="layout"><aside>${brand}<nav aria-label="Organisation">${Object.keys(pages).map(k=>`<button data-act="nav" data-id="${k}" ${view===k?'aria-current="page"':''}>${icon(k)}${k}</button>`).join('')}</nav><div class="sidebarBottom">${button('guide','Offline field guide','light')}<a href="${home}">← Back to MindCheck</a></div></aside>
 <main id="main" tabindex="-1"><div class="bar top"><div class="row">${logo(data.org)}<b>${esc(data.org.name)}</b></div><div class="row"><span class="pill">${esc(data.role)}</span>${button('logout','Sign out')}</div></div>
 <div class="bar"><h1>${view==='Overview'?(data.role==='administrator'?'Super Admin Control Centre':data.role==='clinician'?'Clinical dashboard':'Outreach overview'):view}</h1>${manager()&&['Events','Overview'].includes(view)?button('new','＋ New event',''):''}</div>
 ${pages[view]()}<section class="bar"><small id="syncTime">${syncLabel()}</small>${button('sync','Refresh now')}<a href="${home}">MindCheck ↗</a></section><div class="error" role="alert"></div></main></div>`
}
const input=(label,name,type='text',extra='')=>`<label>${label}<input required type="${type}" name="${name}" ${extra}></label>`
function form(id,fields,action){return `<form class="stack" id="${id}">${fields}<div role="alert" class="error"></div><button>${action}</button></form>`}
function guide(){modal('Outreach field guide',`<p>Save a printed copy before travelling. Keep this checklist free of participant details.</p><ol><li>Confirm the venue, accessible seating, private spaces and an on-site support lead.</li><li>Check referral contacts, safeguarding arrangements and urgent support before admitting participants.</li><li>Explain voluntary check-in. Offer an alternative for people without phones.</li><li>If connectivity fails, offer education and in-person support. Count attendance on paper without names. No callbacks or answers are queued offline.</li><li>Close the event, reconcile counts separately and review outstanding requests with the clinical lead.</li></ol>${button('field','Save offline guide','')}`)}
function download(text,name,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
function invite(e){
 const url=location.origin+location.pathname+'#event='+e.id
 modal('Participant invitation',`<div class="center">${logo(data.org)}<p>${esc(data.org.name)} · MindCheck</p><h2>${esc(e.title)}</h2><p>${esc(e.venue)} · ${fmt(e.day)}</p><canvas class="qr" aria-label="Event QR code"></canvas><a href="${esc(url)}" target="_blank" rel="noopener">Open participant view ↗</a><section class="row">${button('copy','Copy link','')}${button('png','Save QR')}${button('print','Print')}</section></div>`)
 const matrix=makeQR(url),c=$('canvas'),ctx=c.getContext('2d');c.width=c.height=(matrix.length+8)*12
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#063c32'
 matrix.forEach((row,y)=>row.forEach((dark,x)=>{if(dark)ctx.fillRect((x+4)*12,(y+4)*12,12,12)}))
}
function manage(c){
 const states={Requested:['Contacted','Closed'],Contacted:['Referred','Follow-up','Closed'],Referred:['Follow-up','Closed'],'Follow-up':['Follow-up','Closed']}
 modal('Case '+esc(c.id.slice(-6)),`<p>Consent for a phone callback only. Closing permanently removes contact details.</p>${button('phone','Reveal callback number','ghost',c.id)}<p id="phone"></p>`+form('case',`<input type="hidden" name="id" value="${esc(c.id)}"><label>Next step<select name="state">${states[c.state].map(x=>'<option>'+x+'</option>').join('')}</select></label><label>Due date for follow-up<input type="date" name="due" min="${new Date(Date.now()+3600000).toISOString().slice(0,10)}" max="${new Date(c.created+29*86400000+3600000).toISOString().slice(0,10)}"></label>`,'Save update'))
}
let eventInfo
async function participant(id){
 token='';data=null
 const e=eventInfo=await api('event',{event:id})
 root.innerHTML=`<main id="main" class="narrow">${brand}<section class="bar">${logo(e)}<b>${esc(e.name)}</b><span class="pill">${'Adults 18+'}</span></section>
 <div class="hero"><h2>${esc(e.title)}</h2><p>${fmt(e.day)} · ${esc(e.venue)}</p></div>
 <div class="card"><h2>Welcome</h2><p>You can explore MindCheck without checking in. An optional check-in counts one session. No screening answers are sent to the organiser through this page.</p>
 ${form('visit','<label class="check"><input type="checkbox" required>I am 18 or older and agree to count this visit for the event.</label>','Check in')}
 <section><a class="btn light" href="${home}">Explore MindCheck ↗</a></section></div>
 <section class="card"><h2>Take a moment</h2><p>Notice three things you can see and two sounds you can hear. Pause whenever you want.</p><p>For screening tools, follow the age check in MindCheck and open the Assessment Centre. External forms have separate privacy terms.</p></section>
 ${e.clinical?`<section class="card"><h2>Request a callback</h2><p>This optional service is separate from screening. No urgent response is guaranteed.</p>${button('refer','Review callback consent')}${button('withdraw','Withdraw a request')}</section>`:''}
 <section class="card"><h2>Referral and follow-up</h2><p>Nagari Hospital, Keffi · Direct enquiries 24/7. Formal referral agreement pending.</p><div class="row"><a class="btn" href="tel:+2349033126900">Call +234 903 312 6900</a><a href="${home}care/">Plan a follow-up</a></div></section><section class="help">For immediate danger, seek local emergency assistance or go to the nearest emergency department. <a href="${home}suicide-support.html">Urgent support</a></section><section><a href="${home}privacy.html">MindCheck privacy</a></section></main>`
}
async function action(act,id){
 switch(act){
 case 'track':
  modal('Track your application',form('track','<p>Use the private key issued when you applied. Tracking is available for 30 days. The public reference alone cannot open a request.</p>'+input('Private application key','key','password','maxlength="48" autocomplete="off"'),'Check status'));break
 case 'apply':modal('Partner application',form('apply',input('Public organisation name','name','text','maxlength="70"')+'<label>Preferred edition<select name="tier"><option>Community</option><option>Professional</option><option>Enterprise</option></select></label><p>Only submit public details. Pending requests expire after 30 days. Keep your private access key and contact SpeakOut with the reference to verify your authority.</p>','Request review'));break
 case 'mailOn':case 'mailOff':{
  const on=act==='mailOn'
  if(!confirm(on?'Create a private key and invalidate any previous email key?':'Disable email feed access?'))break
  const current=token,result=await api(on?'alert-enable':'alert-disable',{confirm:true})
  if(token!==current||!data)break
  if(on)modal('Save this key now','<label>Private email key<input readonly value="'+esc(result.access)+'"></label><p>Copy to Script properties. You cannot view this key again.</p>')
  await refresh()
  break
 }
 case 'review':modal('Review application','<p>'+esc(data.applications.find(a=>a.id===id).name)+' · '+esc(id.slice(0,12))+'</p>'+form('decide','<input name="id" type="hidden" value="'+id+'"><label>Decision<select name="decision" required><option value="">Choose a decision</option><option>Decline</option><option>Approve</option></select></label><label class="check"><input type="checkbox" name="verified">I verified the organisation, applicant, reference and agreed plan.</label>','Record decision'));break
 case 'issue':modal('Issue access',form('issue','<input name="id" type="hidden" value="'+id+'">'+input('Staff reference','label','text','maxlength="50"')+'<label>Access<select name="role"><option>analyst</option><option>manager</option><option>clinician</option></select></label><p>Keys expire after 30 days. Clinical access remains subject to separate approval.</p>','Generate staff key'));break
 case 'suspend':case 'revoke':{
 const block=act==='suspend'&&!data.applications.find(a=>a.org===id).suspended
 modal('Confirm access change',form('access','<input type="hidden" name="operation" value="'+act+'"><input type="hidden" name="id" value="'+id+'"><input type="hidden" name="flag" value="'+block+'"><p>'+(act==='revoke'?'Revoke this individual key immediately?':block?'Suspend staff access and event links?':'Restore staff access and event links?')+'</p>','Confirm'));break}
 case 'google':authPopup=window.open(adminOrigin+'/outreach-access.html','_blank','popup,width=520,height=680');if(!authPopup)throw Error('Allow pop-ups to open the verified sign-in window.');break
 case 'brief':{
  const lesson=await api('education',{topic:'readiness'})
  if(!$('#briefing')||data?.role!=='clinician')return
  $('#briefing').innerHTML='<h3>'+(lesson.assisted?'AI-selected starting point':'Standard briefing')+'</h3><ol>'+[lesson.first,...lesson.questions].filter(Boolean).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'
  $('#briefing').focus();break}
 case 'plan':{
  if(data?.role!=='clinician')return
  modal('Prepare an adult handover',form('plan',`<p>Record only what has been confirmed. This does not send a referral.</p>
   <label class="check"><input type="checkbox" required name="adult">Adult status confirmed</label>
   <label class="check"><input type="checkbox" required name="permission">Permission to discuss a referral confirmed</label>
   <label class="check"><input type="checkbox" name="accepted">Receiving team accepted the referral</label>
   <label class="check"><input type="checkbox" name="next">Next contact and fallback agreed</label>`,'Review handover'));break}
 case 'education':{
  const lesson=await api('education',{topic:id})
  if(view!=='Training'||data?.role!=='clinician')return
  const box=$('#lesson')
  box.innerHTML=`<p class="eyebrow">${lesson.assisted?'AI-selected opening question':'Standard discussion guide'}</p><h2>${esc(lesson.title)}</h2>${lesson.first?'<p><strong>'+esc(lesson.first)+'</strong></p>':''}<ul>${lesson.questions.map(q=>'<li>'+esc(q)+'</li>').join('')}</ul><p class="sub">For team education only. Use your approved protocols for patient care.</p>`
  box.focus();break}
 case 'nav':view=id;chosen='';render();$('#main').focus();break
 case 'close':dialog.close();break
 case 'logout':logout();break
 case 'sync':await refresh();if(token){$('#main').focus();tell('Dashboard updated.')}break
 case 'guide':guide();break
 case 'field':download([...dialog.querySelectorAll('li')].map((el,i)=>(i+1)+'. '+el.textContent).join('\n\n'),'MindCheck-field-guide.txt','text/plain');break
 case 'retry':signIn();break
 case 'reveal':{const field=$('#login input'),show=field.type==='password',control=$('[data-act=reveal]');field.type=show?'text':'password';control.textContent=show?'Hide':'Show';control.setAttribute('aria-label',control.textContent+' private key');break}
 case 'new':modal('Create event',form('create',input('Event title','title','text','maxlength="72"')+input('Venue','venue','text','maxlength="90"')+input('Event date','day','date')+input('Attendance target','target','number','min="1" max="100000"')+'<small>Events start closed. Use public details only.</small>','Save event'));break
 case 'toggle':{const e=eventBy(id);await api('toggle',{id,open:!e.open});await refresh();break}
 case 'report':chosen=id;view='Reports';render();break
 case 'invite':invite(eventBy(id));break
 case 'copy':{const a=dialog.querySelector('a');try{await navigator.clipboard.writeText(a.href);a.textContent='Link copied'}catch{a.textContent=a.href}break}
 case 'png':{const a=document.createElement('a');a.download='MindCheck-QR.png';a.href=$('canvas').toDataURL();a.click();break}
 case 'print':window.print();break
 case 'manage':manage(data.cases.find(c=>c.id===id));break
 case 'phone':{const val=(await api('contact',{id})).phone;if($('#phone')){$('#phone').textContent=val;clearTimeout(timer);timer=setTimeout(()=>{if($('#phone'))$('#phone').textContent=''},15000)}break}
 case 'remove':await saveLogo('');break
 case 'csv':{
 const cell=v=>'"'+String(v).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 const rows=[['Mode','Organisation','Event','Date','Venue','Check-ins','Target'],...data.events.filter(e=>!chosen||chosen===e.id).map(e=>['Participation',data.org.name,e.title,e.day,e.venue,e.visits,e.target])]
 download(rows.map(r=>r.map(cell).join(',')).join('\r\n'),'MindCheck-participation.csv','text/csv');break}
 case 'refer':modal('Callback consent',form('callback',`<p>Only authorised clinicians at ${esc(eventInfo.name)} may use your number for this callback. Contact details are removed on closure or withdrawal and expire after 30 days. Keep your withdrawal code.</p>`+input('Telephone','phone','tel','maxlength="16"')+'<label class="check"><input required type="checkbox">I am 18 or older and agree to a phone call at this number.</label>','Request callback'));break
 case 'withdraw':modal('Withdraw consent',form('withdraw',input('Withdrawal code','receipt'),'Remove my request'));break
 }
}
const applicationKeys=new WeakMap()
async function submit(f){
 const values=Object.fromEntries(new FormData(f))
 switch(f.getAttribute('id')){
 case 'plan':{
  if(data?.role!=='clinician'||!values.adult||!values.permission)return
  modal('Handover summary','<p>Adult status and permission to discuss a referral confirmed by staff.</p><ul><li>'+(values.accepted?'Receiving team acceptance confirmed.':'Pending — confirm acceptance with the receiving team.')+'</li><li>'+(values.next?'Next contact and backup agreed.':'Pending — agree the next contact and fallback.')+'</li></ul><p>Verify these details before recording them in the approved system. No referral has been sent.</p>'+button('close','Clear summary','light'))
  return}
 case 'apply':case 'issue':{
 const issued=await api(f.getAttribute('id'),values)
 if(f.querySelector("[name=kind]"))f.reset()
 const access=issued.code||issued.access
 modal('Keep this key private','<p>Copy this private key to a password manager now. It is shown once.</p><strong>'+esc(access)+'</strong>'+(issued.code?'<p>Send only the following public reference to SpeakOut for verification. Use Check application status with your private key for 30 days. It grants workspace access after approval.</p><b>'+esc(issued.reference)+'</b><p><a href="mailto:speaaakout@gmail.com?subject=Outreach%20verification%20'+esc(issued.reference)+'">Request verification</a></p>':'<p>Deliver securely to the verified staff member only.</p>'))
 if(issued.access)await refresh()
 return}
 case 'decide':await api('decide',{...values,verified:values.verified==='on'});if(values.decision==='Approve')view='Partners';break
 case 'access':await api(values.operation,{id:values.id,block:values.flag==='true'});break
 case 'track':{
  const key=values.key.trim()
  f.reset()
  const a=await api('application-status',{},key)
  if(!dialog.open||!f.isConnected)return
  const copy={Approved:'Your organisation can sign in using the original key. Outreach access does not authorise patient transfers.',Pending:'Send only the public reference from your official address to SpeakOut. You can withdraw before review.',Declined:'Contact SpeakOut with your public reference if you wish to discuss the decision.'}
  modal('Application status',`<h3>${esc(a.stage)}</h3><p>Reference · ${esc(a.reference)}</p><p>${esc(copy[a.stage])}</p><p>Tracking ends ${esc(new Date(a.until).toLocaleString('en-GB'))}.</p><a href="mailto:speaaakout@gmail.com?subject=Outreach%20reference%20${esc(a.reference)}">Contact SpeakOut</a>`+(a.stage==='Pending'?form('cancel-application','<label class="check"><input type="checkbox" required name="confirm">Remove this application and its facility details permanently.</label>','Withdraw application'):''))
  if(a.stage==='Pending')applicationKeys.set($('#cancel-application'),key)
  return}
 case 'cancel-application':{
  const key=applicationKeys.get(f)
  if(!key||values.confirm!=='on')return
  await api('cancel-application',{confirm:true},key)
  if(dialog.open&&f.isConnected)modal('Application withdrawn','<p>The pending application and facility details have been removed.</p>')
  return}
 case 'login':active=Date.now();token=values.key.trim();f.reset();await refresh();return
 case 'visit':{
 if(live){const k='mc-checkin-'+eventInfo.id,nonce=sessionStorage.getItem(k)||crypto.randomUUID();sessionStorage.setItem(k,nonce);await api('visit',{event:eventInfo.id,nonce,adult:true,consent:true})}
 f.replaceWith(document.createTextNode('Check-in recorded. Thank you.'));return}
 case 'withdraw':await api('withdraw',values);modal('Withdrawal processed','<p>Any matching request has been removed.</p>');return
 case 'callback':{const {receipt}=await api('refer',{...values,event:eventInfo.id,adult:true,consent:true});modal('Request received','<p>Save this private withdrawal code.</p><strong>'+esc(receipt)+'</strong>');return}
 case 'create':values.target=Number(values.target);if(!values.title.trim()||!values.venue.trim())throw Error('Enter a title and venue.')
 await api('create',values);view='Events';break
 case 'case':if(values.state==='Follow-up'&&!values.due)throw Error('Set a follow-up date.')
 await api('case',values);break
 }
 dialog.close();await refresh()
}
async function saveLogo(value){await api('logo',{logo:value});await refresh()}
async function change(t){
 if(t.id==='scope'){chosen=t.value;render()}
 if(t.id==='upload'&&t.files.length){
 const f=t.files[0];if(f.size>2000000||!['image/png','image/jpeg'].includes(f.type))throw Error('Choose a PNG or JPEG under 2 MB.')
 const img=await createImageBitmap(f,{resizeWidth:180});if(img.height>360)throw Error('Choose a wider logo.')
 const canvas=document.createElement('canvas');canvas.width=180;canvas.height=img.height;canvas.getContext('2d').drawImage(img,0,0);img.close()
 const value=canvas.toDataURL();if(value.length>=90000)throw Error('Use a smaller logo.');await saveLogo(value)
 }
}
async function perform(fn){
 if(busy)return
 busy=true
 const submit=document.activeElement?.closest('form')?.querySelector('button:not([type=button])')
 if(submit){submit.disabled=true;submit.setAttribute('aria-busy','true')}
 try{await fn()}catch(e){fail(e)}finally{busy=false;if(submit){submit.disabled=false;submit.removeAttribute('aria-busy')}}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)perform(()=>action(b.dataset.act,b.dataset.id))})
document.addEventListener('submit',e=>{e.preventDefault();perform(()=>submit(e.target))})
document.addEventListener('change',e=>perform(()=>change(e.target)))
function start(){
 clearSession()
 const raw=new URLSearchParams(location.hash.slice(1)).get('event')
 const id=/^[A-Za-z0-9_-]{24}$/.test(raw||'')?raw:''
 if(!live){
  const dest='https://mindcheck-outreach.speakout-platform-api.workers.dev/outreach/'+(id?'#event='+id:location.hash==='#facilities'?'#facilities':'')
  if(location.hostname==='mindcheck-outreach.speakout-platform-api.workers.dev'){root.textContent='The service is unavailable. Please reload.';return}
  location.replace(dest);return
 }
 if(location.hash==='#facilities'){facilityPage();return}
 if(raw&&raw!=='demo'&&!id){root.innerHTML='<main id="main" tabindex="-1" class="narrow"><h1>Invitation expired</h1><p>Ask the organiser for a current invitation.</p><a href="'+home+'">Open MindCheck</a></main>';return}
 if(id){root.innerHTML='<main>Opening event…</main>';participant(id).catch(()=>root.innerHTML='<main><h1>Event unavailable</h1><p>Check your connection or ask the organiser for an open invitation.</p><a href="'+home+'">Open MindCheck</a></main>')}
 else logout()
}
window.addEventListener('hashchange',start)
window.addEventListener('pagehide',()=>{if(live){clearSession();root.replaceChildren()}})
window.addEventListener('pageshow',e=>{if(e.persisted)start()})
let active=Date.now()
const idleLimit=15*60*1000
function expireIdle(){
 if(!token||Date.now()-active<idleLimit)return false
 logout()
 tell('Signed out after 15 minutes of inactivity. Sign in to continue.')
 return true
}
function syncLabel(){return 'Last checked '+new Date(lastSync).toLocaleTimeString()+' · Automatic checks pause during editing'}
for(const event of ['pointerdown','keydown','click','submit','input'])document.addEventListener(event,e=>{
 if(expireIdle()){e.preventDefault();e.stopImmediatePropagation();return}
 if(e.isTrusted)active=Date.now()
},true)
window.addEventListener('focus',expireIdle)
document.addEventListener('visibilitychange',expireIdle)
if(live)setInterval(()=>{
 if(!token||expireIdle()||document.hidden||dialog.open||busy)return
 const focused=document.activeElement
 if(focused!==document.body&&focused!==$('#main')&&!focused.closest('nav'))return
 perform(async()=>{
  const current=token,previous=JSON.stringify(data),fresh=await api('dashboard')
  if(current!==token||expireIdle()||document.hidden||dialog.open||document.activeElement!==focused)return
  lastSync=Date.now()
  if(previous===JSON.stringify(fresh)){
   if($('#syncTime'))$('#syncTime').textContent=syncLabel()
   return
  }
  const pending=d=>d?.applications?.filter(a=>a.stage==='Pending').length
  const changed=fresh.role==='administrator'&&pending(data)!==pending(fresh)
  data=fresh;render()
  if(focused.closest('nav'))document.querySelector('nav [aria-current="page"]')?.focus({preventScroll:true})
  else if(focused.id==='main')$('#main').focus({preventScroll:true})
  if(changed)tell(pending(fresh)+' applications awaiting review.')
 })
},30000)
start()

function adminHome(){
 const pending=data.applications.filter(a=>a.stage==='Pending')
 const activeOrgs=data.applications.filter(a=>a.stage==='Approved')
 return `<div class="hero">${illustration}<p class="eyebrow">SpeakOut · Super Admin</p><h2>Partnerships</h2><p>${pending.length} awaiting review · ${activeOrgs.length} approved</p></div>
 <div class="card"><h2>Health facility network</h2><p>${pending.filter(a=>a.kind).length} awaiting review · ${activeOrgs.filter(a=>a.kind&&!a.suspended).length} active in Outreach</p><a href="#facilities" target="_blank" rel="noopener">Open facility application ↗</a><p>Share the application link with the facility director. Verify the public office independently. Access approval does not authorise patient transfers.</p></div>
 <div class="card"><h2>Review requests</h2><p>Oldest first</p><p>Verify the organisation and the applicant’s authority independently. Match the reference before granting access.</p>
 ${pending.reverse().map(a=>`<div class="item"><b>${esc(a.name)}</b><p>${esc(a.tier)} · ${esc(a.id.slice(0,12))}</p>${facilityDetails(a)}${button('review','Review','light',a.id)}</div>`).join('')||'No pending requests.'}</div>
${activityPanel()}`
}
function operations(){return `${activityPanel()} <section class="card"><h2>Recent operations</h2>${data.activity.map(a=>`<div class="bar item">${esc(a.action)} <small>${new Date(a.at).toLocaleString()}</small></div>`).join('')||'No activity.'}</section>`
}
function activityPanel(){
 const m=data.metrics
 return '<section class="stats">'+[[m.events,'Events'],[m.accepting,'Open for check-in'],[m.visits,'Check-ins']].map(([v,k])=>'<div><strong>'+v+'</strong>'+k+'</div>').join('')+'</section><p>Across all organisations. A check-in is not a completed assessment.</p>'
}
function directory(){
 const activeOrgs=data.applications.filter(a=>a.stage==='Approved')
 return `<section class="card"><h2>Approved partners</h2><label>Search partners<input type="search" id="directory" placeholder="Name, location or edition"></label><p role="status" id="matches">${activeOrgs.length} partners</p>
${activeOrgs.map(a=>`<div class="item partnerRow"><b>${esc(a.name)} · ${esc(a.tier)} · ${a.suspended?"Suspended":"Active"}</b>${facilityDetails(a)}
 <div class="row">${button('issue','Issue staff key','light',a.org)}${button('suspend',a.suspended?'Restore access':'Suspend access','ghost',a.org)}</div>
 ${data.members.filter(m=>m.org===a.org).map(m=>`<div class="bar item"><span>${esc(m.label)} · ${esc(m.role)}<br><small>Expires ${new Date(m.expires).toLocaleDateString()}</small></span>${button('revoke','Revoke','ghost',m.id)}</div>`).join('')}</div>`).join('')||'No partners yet.'}</section>`
}
document.addEventListener('input',e=>{
 if(e.target.id!=='directory')return
 let count=0
 for(const item of document.querySelectorAll('.partnerRow')){
  item.hidden=!item.textContent.toLowerCase().includes(e.target.value.trim().toLowerCase())
  if(!item.hidden)count++
 }
 $('#matches').textContent=count+' matching partners'
})
function alerts(){
 const mail=data.mail
 return `<section class="card stack"><h2>Review notifications</h2><p>Keep this tab open for the pending count. Email checks can run separately every 15 minutes, with at most one update per hour when the queue changes.</p>
 <p class="mailStatus">${!mail?'Email key inactive':('Key expires '+new Date(mail.expires).toLocaleDateString()+' · '+(mail.seen?'Last feed request '+new Date(mail.seen).toLocaleString():'Waiting for first request'))}</p>
 <p>Confirm delivery in the SpeakOut inbox. The feed contains only a count and a change indicator.</p>
 <ol><li>Create a key and copy it once. Replacing a key stops the old one.</li><li>Open a private <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">Google Apps Script project ↗</a> as Speaaakout@gmail.com. In Project Settings → Script properties, save MINDCHECK_ALERT_KEY with the key as its value. Never share the project.</li><li>Replace the editor contents with the code below, save and run installMindCheckAlerts once. Authorise access and check the confirmation email.</li></ol>
 <div class="row">${button('mailOn',mail?'Replace key':'Create email key','light')}${mail?button('mailOff','Revoke email key'):''}</div>
 <label>Google Apps Script<textarea readonly rows="7">${esc(installMindCheckAlerts.toString()+'\n'+checkMindCheckAlerts.toString())}</textarea></label><p>To stop, revoke the key and delete the project trigger. Renew before 90 days by replacing the key and updating the property.</p></section>`
}
// Email script start
function installMindCheckAlerts(){
 checkMindCheckAlerts(true)
 const triggers=ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='checkMindCheckAlerts')
 if(!triggers.length)ScriptApp.newTrigger('checkMindCheckAlerts').timeBased().everyMinutes(15).create()
}
function checkMindCheckAlerts(setup){
 const recipient='speaaakout@gmail.com',url='https://mindcheck-outreach.speakout-platform-api.workers.dev/outreach/'
 if(Session.getEffectiveUser().getEmail().toLowerCase()!==recipient)throw Error('Sign in as the SpeakOut owner')
 const lock=LockService.getScriptLock()
 lock.waitLock(10000)
 try{
  const props=PropertiesService.getScriptProperties(),key=props.getProperty('MINDCHECK_ALERT_KEY')
  if(!/^mc_alert_[A-Za-z0-9_-]{48}$/.test(key))throw Error('Set MINDCHECK_ALERT_KEY in project settings')
  const res=UrlFetchApp.fetch(url+'api/alert-feed',{method:'post',contentType:'application/json',payload:'{}',headers:{Authorization:'Bearer '+key},followRedirects:false,muteHttpExceptions:true})
  if(res.getResponseCode()!==200)throw Error('Check the Outreach email key and service status')
  const {count,revision}=JSON.parse(res.getContentText())
  if(!Number.isSafeInteger(count)||count<0||!revision)throw Error('Unexpected feed')
  if(setup!==true){
   if(!count){props.setProperty('revision',revision);return}
   if(props.getProperty('revision')===revision||Date.now()-Number(props.getProperty('last'))<3600000)return
  }
  MailApp.sendEmail(recipient,setup===true?'MindCheck email connected':'MindCheck review queue updated','Pending applications: '+count+'\nSign in to review: '+url)
  props.setProperties({revision,last:String(Date.now())})
 }finally{lock.releaseLock()}
}
// Email script end
function insight(e){
 const more=e.outcomes?'<p>Recent callback requests · '+e.outcomes.requests+'</p>'+['closed','referrals','followups'].filter(k=>e.outcomes[k]).map(k=>'<p>'+({closed:'Closed',referrals:'Referred',followups:'Follow-up scheduled'})[k]+' · '+e.outcomes[k]+'</p>').join(''):''
 return '<p class="sub">'+(e.visits===0?'Check the invitation and plan an assisted check-in option.':e.visits<e.target?'Review access barriers with the field team. '+(e.target-e.visits)+' check-ins below target.':'Target reached. Review staffing and capacity before repeating this session.')+'</p>'+more
}

function training(){
 return `<section class="card"><h2>Clinical team education</h2><p>Choose a discussion topic for a staff meeting. AI selects an opening question from a fixed list. No patient details are collected or sent. This tool does not provide medical advice.</p>
 <div class="row">${[['consent','Consent'],['privacy','Privacy'],['handover','Handover'],['followup','Follow-up']].map(([k,v])=>button('education',v,'light',k)).join('')}</div></section>
 <section id="lesson" class="card" tabindex="-1" aria-live="polite">Select a topic to begin.</section>
 <section class="card"><h2>Phone referral</h2><p>Nagari Hospital, Keffi · Direct enquiries 24/7. Formal referral agreement pending.</p><div class="row"><a href="tel:+2349033126900">Call +234 903 312 6900</a><a href="${home}clinician-referral-preparation.html">Clinician checklist</a></div></section>`
}

function clinicalHome(){
 const entries=data.cases
 return `<section class="hero"><p class="eyebrow">Clinical workspace · Adults 18+</p><h2>Referral desk</h2><p>Confirm consent before coordinating a referral. Keep patient details in your approved clinical record system.</p><div class="row"><a class="btn light" href="tel:+2349033126900">Call Nagari Hospital</a><a class="btn ghost" href="${home}care/">Plan follow-up</a></div></section>
 ${clinical()?'<div class="stats">'+['Overdue','Due today','New request'].map(label=>'<div class="card"><b>'+label+'</b><div class="num">'+entries.filter(c=>c.priority===label).length+'</div></div>').join('')+'</div>'+button('nav','Open callbacks','light','Referrals'):'<p class="help">Direct phone referrals only. This workspace does not receive patient requests.</p>'}
 <div class="split"><section class="card"><p class="eyebrow">Team briefing</p><h2>Prepare the desk</h2><p>Get a suggested order for a fixed checklist. No patient information goes to the model.</p>${button('brief','Prepare briefing','light')}<div id="briefing" tabindex="-1" aria-live="polite"></div></section>
 <section class="card"><p class="eyebrow">Visit planning</p><h2>Handover checklist</h2><p>Make a temporary summary for this conversation. Choices stay in this window and clear when closed.</p>${button('plan','Start handover','light')}</section></div>`
}
function programme(){
 const open=data.events.filter(e=>e.open),target=open.reduce((n,e)=>n+e.target,0)
 const visits=open.reduce((n,e)=>n+e.visits,0)
 return `<section class="card"><div class="bar"><h2>Open programmes</h2>${button('nav','All events','ghost','Events')}</div>
 ${open.length?'<p>'+visits+' check-ins across open events · combined target '+target+'</p>'+open.map(e=>'<div class="bar item"><div><b>'+esc(e.title)+'</b><br><small>'+esc(e.venue)+' · '+Math.max(0,e.target-e.visits)+' remaining to target</small></div>'+button('report','Event report','light',e.id)+'</div>').join(''):'<p>No events are accepting check-ins.</p>'}</section>`
}

function facilityDetails(a){
 if(!a.kind)return ''
 return '<p>'+[a.kind,a.lga,a.region].map(esc).join(' · ')+'</p><p>Office · '+esc(a.office)+'<br>Interest · '+esc(a.interest)+'</p>'
}
function facilityPage(){
 const select=(label,key,options)=>'<label>'+label+'<select required name="'+key+'"><option value="">Choose one</option>'+options.map(v=>'<option>'+v+'</option>').join('')+'</select></label>'
 root.innerHTML=`<main id="main" tabindex="-1" class="narrow"><header class="bar">${brand}<a href="#">Staff sign-in</a></header>
 <section class="hero"><p class="eyebrow">SpeakOut · Health facility network</p><h1>Join as a health facility</h1><p>Bring an outreach to your community or start a referral partnership with SpeakOut.</p></section>
 <p>${button("track","Check application status")}</p><section class="card"><h2>Facility details</h2><p>For authorised representatives only. Use public office details. Leave out patient and personal information.</p>
 ${form('apply',input('Official facility name','name','text','maxlength="70"')+
 select('Facility type','kind',['Primary health centre','Federal Medical Centre','General hospital','Teaching hospital','Private hospital','Specialist hospital','Other health facility'])+
 input('State or FCT','region','text','maxlength="45"')+input('Local government area or area council','lga','text','maxlength="60"')+
 input('Public office email','office','email','maxlength="120"')+select('Partnership interest','interest',['Community outreach','Referral partnership','Both'])+
 '<label>Preferred edition<select name="tier"><option>Community</option><option>Professional</option><option>Enterprise</option></select></label><small>Professional and Enterprise require a quote and manual approval. No payment is taken here.</small><label class="check"><input type="checkbox" required>I am authorised to apply and agree to SpeakOut contacting this office for verification.</label><p>Pending applications expire after 30 days. Approved details remain in the partner register. For corrections or withdrawal contact <a href="mailto:speaaakout@gmail.com">SpeakOut</a>.</p>','Submit facility application')}
 </section><section class="card"><h2>What happens next?</h2><ol><li>Store the private access key securely. Send only the public reference to SpeakOut.</li><li>We verify the facility and representative before approving Outreach access.</li><li>Referrals require a separate clinical agreement. Do not send patient details through this form.</li></ol></section></main>`
}
