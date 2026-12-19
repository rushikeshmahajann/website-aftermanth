// Generate the site's own film and stills from deterministic browser frames.
// Run at project root with Playwright and ffmpeg installed.
const {launch}=require('./preview.cjs'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{const b=await launch();
try{
const p=await b.newPage({viewport:{width:1584,height:950}});
p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
await p.setContent('<style>body{margin:0}</style><canvas></canvas>');
for(let src of ['vendor/three','assets/sky','js/geometry','shaders/world','shaders/river','js/traveler','js/valley','js/engine']) await p.addScriptTag({path:src+'.js'});
await p.evaluate(async()=>{
 window.e=River.createRenderer(document.querySelector('canvas'),{onHit(){},onFrame(){}});
 while(!e.sky.image)await new Promise(r=>setTimeout(r,40));
 window.draw=(step,fly)=>{e.update(step,fly);return document.querySelector('canvas').toDataURL('image/jpeg',.96).split(',')[1]}
});
const draw=async(dt,flight)=>Buffer.from(await p.evaluate(([t,f])=>draw(t,f),[dt,flight]),'base64');
fs.writeFileSync('assets/night.jpg',await draw(.51,1));
await p.evaluate(()=>{e.state.time='Dawn';e.state.weather='Clear'});
fs.writeFileSync('assets/work/dawn.jpg',await draw(2.1,.68));
await p.evaluate(()=>{e.state.time='Sunset';e.state.weather='Rain'});
fs.writeFileSync('assets/work/sunset.jpg',await draw(2.3,.92));
if(process.argv.includes('--film')){
 await p.setViewportSize({width:1024,height:576});
 await p.evaluate(()=>{e.state.time='Night';e.state.weather='Snow'});
 await draw(2,0);
 const movie=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','assets/work/crossing.mp4'],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<168;i++){
   if(i===110)await p.evaluate(()=>{e.state.explore=true});
   if(!movie.stdin.write(await draw(1/24,Math.min(1,i/112))))await once(movie.stdin,'drain');
   if(i%24===0)console.log(i);
 }
 movie.stdin.end();await once(movie,'exit')
}
}finally{await b.close()}
})();
