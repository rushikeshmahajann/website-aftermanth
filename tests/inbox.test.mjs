import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Readable,Writable} from 'node:stream';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import path from 'node:path';
import {handle} from '../server.mjs';
const valid={name:'QA test',email:'qa@example.test',company:'',type:'Graphic design',description:'Test submission only.'};
async function request(url,body,target,headers={}){
 const req=Readable.from([JSON.stringify(body??{})]);
 req.url=url;req.method=body?'POST':'GET';req.socket={remoteAddress:'test'};
 req.headers={'content-type':'application/json',...headers};
 let data=[],responseHeaders={};
 const res=new Writable({write(chunk,enc,cb){data.push(chunk);cb()}});
 res.setHeader=(name,v)=>responseHeaders[name]=v;
 res.writeHead=(code,h)=>{res.statusCode=code;Object.assign(responseHeaders,h);res.headersSent=true};
 const done=once(res,'finish');
 await handle(req,res,target);await done;
 return {status:res.statusCode,text:Buffer.concat(data).toString(),headers:responseHeaders};
}
test('enquiries are validated and stored once in a private file',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'river-test-')),target=path.join(dir,'test.ndjson');
 try{
  for(const [mod,code] of [[{name:' '},422],[{email:'bad'},422],[{description:'too short'},422],[{type:''},422],[{description:'a'.repeat(16000)},413],[{},201]]){
    const result=await request('/api/enquiry',{...valid,...mod},target);assert.equal(result.status,code)
  }
  const stored=JSON.parse(await readFile(target,'utf8'));assert.equal(stored.email,valid.email);
  assert.equal((await request('/api/enquiry',valid,dir)).status,500);
  assert.equal((await request('/api/enquiry',valid,target,{'sec-fetch-site':'cross-site'})).status,403)
 }finally{await rm(dir,{recursive:true,force:true})}
});
test('only public files are served, including video seeking',async()=>{
 assert.equal((await request('/')).status,200);
 assert.equal((await request('/server.mjs')).status,404);
 assert.equal((await request('/assets/../.aftermath-studios/enquiries.ndjson')).status,404);
 let teaser=await request('/assets/work/crossing.mp4',null,null,{range:'bytes=0-15'});
 assert.equal(teaser.status,206);assert.equal(teaser.headers['Content-Length'],16)
})
