import {test} from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPair,SignJWT} from 'jose'
import {approvedIdentity} from './identity.mjs'
test('Only the exact verified Google identity on the production portal can approve',async()=>{
 const {publicKey,privateKey}=await generateKeyPair('RS256')
 const now=Math.floor(Date.now()/1000)
 const data={iss:'https://securetoken.google.com/speaakout-portal',aud:'speaakout-portal',sub:'synthetic',iat:now,exp:now+3600,auth_time:now,email:'Speaaakout@gmail.com',email_verified:true,firebase:{sign_in_provider:'google.com'}}
 const sign=attrs=>new SignJWT({...data,...attrs}).setProtectedHeader({alg:'RS256',kid:'test'}).sign(privateKey)
 assert.equal(await approvedIdentity(await sign({}),publicKey),true)
 for(const override of [{email:'other@example.org'},{email:'speaaakout+alias@gmail.com'},{email_verified:false},{aud:'staging'},{iss:'https://example.org'},{auth_time:now-901},{exp:now-1},{firebase:{sign_in_provider:'password'}},{firebase:{sign_in_provider:'google.com',tenant:'other'}}]){
  assert.equal(await approvedIdentity(await sign(override),publicKey),false)
 }
 const other=await generateKeyPair('RS256')
 assert.equal(await approvedIdentity(await sign({}),other.publicKey),false)
 assert.equal(await approvedIdentity('invalid',publicKey),false)
})
test('Google public verification keys resolve for the Firebase issuer',async()=>{
 const r=await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',{signal:AbortSignal.timeout(15000)})
 assert.equal(r.status,200)
 const jwks=await r.json()
 assert(jwks.keys.some(k=>k.kid&&k.kty==='RSA'))
})
