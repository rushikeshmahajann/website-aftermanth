(() => {
 const {T,V,tau,group,mesh,grid,beam,oval,paint,box,bake,lamp,joint}=River;
 const {sin,cos,pow,abs}=Math;
 const beamWidth=t=>.55*pow(Math.max(.0001,1-t*t),.79)+.014;
 function hull(boat,mat){
   const shell=group(boat);
   for(let side of [-1,1]){
     function planking(t,v){
       return [side*beamWidth(t)*(.58+.46*sin(v*1.72)),-.182+.53*v+.27*pow(t,6)*v,2.48*t]
     }
     for(let j=0;j<7;j++){
       const g=grid(3,48,(u,v)=>planking(2*v-1,(j+u)/7));
       mesh(shell,g,j%2?mat.wood:mat.dark);
       mesh(shell,grid(1,48,(u,v)=>{
         let p=planking(2*v-1,(j+.025*u)/7);p[0]+=side*.003;return p
       }),mat.iron);
     }
     for(let j=0;j<=1;j++){
       mesh(shell,grid(8,64,(u,v)=>{
         let [x,y,z]=planking(2*v-1,1);
         return [x+cos(u*tau)*.029,y+sin(u*tau)*.02-j*.048,z]
       },true),j?mat.dark:mat.trim)
     }
     for(let t=-.91;t<.98;t+=.117){
       const p=v=>new V(...planking(t,v));
       for(let i=0;i<3;i++){
         let a=p(i/3),b=p((i+1)/3);a.x-=.015*side;b.x-=.015*side;
         beam(shell,mat.trim,a,b,.017,.017,6)
       }
     }
     const z=2.48*side;
     beam(shell,mat.dark,new V(0,-.08,z-.09*side),new V(0,.694,z+.029*side),.048,.027);
     for(let j=0;j<5;j++)beam(shell,mat.trim,new V(0,.51+.016*j,z-.02*side),new V(0,.522+.016*j,z-.02*side),.05,.05);
     box(shell,mat.wood,beamWidth(.52)*1.9,.045,.24,0,.283,1.3*side)
   }
   for(let j=0;j<9;j++)mesh(shell,grid(1,48,(u,v)=>{
     let t=v*2-1;return [beamWidth(t)*1.35*((j+.985*u)/9-.5),.086+.27*pow(t,6),2.48*t]
   }),j%2?mat.wood:mat.dark);
   // Hand-laid rope on the stern bench
   for(let j=0;j<5;j++){
     let rope=mesh(shell,new T.TorusGeometry(.086+j*.004,.012,6,26),mat.trim,-.16,.32+j*.017,1.3);
     rope.rotation.x=Math.PI/2+.04*sin(j)
   }
   const lantern=lamp(boat,mat,.194,.305,1.34,1.08);
   const candle=new T.PointLight(0xff8a32,3,3.3,1.8);boat.add(candle);candle.position.set(.194,.56,1.34);
   bake(shell);shell.children.forEach(o=>o.receiveShadow=true);
   return {candle,lantern}
 }
 function createTraveler(scene,mat,U){
   const boat=group(scene),{candle,lantern}=hull(boat,mat);
   const root=group(boat,0,.085,-.09),chest=group(root,0,.98,0);
   const cloth=paint(0x1b2436,.85),edge=paint(0x242c3c),skin=paint(0x683e2e),black=paint(0x070910);
   function drape(material,amount) {
     const m=material.clone();
     m.onBeforeCompile=s=>{
       s.uniforms.clock=U.clock;s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',
         '#include <begin_vertex>\n transformed.x+='+amount+'*(1.-uv.y)*(sin(position.z*12.+clock*1.81)+.52*sin(clock*2.75+position.x*21.));');
     };
     m.customProgramCacheKey=()=>amount;return m
   }
   // Sections describe circumference, fall and gathering of the cloth.
   function profile(p,m,rows,flutes=0){
     return mesh(p,grid(72,rows.length-1,(u,v,i,j)=>{
       const [y,w,d,z=0]=rows[j],a=tau*u;
       const fold=1+flutes*(.8*sin(13*a+v*1.1)+.29*sin(21*a-v*2)+.33*cos(7*a));
       return [w*sin(a)*fold,y+flutes*.071*cos(11*a+v),z+d*cos(a)*fold]
     },true),m);
   }
   for(let s of [-1,1]){
     oval(root,black,.064,.065,.15,s*.13,.061,s*.099);
     beam(root,cloth,new V(s*.13,.06,s*.1),new V(s*.09,.72,0),.077,.103)
   }
   profile(root,drape(cloth,'.036'),[[.095,.315,.33,.111],[.13,.313,.337,.105],[.19,.307,.31,.103],[.32,.29,.28,.074],[.45,.257,.24,.052],[.62,.217,.197,.035],[.79,.195,.159,.012],[.96,.168,.127],[1.054,.155,.12]],.088);
   profile(chest,cloth,[[-.021,.17,.136],[.06,.168,.13],[.103,.166,.12],[.165,.179,.125],[.278,.208,.142],[.392,.239,.137],[.456,.243,.133],[.488,.198,.12],[.545,.08,.09]],.046);
   for(let i=0;i<4;i++)oval(chest,i%2?edge:black,.182,.034,.144,0,.019+.025*i,0).rotation.z=.065*sin(i*2);
   profile(chest,edge,[[.47,.125,.115],[.526,.113,.113],[.563,.115,.11]],.02);
   const head=group(chest,0,.546,-.021);
   oval(head,black,.101,.148,.11,0,.108,0);
   oval(head,black,.09,.146,.072,0,.028,-.067);
   // Dumalla: rounded bunga under crossed base turns and overlapping cloth rounds.
   const wrap=group(head),indigo=paint(0x324264),fold=paint(0x1e2b46);
   oval(wrap,fold,.136,.151,.152,0,.211,0);
   const turns=[
     [.094,.124,.149,.045,.056],[.112,.132,.152,-.053,.054],
     [.134,.14,.158,.036,.042],[.158,.144,.162,-.015,.039],
     [.188,.148,.163,.013,.035],[.217,.146,.162,.018,.034],
     [.245,.142,.158,.012,.035],[.273,.135,.151,.009,.034],
     [.3,.126,.139,.005,.033],[.325,.104,.119,.004,.031],[.344,.077,.085,.002,.021]
   ];
   turns.forEach(([h,rx,rz,tilt,band],k)=>{
     mesh(wrap,grid(56,9,(u,v)=>{
       let a=tau*u,b=tau*v,r=.008*cos(b)+.0014*sin(3*b+sin(a*3));
       return [(rx+r)*sin(a),h+tilt*sin(a)-.023*cos(a)+band*sin(b)+.003*sin(a*3+k), (rz+r)*cos(a)]
     },true),k%3===0?indigo:fold);
   });bake(wrap);
   // Two bone IK, hand targets fixed on the shaft throughout the stroke.
   const arms=[-1,1].map(side=>{
     const upper=beam(root,cloth,new V(),new V(0,1,0),.091,.103);
     const lower=beam(root,cloth,new V(),new V(0,1,0),.096,.066);
     const shoulder=oval(root,cloth,.104,.103,.109),elbow=oval(root,cloth,.094,.101,.097);
     const hand=group(root);
     oval(hand,skin,.047,.068,.042);for(let j=0;j<4;j++)oval(hand,skin,.037,.012,.031,.023,j*.024-.036,.016);
     return (a,b)=>{
       const d=b.clone().sub(a),l=d.length();d.normalize();
       const pole=new V(side*1.25,-.66,.56);pole.addScaledVector(d,-d.dot(pole)).normalize();
       const middle=a.clone().lerp(b,.51).addScaledVector(pole,Math.sqrt(Math.max(.002,.335**2-l*l*.25)));
       shoulder.position.copy(a);elbow.position.copy(middle);hand.position.copy(b);
       joint(upper,a,middle);joint(lower,middle,b)
     }
   });
   const paddle=group(root);
   beam(paddle,mat.trim,new V(),new V(0,-1.73,0),.021,.024);
   oval(paddle,mat.wood,.069,.027,.029,0,.008,0);
   const blade=profile(paddle,mat.wood,[[-2.14,.008,.012],[-2.125,.069,.016],[-2.086,.091,.019],[-1.86,.085,.018],[-1.68,.047,.021],[-1.55,.02,.02]]);
   blade.rotation.y=.4;
   root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
   let old=0;
   function update(t,phase,speed,hit){
     let pull=sin(phase),lift=Math.max(0,-cos(phase)),roll=.014*sin(t*1.51)+.021*pull;
     boat.rotation.z=roll;boat.rotation.x=.011*cos(t*1.23);
     boat.position.y=.012*sin(t*2.03);
     chest.rotation.set(-.118+.074*pull,-.19*pull-.04,-.055-.033*lift);
     head.rotation.y=.06*pull;wrap.rotation.z=.008*sin(2.11*t);
     chest.updateMatrix();
     const top=new V(.093+.038*pull,1.506+.20*lift,-.369+.09*pull);
     const dir=new V(.406+.167*lift,-.912+.15*lift,.34*pull+.032).normalize();
     paddle.position.copy(top);paddle.quaternion.setFromUnitVectors(new V(0,-1,0),dir);
     arms.forEach((arm,i)=>arm(new V(i?.219:-.219,.418,0).applyMatrix4(chest.matrix),top.clone().addScaledVector(dir,i?.581:.008)));
     const tip=paddle.localToWorld(new V(0,-2.14,0));
     if(tip.y<=0 && old>0)hit(tip);
     old=tip.y;
     candle.intensity=1.86+.19*sin(t*15)+.066*sin(t*46);
     lantern.s.scale.setScalar(1.94+.05*cos(t*11));
     U.hull.value.set(boat.position.x,boat.position.z,boat.rotation.y,speed);
     U.lamp.value.copy(candle.getWorldPosition(new V()));
   }
   return {boat,update}
 }
 River.createTraveler=createTraveler;
})();
