import {build,context} from 'esbuild';
import {createServer} from 'node:http';
import {handle} from './server.mjs';
const options = {entryPoints:['src/App.jsx'],outfile:'js/react-app.js',bundle:true,minify:true,legalComments:'eof',define:{'process.env.NODE_ENV':'"production"'}};
if(process.argv.includes('--dev')){
  const ctx=await context(options);
  await ctx.rebuild();
  await ctx.watch();
  const port=Number(process.env.PORT||4173);
  createServer((req,res)=>handle(req,res)).listen(port,'127.0.0.1',()=>console.log('React preview http://127.0.0.1:'+port));
}else await build(options);
