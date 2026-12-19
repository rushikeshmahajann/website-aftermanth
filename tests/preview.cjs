const {chromium}=require('playwright');
const path=require("node:path"), {pathToFileURL}=require('node:url');
async function launch(){
 return chromium.launch(process.env.SHELL_CHROME?{executablePath:process.env.SHELL_CHROME,args:['--single-process','--no-zygote','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-compositing']}:{args:['--enable-unsafe-swiftshader']});
}
async function page(b,w,h){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:w<800});
 p.on('console',m=>{if(!m.text().includes('ReadPixels'))console.log(m.text().slice(0,1800))});p.on('pageerror',m=>console.log('FAIL',m));
 await p.goto(pathToFileURL(path.resolve('index.html')).href);
 return p
}
module.exports={launch,page};
if(require.main===module)(async()=>{
 const b=await launch();
 try{
 const [w,h,name,code]=process.argv.slice(2);
 const p=await page(b,+w||1340,+h||820);
 await p.waitForFunction(()=>window.engine?.stats().frame>0||document.body.classList.contains('fallback'),null,{timeout:13000});
 if(code)await p.evaluate(code);
 await p.waitForTimeout(1100);
 await p.screenshot({path:'/tmp/'+(name||'river')+'.png',timeout:15000});
 console.log(await p.evaluate(()=>window.engine?.stats()));
 }finally{await b.close()}
})();
