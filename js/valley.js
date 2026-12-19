(() => {
 const {T,V,tau,rng,group,mesh,grid,beam,box,paint,bake,lamp,glsl}=River;
 const {sin,cos,pow,abs,exp,sqrt,max,min}=Math;
 const period=136;
 const route=d=>3.6*sin(d*tau/period)+1.27*sin(d*tau*2/period);
 const width=d=>6.5+.97*cos(.1*d)+.48*sin(.39*d);
 const bank=(d,s)=>width(d)+.48*sin(.52*d+s)+.15*cos(1.28*d+2*s);
 const hill=(x,d,s)=>{
   const v=max(0,x);
   return -.11+.38*(1-exp(-v*2))+.12*sin(v*1.8-d*.62)*min(v,1)
     +v*(.048+.028*sin(d*.31+s)+.027*sin(v*1.31+s*d*.19))
     +(.42+.31*s)*sin(.18*d+s)*min(1,v*.24)
     +2.29*exp(-((d-34)**2)/21)*min(1,v*.25)
 };
 function buildBridge(scene,M,U) {
   const parent=group(scene,route(34),0,-34),g=group(parent);
   const random=rng(2453),lamps=[];
   const span=7.6;
   const arch=x=>3.58*sqrt(max(0,1-(x/span)**2))-.16;
   const deck=x=>4.24-.0144*x*x;
   const stone=paint(0x444046),masonry=paint(0x756961),edge=paint(0x90817b);
   const veneer=group(g),caps=group(parent);
   // Solid spandrel, overlapping voussoirs, header course and deck.
   for(let s of [-1,1]){
     mesh(g,grid(124,1,(u,v)=>{
       let x=(u-.5)*30;return [x,v?deck(x):arch(x),s*1.05]
     }),stone);
     for(let j=0;j<11;j++){
       for(let x=-15-.4*(j%2);x<15;){
         const w=.55+.38*random(),y=j*.391+.13;
         if(y-.21>arch(x)+.28&&y+.21<deck(x))box(veneer,random()>.6?masonry:M.stone,w-.023,.365,.11,x,y,1.05*s);
         x+=w;
       }
     }
     for(let i=0;i<45;i++){
       const a=(i+.5)*Math.PI/45;
       const x=span*cos(a),y=3.58*sin(a)-.16;
       const w=Math.hypot(span*sin(a),3.58*cos(a))*Math.PI/45;
       box(g,i%3?masonry:edge,w,.508,.267,x,y+.184,1.1*s).rotation.z=Math.atan2(-3.58*cos(a),span*sin(a));
     }
     for(let i=-18;i<=18;i++){
       const x=.82*i;
       box(g,edge,.829,.205,.26,x,deck(x)-.124,1.102*s).rotation.z=-.028*x;
       if(i%2===0){
         box(g,M.dark,.133,.985,.133,x,deck(x)+.46,.933*s);
         box(g,M.trim,.192,.076,.192,x,deck(x)+.954,.933*s);
         box(caps,M.snow,.195,.054,.195,x,deck(x)+1.016,.933*s);
       }
       if(i<18)for(let h of [.35,.79]){
         let a=new V(x,deck(x)+h,.933*s),b=new V(x+.82,deck(x+.82)+h,.933*s);
         beam(g,M.wood,a,b,.065,.065,6);
         if(h>.7)beam(caps,M.snow,a.add(new V(0,.057,0)),b.add(new V(0,.057,0)),.039,.039,5)
       }
     }
   }
   mesh(g,grid(112,1,(u,v)=>{let x=(u-.5)*30;return [x,arch(x),2.11*v-1.055]}),stone);
   mesh(g,grid(112,1,(u,v)=>{let x=(u-.5)*30;return [x,deck(x),2.2*v-1.1]}),masonry);
   const halo=group(parent);
   for(let i=0;i<6;i++){
     let x=(i-2.5)*3.28,y=deck(x)+1.05;
     const src=lamp(halo,M,x,y,.95,1.82);
     src.s.scale.setScalar(6.9);src.s.position.z=.23;
     lamps.push(src.s);
     g.attach(src.base);
   }
   bake(g);bake(caps);g.children.forEach(o=>{o.castShadow=true;o.receiveShadow=true});
   const snowMat=M.snow;snowMat.transparent=true;
   const warm=new T.PointLight(0xff9c41,2,7,2);parent.add(warm);
   return travel=>{
     let z=travel-34;parent.position.z=z>14?z-period:z;
     caps.visible=U.snow.value>.02;snowMat.opacity=U.snow.value;
     lamps.forEach((lamp,i)=>lamp.getWorldPosition(U.lights.value[i]));
     warm.position.set(1.62,5.08,1.5);
   }
 }
 function ground(scene,U,M,small,shader){
   const rand=rng(63529),strips=[];
   const groundMat=shader(`varying vec3 pos; varying vec3 nrm;
     void main(){
       pos=position;nrm=normal;
       #ifdef USE_INSTANCING
         pos=(instanceMatrix*vec4(pos,1.)).xyz;
         nrm=mat3(instanceMatrix)*nrm;
       #endif
       pos=(modelMatrix*vec4(pos,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
     }`,glsl.ground,{rock:{value:0}});
   const stoneMat=new T.ShaderMaterial({vertexShader:groundMat.vertexShader,fragmentShader:groundMat.fragmentShader,uniforms:{...U,rock:{value:1}},side:T.DoubleSide});
   const bladeMat=shader(glsl.grassVertex,glsl.grassFragment);
   let rockGeo=new T.DodecahedronGeometry(1,1);
   let r=rockGeo.attributes.position;
   for(let i=0;i<r.count;i++){
     let v=new V().fromBufferAttribute(r,i);v.multiplyScalar(.93+.13*sin(v.x*13+v.y*7+v.z*19));
     r.setXYZ(i,...v);
   }
   rockGeo.computeVertexNormals();
   for(let start=-20;start<period-20;start+=17){
     let strip=group(scene);strips.push({strip,start});
     for(let s of [-1,1])mesh(strip,grid(36,68,(u,v)=>{
       let d=start+v*17,x=u*u*56-.53;
       return [route(d)+s*(bank(d,s)+x),hill(x,d,s),-d]
     }),groundMat);
     const rocks=new T.InstancedMesh(rockGeo,stoneMat,small?110:190),temp=new T.Object3D();
     strip.add(rocks);
     for(let i=0;i<rocks.count;i++){
       const d=start+rand()*17,x=rand()**2*4.9-.79,s=rand()>.5?1:-1;
       const size=.05+rand()**4*.55;
       temp.position.set(route(d)+s*(bank(d,s)+x),hill(x,d,s)-.016,-d);
       temp.rotation.set(rand()*.46,rand()*tau,rand()*.6);
       temp.scale.set(size*(1+rand()),size*(.37+.45*rand()),size*(.75+rand()));
       temp.updateMatrix();rocks.setMatrixAt(i,temp.matrix)
     }
     const blades=new T.InstancedBufferGeometry(),count=small?7500:20480;
     blades.setAttribute('position',new T.Float32BufferAttribute([-.019,0,0,.019,0,0,-.012,.55,0,.012,.55,0,0,1,0],3));
     blades.setIndex([0,1,2,1,3,2,2,3,4]);
     let values=new Float32Array(count*4);
     for(let i=0;i<count;i++){
       const d=start+rand()*17,s=rand()>.5?1:-1,x=.17+rand()**1.55*9;
       values.set([route(d)+s*(bank(d,s)+x),hill(x,d,s)-.045,-d,rand()],i*4)
     }
     blades.setAttribute('blade',new T.InstancedBufferAttribute(values,4));blades.instanceCount=count;
     const patch=mesh(strip,blades,bladeMat);patch.frustumCulled=false;
     Object.assign(strips.at(-1),{rocks,patch,count});
   }
   return (travel,quality)=>{
     strips.forEach(({strip,start,rocks,patch,count})=>{
       let d=start-travel;
       if(d< -32)d+=period;
       strip.position.z=start-d;strip.visible=d<104;
       patch.visible=d<46;rocks.visible=d<72;
       patch.geometry.instanceCount=Math.floor(count*quality*(d>26?.19:d>11?.54:1));
     })
   }
 }
 function buildWorld(scene,U,M,small) {
   const shader=(vertexShader,fragmentShader,extra={})=>new T.ShaderMaterial({
     uniforms:{...U,...extra},vertexShader:glsl.common+vertexShader,fragmentShader:glsl.common+fragmentShader,side:T.DoubleSide
   });
   const sky=mesh(scene,new T.SphereGeometry(240,48,32),shader(`
     varying vec3 ray;
     void main(){ ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+ray,1.);}`,glsl.sky));
   sky.frustumCulled=false;sky.material.depthWrite=false;sky.renderOrder=-20;
   const worldVertex=`varying vec3 pos; varying vec2 uv0; void main(){
     uv0=uv;pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`;
   const water=mesh(scene,new T.PlaneGeometry(90,164),shader(worldVertex,glsl.water),0,0,-67);water.rotation.x=-Math.PI/2;
   const fog=shader(worldVertex,glsl.fog);fog.transparent=true;fog.depthWrite=false;
   const mist=[];
   for(let i=0;i<7;i++)mist.push(mesh(scene,new T.PlaneGeometry(96,6+i*1.16),fog,cos(3*i)*12,.84,-14-i*11));
   const bridge=buildBridge(scene,M,U),banks=ground(scene,U,M,small,shader);
   const rand=rng(452),count=small?5900:14800,points=[],seeds=[];
   for(let i=0;i<count;i++){
     points.push(rand()*32,rand()*14,rand()*35);seeds.push(rand(),rand(),rand())
   }
   const flakes=new T.BufferGeometry();
   flakes.setAttribute('position',new T.Float32BufferAttribute(points,3));flakes.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));
   const precip=new T.Points(flakes,shader(glsl.fallVertex,glsl.fallFragment));
   precip.material.depthWrite=false;precip.material.transparent=true;precip.frustumCulled=false;precip.renderOrder=4;scene.add(precip);
   return {water,precip,update(travel,q){
     bridge(travel);banks(travel,q);flakes.setDrawRange(0,Math.floor(count*q));
     mist.forEach((o,i)=>o.position.x=cos(3*i)*12+3*sin(U.clock.value*.08+i));
   }}
 }
 Object.assign(River,{buildWorld,route,period});
})();
