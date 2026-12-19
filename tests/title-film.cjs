const {launch}=require('./preview.cjs'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{const b=await launch();
try{
 const p=await b.newPage({viewport:{width:1280,height:720}});
 await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null});
 await p.goto(pathToFileURL(path.resolve('index.html')).href);
 await p.addStyleTag({content:`#loading,header,nav,#foot,.edition,.echo {display:none!important} .titleblock{top:31%;--cap:20vh}
 .studios{top:calc(var(--cap)*.42 + 2vh)}#fallback{background-color:#071527;background-blend-mode:luminosity} `});
 await p.evaluate(async()=>{await document.fonts.ready;document.getAnimations().forEach(a=>a.pause())});
 const movie=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','assets/work/titles.mp4'],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<108;i++){
   await p.evaluate(i=>{
     const u=i/107;
     document.getAnimations().forEach(a=>a.currentTime=Math.max(0,i*31-150));
     document.querySelector('#fallback').style.transform='scale('+(1.08-u*.08)+')';
     document.querySelector('#fallback').style.opacity=.33+u*.54;
     document.querySelector('.titleblock').style.opacity=Math.min(1,(1-u)*5);
   },i);
   const jpeg=await p.screenshot({type:'jpeg',quality:95});
   if(i===79)fs.writeFileSync('assets/work/titles.jpg',jpeg);
   if(!movie.stdin.write(jpeg))await once(movie.stdin,'drain');
 }
 movie.stdin.end();await once(movie,'exit')
}finally{await b.close()}
})();
