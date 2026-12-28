'use strict'
const when=document.querySelector('#when'),message=document.querySelector('#status')
const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z')
document.querySelector('#save').onclick=()=>{
 const time=new Date(when.value)
 if(!Number.isFinite(time.getTime())||time.getTime()<=Date.now()||time.getFullYear()>9998){
  message.textContent='Choose a future date and time.';when.focus();return
 }
 const count=Number(document.querySelector('#series').value)
 if(![1,2,4].includes(count))return
 const contents=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Personal Calendar//Reminders//EN','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@reminder.invalid','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(time),'DTEND:'+stamp(new Date(time.getTime()+900000)),...(count>1?['RRULE:FREQ=WEEKLY;COUNT='+count]:[]),'CLASS:PRIVATE','SUMMARY:Personal reminder','BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:Personal reminder','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([contents],{type:'text/calendar;charset=utf-8'}));a.download='personal-reminder.ics';document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 message.textContent='Open the calendar file to finish adding your reminder.'
}
window.addEventListener('pagehide',()=>{when.value='';document.querySelector('#series').value='1';message.textContent=''})
