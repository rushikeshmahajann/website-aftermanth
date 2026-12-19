(() => {
 const {T,V,rng,buildWorld,materials,createTraveler,route,period}=River;
 const {min,max,sin,cos,exp,abs}=Math,clamp=(x,l,h)=>min(h,max(l,x));
 const mix=(a,b,t)=>a+(b-a)*t;
 const uniforms=object=>Object.fromEntries(Object.entries(object).map(([k,value])=>[k,{value}]));
 function createRenderer(canvas,options){
   const {small,reduced,onHit,onFrame}=options;
   const renderer=new T.WebGLRenderer({canvas,antialias:!small,powerPreference:'high-performance',alpha:false});
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
   renderer.shadowMap.enabled=!small;renderer.shadowMap.type=T.PCFShadowMap;
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.044,360),mirrorCam=camera.clone();
   const rt=new T.WebGLRenderTarget(512,256,{depthBuffer:true});
   const M=materials(),sky=new T.TextureLoader().load(window.valleySky);
   const U=uniforms({clock:0,travel:0,wind:.65,snow:1,rain:0,sun:0,dusk:0,ratio:1,viewSpan:1.66,
     noiseMap:M.noise,mountains:sky,haze:new V(.29,.436,.607),moon:new V(.16,.12,-1),
     hull:new T.Vector4(),lamp:new V(),lights:Array.from({length:6},()=>new V()),
     splashes:Array.from({length:4},()=>new T.Vector4(0,0,0,-100)),mirror:rt.texture,reflected:new T.Matrix4()});
   const world=buildWorld(scene,U,M,small),person=createTraveler(scene,M,U);
   const hemi=new T.HemisphereLight(0xb6d6ff,0x4b6480,.65),key=new T.DirectionalLight(0xb9dcff,2.36);
   scene.add(hemi,key,key.target);
   key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.018;
   Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.3,far:32});key.shadow.camera.updateProjectionMatrix();
   scene.fog=new T.FogExp2(0x719fc9,.014);
   const droplets=new T.BufferGeometry(),coords=new Float32Array(72*3),rand=rng(94);
   const vel=Array.from({length:72},()=>new V(rand()-.5,.24+rand()*1.12,rand()-.5));
   droplets.setAttribute('position',new T.BufferAttribute(coords,3));
   const drops=new T.Points(droplets,new T.PointsMaterial({color:0xd4ebff,size:.019,opacity:.7,transparent:true}));
   scene.add(drops);drops.frustumCulled=false;
   const state={weather:'Snow',time:'Night',explore:false,panel:false,accent:0,dragX:0,dragY:0,keys:new Set(),paused:reduced};
   let quality=1,ratio=1,w,h;
   function resize(){
     w=innerWidth;h=innerHeight;
     ratio=Math.min(devicePixelRatio,small?1.35:1.65,Math.sqrt(2800000/(w*h)))*quality;
     ratio=max(.56,ratio);renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);U.ratio.value=ratio;
     rt.setSize(max(256,Math.floor(w*ratio*.62)),max(200,Math.floor(h*ratio*.62)));
     camera.aspect=w/h;camera.fov=clamp(42+max(0,1.22-camera.aspect)*16,38,57);
     camera.updateProjectionMatrix();
     mirrorCam.projectionMatrix.copy(camera.projectionMatrix);mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
     U.viewSpan.value=max(.94,2*Math.tan(camera.fov*Math.PI/360)*camera.aspect*1.12);
   }
   let t=0,dist=0,phase=-.25,steer=0,offset=0,speed=0,fly=reduced?1:0,free=0,service=0;
   let last=0,frame=0,splashIndex=0,measure=0,frames=0,raf,dirty=2;
   const night=new V(.296,.454,.64),early=new V(.915,.72,.657),late=new V(.812,.485,.425);
   const cool=new T.Color(0xc2deff),warm=new T.Color(0xffca88),evening=new T.Color(0xff823f);
   const ambient=new T.Color(0xb6d6ff),day=new T.Color(0xffe4ca);
   function ease(key,value,f){U[key].value=mix(U[key].value,value,f)}
   function setLighting(f){
     ease('snow',+(state.weather==='Snow'),f);ease('rain',+(state.weather==='Rain'),f);
     ease('sun',+(state.time!=='Night'),f);ease('dusk',+(state.time==='Sunset'),f);
     const a=U.sun.value,b=U.dusk.value;
     U.haze.value.copy(night).lerp(early,a).lerp(late,b);
     U.haze.value.x+=.075*service;
     scene.fog.color.setRGB(...U.haze.value,T.SRGBColorSpace);
     scene.fog.density=.0064+.003*U.snow.value+.006*U.rain.value;
     hemi.color.copy(ambient).lerp(day,a);hemi.intensity=.96+.78*a;
     key.color.copy(cool).lerp(warm,a).lerp(evening,b);key.intensity=3.72+a*1.62-.73*U.rain.value;
     key.position.set(person.boat.position.x+5,7,-9);key.target.position.copy(person.boat.position);
   }
   function reflect(){
     const dir=camera.getWorldDirection(new V());dir.y*=-1;
     mirrorCam.position.copy(camera.position);mirrorCam.position.y*=-1;
     mirrorCam.lookAt(dir.add(mirrorCam.position));mirrorCam.updateMatrixWorld();
     U.reflected.value.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
     world.water.visible=world.precip.visible=drops.visible=false;
     renderer.setRenderTarget(rt);renderer.shadowMap.autoUpdate=frame===0;renderer.render(scene,mirrorCam);
     renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=true;
     world.water.visible=world.precip.visible=true;
   }
   function update(dt,intro){
     let f=1-exp(-dt*2.6),run=!state.paused,delta=run?dt:0;
     const has=(x,y)=>+(state.keys.has(x)||state.keys.has(y));
     const side=clamp(has('d','arrowright')-has('a','arrowleft')+state.dragX,-1,1);
     const ahead=clamp(has('w','arrowup')-has('s','arrowdown')+state.dragY,-1,1);
     const manual=side||ahead;
     if(manual)delta=dt;
     t+=delta;free=mix(free,+state.explore,f);service=mix(service,state.accent,f);
     const cruise=.082+free*1.22;
     speed=mix(speed,ahead>0?cruise+ahead*3.6:ahead<0?2.3*ahead:cruise,f*.69);
     steer=mix(steer,side,f);offset=clamp(offset+delta*steer*2.84,-4.25,4.25);
     const step=speed*delta;
     dist=(dist+step+period)%period;
     phase+=delta*(1.41+.33*abs(speed));
     for(let ring of U.splashes.value)ring.z+=step;
     U.clock.value=t;U.wind.value=.65+.13*sin(.74*t)+.092*cos(.45*t);
     U.travel.value=dist;
     const x=route(dist)+offset;
     person.boat.position.x=x;
     const heading=(route(dist+2)-route(dist-2))*.25;
     person.boat.rotation.y=-Math.atan(heading)-.285*steer;
     person.update(t,phase,speed,tip=>{
       U.splashes.value[splashIndex++%4].set(tip.x,0,tip.z,t);onHit();
     });
     const lastDrop=U.splashes.value[(splashIndex+3)%4],age=t-lastDrop.w;
     if(age<.46){
       vel.forEach((v,i)=>{coords.set([lastDrop.x+v.x*age,.016+age*(v.y-3.25*age),lastDrop.z+v.z*age],3*i)});
       droplets.attributes.position.needsUpdate=true
     }
     world.update(dist,max(.46,quality));setLighting(f);
     // Dolly eases out above the stern. Yaw keeps the traveler left of centre.
     const flyback=1-intro*intro*(3-2*intro),mobile=w/h<.84;
     const lift=flyback*(6.5+3.2*flyback);
     const range=(mobile?8.35:8.8)-1.36*free+12*flyback;
     const cameraX=x-range*heading*.11+(mobile?1.15:2.93)+.047*sin(t*.53)+service*.48;
     const cameraY=(mobile?1.59:1.42)+lift+.025*sin(.884*t)-.22*free;
     camera.position.set(cameraX,cameraY,range);
     const span=2*Math.tan(camera.fov*Math.PI/360);
     const aimX=x+range*span*(mobile?.075:.101)*camera.aspect*(1-.68*free)+.017*sin(t*.435);
     const pitch=span*((mobile?.075:.104)-free*.097)-flyback*.388;
     camera.lookAt(aimX,cameraY+pitch*range,0);
     const direction=camera.getWorldDirection(new V());
     U.moon.value.set(.131*span*camera.aspect-.068,.154-.045*U.sun.value,-1);
     if(mobile)U.moon.value.x=.04;
     if(frame%2===0||quality>.82||intro<1||manual||dirty)reflect();
     drops.visible=age<.46;
     renderer.render(scene,camera);frame++;
     if(dirty>0)dirty--;
   }
   function tick(now){
     raf=requestAnimationFrame(tick);
     const gap=last?(now-last)/1000:0;last=now;
     if(document.hidden||state.panel)return;
     if(state.paused&&fly===1&&!dirty&&!state.keys.size&&!state.dragX&&!state.dragY)return;
     if(fly<1)fly=min(1,fly+gap/4);
     update(min(.105,gap),fly);onFrame(fly);
     if(gap>0&&gap<6&&!state.paused){
       frames++;measure+=gap;
       if(measure>1.6){
         let fps=frames/measure,previous=quality;
         quality=clamp(quality+(fps<32?-.14:fps<47?-.058:fps>57?.04:0),.56,1);
         if(abs(previous-quality)>.01)resize();
         frames=measure=0;
       }
     }
   }
   function invalidate(){dirty=state.paused?110:3}
   function onResize(){resize();invalidate()}
   resize();window.addEventListener('resize',onResize);
   return {state,renderer,sky,update,invalidate,stop(){cancelAnimationFrame(raf)},start(){last=performance.now();raf=requestAnimationFrame(tick)},
     skip(){fly=1;invalidate();onFrame(1)},
     stats(){return {dist,t,fly,offset,steer,speed,quality,phase,frame,weather:U.snow.value,rain:U.rain.value,sun:U.sun.value,dusk:U.dusk.value,strokes:splashIndex}},
     dispose(){
       cancelAnimationFrame(raf);window.removeEventListener('resize',onResize);
       const resources=new Set([M.noise,sky,rt,key.shadow]);
       scene.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map)}});
       resources.forEach(x=>x.dispose());renderer.dispose()
     }};
 }
 River.createRenderer=createRenderer;
})();
