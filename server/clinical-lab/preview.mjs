import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createSyntheticWorkspace} from './workflow.mjs';

const assets = new Map([['/',['index.html','text/html; charset=utf-8']],['/app.js',['app.js','text/javascript; charset=utf-8']],['/style.css',['style.css','text/css; charset=utf-8']]]);
const MAX_BODY=512;
const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",'Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
export function createPreviewServer(){
  const workspace=createSyntheticWorkspace();
  const server=createServer(async(req,res)=>{
    const host='127.0.0.1:'+server.address().port;
    const send=(status,payload,type='application/json; charset=utf-8')=>{res.writeHead(status,{...headers,'Content-Type':type});res.end(type.startsWith('application/json')?JSON.stringify(payload):payload);};
    const fail=(status)=>send(status,{ok:false,reason:'request-denied'});
    if(req.headers.host!==host)return fail(403);
    try{
      if(req.method==='GET'&&assets.has(req.url)){
        const [file,type]=assets.get(req.url);
        return send(200,await readFile(new URL('./ui/'+file,import.meta.url)),type);
      }
      if(req.method==='GET'&&req.url==='/api/state')return send(200,workspace.snapshot());
      if(req.method!=='POST'||req.url!=='/api/action')return fail(404);
      if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return fail(403);
      const chunks=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY){return fail(413);}chunks.push(chunk);}
      let command;try{command=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return fail(400);}
      const result=workspace.apply(command);
      return send(result.ok?200:400,result);
    }catch{if(!res.headersSent)fail(500);else res.end();}
  });
  server.requestTimeout=5000;
  return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const server=createPreviewServer();
  server.listen(4175,'127.0.0.1',()=>{console.log('Fictional MindCheck review rehearsal: http://127.0.0.1:4175');});
}
