export function startExperience(open) {
 const listeners=new AbortController();
 const listen=(name,fn)=>window.addEventListener(name,fn,{signal:listeners.signal});
 const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s),body=document.body,canvas=$('#world'),B=STUDIO;
 const small=matchMedia('(max-width: 820px)').matches,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 document.title=B.seo.title;$('meta[name=description]').content=B.seo.description;
 for(const [k,v] of Object.entries(B.colors))document.documentElement.style.setProperty('--'+k,v);
 for(const key of ['title','description','image']){
   const meta=document.createElement('meta');meta.setAttribute('property','og:'+key);
   meta.content=key==='image'?new URL(B.seo.image,B.website).href:B.seo[key];document.head.append(meta)
 }
 $('link[rel=icon]').href=B.monogram;
 function layout(){
   const ratio=innerWidth/innerHeight,width=ratio<.84?.927:.856;
   $('h1').style.setProperty('--sx',width*innerWidth/$('h1').offsetWidth);
 }
 document.fonts.ready.then(layout);listen('resize',layout);layout();
 const progress=v=>$('.progress div').style.transform='scaleX('+v+')';
 progress(.22);
 const audio=River.soundscape();let engine,state,shown=false;
 function reveal(){
   if(shown)return;
   shown=true;body.classList.add('shown');$('#interface').inert=false;
   layout()
 }
 function fallback(){
   engine?.dispose();engine=null;window.engine=null;
   body.classList.add('fallback','ready');$('#fallback').style.backgroundImage='url("'+B.seo.image+'")';
   state=state||{weather:'Snow',time:'Night',keys:new Set()};
   $('#explore').hidden=true;body.classList.remove('exploring');
   reveal();$('#interface').inert=false;
 }
 try{
   if(!canvas.getContext('webgl2',{antialias:!small,powerPreference:'high-performance'}))throw Error('WebGL2 unavailable');
   engine=window.engine=River.createRenderer(canvas,{small,reduced:reduce,onHit:audio.stroke,onFrame:fly=>{if(fly>=1)reveal()}});
   state=engine.state;progress(.71);
   canvas.addEventListener('webglcontextlost',fallback,{once:true});
   Promise.all([document.fonts.ready,$('.logo').decode().catch(()=>{}),new Promise(resolve=>{
     const check=()=>{if(!engine||engine.sky.image)resolve();else requestAnimationFrame(check)};check();setTimeout(resolve,3200)
   })]).then(()=>{
     if(!engine)return;
     engine.update(0,reduce?1:0);progress(1);
     setTimeout(()=>{if(!engine)return;body.classList.add('ready');engine.start();if(reduce)reveal()},reduce?0:490)
   }).catch(e=>{console.warn(e);fallback()});
 }catch(err){console.warn(err.message);fallback()}
 $('#skip').onclick=()=>engine?.skip();
 const notify=msg=>{$('#notice').textContent=msg;setTimeout(()=>$('#notice').textContent='',4000)};
 async function toggleSound(){
   try{return await audio.toggle()}catch{notify('Audio is unavailable in this browser.')}
 }
 if(!document.fullscreenEnabled)$('#full').hidden=true;
 $('#full').onclick=async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
   catch{notify('Full screen is unavailable here.')}
 };
 document.onfullscreenchange=()=>$('#full').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen');
 const icons={
   Snow:'<path d="M14 2v24M3.6 8l20.8 12M3.6 20 24.4 8M10 5l4 4 4-4m-8 18 4-4 4 4M4 13l5-1.8L8 6m12 16-1-5.2 5-1.8M4 15l5 1.8L8 22M20 6l-1 5.2 5 1.8"/>',
   Night:'<path d="M22 18A10 10 0 0 1 10 4a10.4 10.4 0 1 0 12 14Z"/><path d="M19 3v6m-3-3h6m1 5v3m-1.5-1.5h3"/>',
   Rain:'<path d="M6 17c-7-4-2-12 3-10 5-8 13-3 13 3 5 0 6 8 0 8H10m0 3-2 4m7-4-2 4m7-4-2 4"/>',
   Clear:'<circle cx="14" cy="14" r="6"/><path d="M14 2v3m0 18v3M2 14h3m18 0h3M5 5l3 3m12 12 3 3M5 23l3-3M20 8l3-3"/>',
   Dawn:'<path d="M2 19h24M6 23h16M7 16a7 7 0 0 1 14 0M14 2v4M4 8l3 2m17-2-3 2"/>',
   Sunset:'<path d="M2 19h24M6 23h16M7 16a7 7 0 0 1 14 0M14 1v6m-3-3 3 3 3-3"/>'
 };
 function closeMenus(){
   all('.choices').forEach(x=>{x.hidden=true;x.previousElementSibling.setAttribute('aria-expanded','false')})
 }
 for(const [id,choices] of Object.entries({weather:['Clear','Rain','Snow'],time:['Dawn','Sunset','Night']})){
   const container=$('#'+id),toggle=container.firstElementChild,menu=container.lastElementChild;
   function sync(){
     toggle.querySelector('em').textContent=state[id];toggle.querySelector('svg').innerHTML=icons[state[id]];
     [...menu.children].forEach(button=>button.setAttribute('aria-pressed',button.textContent===state[id]))
   }
   for(const name of choices){
     let button=document.createElement('button');button.textContent=name;
     button.onclick=()=>{state[id]=name;sync();audio.change(state.weather,false);closeMenus();toggle.focus();engine?.invalidate()};
     menu.append(button);
   }
   toggle.onclick=()=>{
     const open=menu.hidden;closeMenus();menu.hidden=!open;toggle.setAttribute('aria-expanded',open);
     if(open)menu.querySelector('[aria-pressed=true]').focus({preventScroll:true})
   };
   sync()
 }
 listen('pointerdown',e=>{if(!e.target.closest('.selector'))closeMenus()});
 function mobileMenu(open){
   body.classList.toggle('menuOpen',open);$('#menu').setAttribute('aria-expanded',open);
   $('#menu').innerHTML=open?'Close <span>×</span>':'Menu <span>+</span>';closeMenus()
 }
 $('#menu').onclick=()=>mobileMenu(!body.classList.contains('menuOpen'));
 function explore(on){
   if(!engine)return;
   closeMenus();state.explore=on;
   $('#interface').inert=on;$('#explore').hidden=!on;
   body.classList.toggle('exploring',on);
   if(on){
     state.paused=false;$('#instructions').textContent=matchMedia('(pointer:coarse)').matches?'Drag to steer and change speed':'Drag to steer   ·   WASD or arrow keys';
     $('#return').focus({preventScroll:true})
   }else{state.paused=reduce;$('#enter').focus({preventScroll:true})}
   $('#pause').textContent='Pause';$('#pause').setAttribute('aria-pressed',false);engine.invalidate()
 }
 $('#pause').onclick=()=>{
   state.paused=!state.paused;$('#pause').textContent=state.paused?'Resume':'Pause';
   $('#pause').setAttribute('aria-pressed',state.paused);engine.invalidate()
 };
 $('#enter').onclick=()=>explore(true);$('#return').onclick=()=>explore(false);
 function setPanel(active){
   body.classList.toggle('inside',active);
   state.panel=active;stop();audio.change(state.weather,active);
   if(!active)engine?.invalidate();
 }
 function navigate(label){mobileMenu(false);setPanel(true);open(label)}
 const movement=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
 listen('keydown',e=>{
   if(state.panel||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key==='Escape'){
     if(!shown)engine?.skip();else if(state.explore)explore(false);else mobileMenu(false);return
   }
   const k=e.key.toLowerCase();
   if(movement.includes(k)&&engine&&shown){e.preventDefault();state.keys.add(k);engine.invalidate()}
 });
 listen('keyup',e=>state.keys.delete(e.key.toLowerCase()));
 let drag;
 canvas.onpointerdown=e=>{
   if(!shown||e.button!==0)return;
   drag=[e.clientX,e.clientY];if(e.isTrusted)canvas.setPointerCapture(e.pointerId)
 };
 canvas.onpointermove=e=>{
   if(!drag)return;
   state.dragX=(e.clientX-drag[0])/Math.min(innerWidth*.18,140);
   state.dragY=(drag[1]-e.clientY)/Math.min(innerHeight*.17,136);engine?.invalidate()
 };
 function stop(){state.dragX=state.dragY=0;drag=null;state.keys.clear()}
 canvas.onlostpointercapture=stop;listen('blur',stop);
 listen('visibilitychange',()=>{stop();audio.change(state.weather,document.hidden||state.panel)});
 function dispose(){
   listeners.abort();document.onfullscreenchange=null;
   engine?.dispose();engine=null;audio.dispose()
 }
 listen('pagehide',e=>{if(!e.persisted)dispose()});
 return {dispose,navigate,toggleSound,setPanel,explore}
}
