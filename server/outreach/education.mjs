// Selection only. Neither staff input nor records are interpolated in a model request.
const topics={
 readiness:['Preparing the referral desk before an outreach','Confirm who is on duty and who covers missed calls.','Verify the receiving service and its opening hours.','Identify a private place to discuss consent and next steps.'],
 consent:['Explaining voluntary participation','How can staff explain the choice to decline without pressure?','What is the difference between a check-in and consent to receive a call?','How can someone withdraw a request or ask what happens next?'],
 privacy:['Privacy at a busy outreach','How will the team prevent conversations from being overheard?','How can staff offer a private alternative to sharing a phone?','How will staff explain which records the organisation can see?'],
 handover:['Referral handover practice','Who will confirm that the receiving team accepts the handover?','How will staff explain the next contact and agree a fallback route?','How will the team confirm permission before sharing information?'],
 followup:['Following up respectfully','What is a safe way to confirm a suitable time and channel?','How will staff avoid disclosing details in a message or shared calendar?','How will a participant stop follow-up or request a different contact?']
}
export const model='@cf/openai/gpt-oss-20b'
export function topicOf(d){
 if(!d||Object.keys(d).length!==1||typeof d.topic!=='string'||!Object.hasOwn(topics,d.topic))throw Object.assign(Error('Choose one education topic'),{status:400})
 return d.topic
}
export function lesson(k,index){
 const [title,...prompts]=topics[k]
 return {title,first:index===null?null:prompts[index],questions:prompts.filter((_,i)=>i!==index),assisted:index!==null}
}
export async function selectPrompt(ai,k){
 const [title,...prompts]=topics[k]
 const messages=[{role:'system',content:'You teach communication skills to outreach staff. Select the strongest opening discussion prompt for an introductory team exercise. Answer with only A, B or C. No explanation.'},{role:'user',content:title+'\n'+prompts.map((q,i)=>'ABC'[i]+'. '+q).join('\n')}]
 const r=await ai.run(model,{messages,max_tokens:512,temperature:0.2})
 const answer=r?.response??r?.output_text??r?.choices?.[0]?.message?.content??r?.output?.find?.(x=>x.type==='message')?.content?.find?.(x=>x.type==='output_text')?.text
 if(typeof answer!=='string'||!/^[ABC][.]?$/i.test(answer.trim()))return null
 return 'ABC'.indexOf(answer.trim()[0].toUpperCase())
}
