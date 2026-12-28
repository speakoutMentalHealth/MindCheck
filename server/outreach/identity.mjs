import {createRemoteJWKSet,jwtVerify} from 'jose'
const audience='speaakout-portal'
const issuer='https://securetoken.google.com/'+audience
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))
export async function approvedIdentity(token,verificationKeys=keys){
 if(typeof token!=='string'||token.length>8192||token.split('.').length!==3)return false
 try{
  const {payload:p}=await jwtVerify(token,verificationKeys,{algorithms:['RS256'],issuer,audience,maxTokenAge:'15m',requiredClaims:['sub','exp','iat','auth_time','email','email_verified','firebase']})
  const now=Math.floor(Date.now()/1000)
  return p.aud===audience&&typeof p.sub==='string'&&p.sub.length>0&&p.sub.length<=128&&
   p.email_verified===true&&typeof p.email==='string'&&p.email.toLowerCase()==='speaaakout@gmail.com'&&
   p.firebase?.sign_in_provider==='google.com'&&!p.firebase.tenant&&
   Number.isInteger(p.auth_time)&&p.auth_time<=now&&now-p.auth_time<900&&p.iat>=p.auth_time
 }catch{return false}
}
