// Loopback-only HTTP contract for automated fictional service testing.
// No public listener, sign-in/issuer endpoint, file serving, real identity,
// medical data, provider requests, clinical integration or payment route.
import {createServer} from 'node:http';

const headers=Object.freeze({
 'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
 'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
 'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
});
const maxBody=512;
const failure=Object.freeze({ok:false,reason:'request-denied'});
const answerStatus=result=>result.ok?200:result.reason==='refresh-required'?409:result.reason==='fixture-store-unavailable'?503:403;
function send(res,status,result){res.writeHead(status,headers);res.end(JSON.stringify(result));}
async function smallJson(req){
 const length=req.headers['content-length'];
 if(length!==undefined&&(!/^\d+$/.test(length)||Number(length)>maxBody)){
  req.resume();return {status:413};
 }
 const chunks=[];let size=0;
 // Drain remaining bytes (without retaining them) after exceeding the cap.
 for await(const part of req){
  size+=part.length;if(size<=maxBody)chunks.push(part);else chunks.length=0;
 }
 if(size>maxBody)return {status:413};
 try{return {status:200,body:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))};}
 catch{return {status:400};}
}
export async function startFixtureTransport(service){
 if(typeof service?.read!=='function'||typeof service?.apply!=='function'||typeof service?.revokeSession!=='function')throw TypeError('Missing inner fixture service');
 let base,host;
 const server=createServer(async(req,res)=>{
  try{
   if(!base||req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==host||req.headers.origin!==base){
    req.resume();return send(res,403,failure);
   }
   const route=req.url,method=req.method;
   if(!((route==='/fixture/state'&&method==='GET')||(route==='/fixture/action'&&method==='POST')||(route==='/fixture/session/logout'&&method==='POST'))){
    req.resume();return send(res,404,failure);
   }
   const auth=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization??'');
   if(!auth){req.resume();return send(res,403,failure);}
   if(route==='/fixture/state'){
    if(req.headers['transfer-encoding']||Number(req.headers['content-length']??0)!==0){req.resume();return send(res,400,failure);}
    const r=service.read(auth[1]);return send(res,answerStatus(r),r);
   }
   if(req.headers['content-type']!=='application/json'){req.resume();return send(res,415,failure);}
   const command=await smallJson(req);if(command.status!==200)return send(res,command.status,failure);
   if(route==='/fixture/session/logout'){
    if(command.body===null||typeof command.body!=='object'||Array.isArray(command.body)||Object.keys(command.body).length!==0)return send(res,400,failure);
    const r=service.revokeSession(auth[1]);return send(res,answerStatus(r),r);
   }
   const r=service.apply(auth[1],command.body);return send(res,answerStatus(r),r);
  }catch{if(!res.headersSent)send(res,503,failure);else res.end();}
 });
 server.requestTimeout=5000;server.headersTimeout=5000;server.keepAliveTimeout=1000;server.maxHeadersCount=32;
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>{server.removeListener('error',reject);resolve();});});
 host='127.0.0.1:'+server.address().port;base='http://'+host;
 return Object.freeze({base,close:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();})});
}
