// The platform links belong to the adult dashboard, never the welcome screen.
(() => {
 function mount(){
  const host=document.querySelector('#homeSection .mc-home-launch')
  if(!host||host.querySelector('.mc-platforms'))return
  const portal='https://mindcheck-outreach.speakout-platform-api.workers.dev/outreach/'
  const row=document.createElement('nav')
  row.className='mc-platforms'
  row.setAttribute('aria-label','MindCheck platforms')
  const entries=[
   [portal,'Organisations','Outreach dashboard','M3 21h18M6 21V4h12v17M9 8h1m4 0h1M9 12h1m4 0h1M11 21v-5h2v5'],
   [portal+'#facilities','Hospitals & PHCs','Register a facility','M4 21V6l8-3 8 3v15M2 21h20M12 8v5m-2.5-2.5h5M10 21v-5h4v5'],
   ['screening/','Private assessments','Start a self-check','M12 3l8 3v6c0 4-4 8-8 9-4-1-8-5-8-9V6zM8.5 12l2.5 2.5 4.5-5']
  ]
  entries.forEach(([url,title,hint,path],i)=>{
   const a=document.createElement('a')
   a.href=url
   a.referrerPolicy='no-referrer'
   if(i===0)a.dataset.outreach='true'
   a.setAttribute('aria-label',title+' — '+hint)
   a.innerHTML=`<svg width="24" height="24" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg><span><strong>${title}</strong><small>${hint}</small></span>`
   row.append(a)
  })
  host.prepend(row)
 }
 if(document.readyState==='complete')mount()
 else document.addEventListener('DOMContentLoaded',mount)
})()
