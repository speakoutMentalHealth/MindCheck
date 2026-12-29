// Offline recovery packaging only. No HTTP endpoint, no private AWS key.
import {webcrypto} from 'node:crypto'
const {subtle}=webcrypto
const alg='RSAES_OAEP_SHA_256'
export async function wrapContactKey(key,descriptor,pin){
 if(!(key instanceof Uint8Array)||key.length!==32)throw Error('Expected 32-byte contact key')
 if(!pin||!/^arn:aws:kms:[a-z0-9-]+:\d{12}:key\/[0-9a-f-]{36}$/.test(pin.arn)||
    descriptor?.KeyId!==pin.arn||descriptor.KeyUsage!=='ENCRYPT_DECRYPT'||descriptor.KeySpec!=='RSA_3072'||
    !Array.isArray(descriptor.EncryptionAlgorithms)||!descriptor.EncryptionAlgorithms.includes(alg))throw Error('Unexpected recovery key')
 const der=Buffer.from(descriptor.PublicKey,'base64')
 const fingerprint=Buffer.from(await subtle.digest('SHA-256',der)).toString('hex')
 if(fingerprint!==pin.sha256)throw Error('Untrusted recovery key')
 const pub=await subtle.importKey('spki',der,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt'])
 if(pub.algorithm.modulusLength!==3072)throw Error('Unexpected key size')
 const sealed=await subtle.encrypt({name:'RSA-OAEP'},pub,key)
 return {version:1,keyId:pin.arn,algorithm:alg,sha256:fingerprint,ciphertext:Buffer.from(sealed).toString('base64')}
}
