// Dependency-free static site and private enquiry inbox. Requires Node 20+.
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {appendFile, mkdir,stat} from 'node:fs/promises';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
const root=fileURLToPath(new URL('.',import.meta.url));
const inbox=process.env.AFTERMATH_INBOX||path.join(homedir(),'.aftermath-studios','enquiries.ndjson');
const limits=new Map();
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',ttf:'font/ttf',woff2:'font/woff2',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',mp4:'video/mp4',webm:'video/webm',webp:'image/webp',avif:'image/avif'};
export async function handle(req,res,target=inbox){
 const respond=(code,msg)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({ok:code===201,message:msg}))};
 res.setHeader('X-Content-Type-Options','nosniff');
 try{
   const uri=new URL(req.url,'http://localhost').pathname;
   if(uri==='/api/enquiry'&&req.method==='POST'){
     if(req.headers['sec-fetch-site']==='cross-site')return respond(403,'Same-site requests only');
     if(req.headers['content-type']?.split(';')[0]!=='application/json')return respond(415,'Expected JSON');
     const ip=req.socket.remoteAddress,now=Date.now();
     for(const [k,v] of limits)if(v.until<now)limits.delete(k);
     if(!limits.has(ip))limits.set(ip,{count:0,until:now+60000});
     if(++limits.get(ip).count>15)return respond(429,'Please wait a minute');
     let raw='';
     req.setEncoding('utf8');
     for await(const chunk of req){raw+=chunk;if(raw.length>15500)return respond(413,'Too large')}
     let input;
     try{input=JSON.parse(raw)}catch{return respond(400,'Malformed JSON')}
     const entry={id:randomUUID(),createdAt:new Date().toISOString()};
     for(const [key,limit] of Object.entries({name:100,email:200,company:150,type:100,description:3000})){
       const value=typeof input?.[key]==='string'?input[key].trim():'';
       if((key!=='company'&&!value)||value.length>limit)return respond(422,'Invalid '+key);
       entry[key]=value
     }
     if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email)||entry.description.length<10)return respond(422,'Please check email and description');
     await mkdir(path.dirname(target),{recursive:true,mode:0o700});
     await appendFile(target,JSON.stringify(entry)+'\n',{mode:0o600,flush:true});
     return respond(201,'Received')
   }
   if(!['GET','HEAD'].includes(req.method))return respond(405,'Not supported');
   const file=uri==='/'?'index.html':decodeURIComponent(uri.slice(1));
   if(!/^(index\.html|style\.css|brand\.js|(js|assets|shaders|vendor)\/[\w.\/-]+)$/.test(file)||file.includes('..'))return respond(404,'Not found');
   const type=types[path.extname(file).slice(1)];if(!type)return respond(404,'Not found');
   const filePath=path.join(root,file);
   const info=await stat(filePath);if(!info.isFile())return respond(404,'Not found');
   let start=0,end=info.size-1,status=200;
   const range=req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
   if(range){
     if(range[1]){start=Number(range[1]);if(range[2])end=Math.min(end,Number(range[2]))}
     else start=Math.max(0,info.size-Number(range[2]));
     if(start>end||start>=info.size){res.setHeader('Content-Range','bytes */'+info.size);return respond(416,'Invalid range')}
     res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+info.size);status=206
   }
   res.writeHead(status,{'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':end-start+1,'Cache-Control':file.startsWith('assets/')?'public, max-age=86400':'no-cache'});
   if(req.method==='HEAD')return res.end();
   const stream=createReadStream(filePath,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
 }catch(err){if(!res.headersSent)return respond(err.code==='ENOENT'?404:500,'Request failed');res.destroy()}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||4173),host=process.env.HOST||'127.0.0.1';
 createServer((req,res)=>handle(req,res)).listen(port,host,()=>console.log('Aftermath Studios at http://'+host+':'+port+'\nPrivate inbox '+inbox))
}
