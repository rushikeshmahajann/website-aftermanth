// Geometry helpers. Y is up, the river flows toward negative Z. Units are metres.
window.River = {};
(() => {
 const T=THREE, V=T.Vector3, tau=2*Math.PI;
 function rng(seed) {
   return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 }
 function mesh(parent,geo,mat,x=0,y=0,z=0) {
   const m=new T.Mesh(geo,mat);
   m.position.set(x,y,z);parent.add(m);return m;
 }
 const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g};
 const paint=(color,roughness=.78,map=null)=>new T.MeshStandardMaterial({color,map,roughness,side:T.DoubleSide});
 const box=(p,m,w,h,d,...pos)=>mesh(p,new T.BoxGeometry(w,h,d),m,...pos);
 const oval=(p,m,w,h,d,...pos)=>{let o=mesh(p,new T.SphereGeometry(1,24,16),m,...pos);o.scale.set(w,h,d);return o};
 const Y=new V(0,1,0);
 function joint(o,a,b) {
   let dir=b.clone().sub(a);
   o.position.lerpVectors(a,b,.5);o.scale.y=dir.length();o.quaternion.setFromUnitVectors(Y,dir.normalize());return o
 }
 function beam(p,m,a,b,r,s=r,n=10) {
   return joint(mesh(p,new T.CylinderGeometry(s,r,1,n),m),a,b)
 }
 // Parametric grids include a UV seam. Smooth around the seam on closed profiles.
 function grid(cols,rows,fn,closed=false) {
   const pos=[],uv=[],index=[],g=new T.BufferGeometry();
   for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
     const u=x/cols,v=y/rows,i=x+y*(cols+1);
     pos.push(...fn(u,v,x,y));uv.push(u,v);
     if(x<cols&&y<rows)index.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1);
   }
   g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
   if(closed){
     const n=g.attributes.normal;
     for(let i=0;i<n.count;i+=cols+1){
       let v=new V().fromBufferAttribute(n,i).add(new V().fromBufferAttribute(n,i+cols)).normalize();
       n.setXYZ(i,...v);n.setXYZ(i+cols,...v);
     }
   }
   return g
 }
 // Batch stationary parts per material in parent coordinates.
 function bake(parent) {
   const all=new Map();parent.updateWorldMatrix(true,true);
   const inv=parent.matrixWorld.clone().invert();
   parent.traverse(o=>{
     if(!o.isMesh)return;
     if(!all.has(o.material))all.set(o.material,{position:[],normal:[],uv:[]});
     const dest=all.get(o.material),geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
     geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
     for(let key in dest)for(let num of geo.attributes[key].array)dest[key].push(num);
     geo.dispose();o.geometry.dispose();
   });
   parent.clear();
   all.forEach((data,m)=>{
     const geo=new T.BufferGeometry();
     for(let k in data)geo.setAttribute(k,new T.Float32BufferAttribute(data[k],k==='uv'?2:3));
     mesh(parent,geo,m);
   });
 }
 function texture(size,draw) {
   const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
   const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex
 }
 function grain(wood=false) {
   const random=rng(991);
   return texture(512,(ctx,n)=>{
     let img=ctx.createImageData(n,n);
     const ripples=Array.from({length:n},()=>random());
     for(let i=0;i<n*n;i++){
       const y=i>>9,x=i%512;
       const t=wood? (155+72*ripples[(x+Math.floor(4*Math.sin(y*tau/n+x*.051)+Math.cos(.062*y+x*.19))+n)%n]+28*random()):random()*255;
       img.data.set([t,wood?t:random()*255,wood?t:random()*255,255],4*i)
     }
     ctx.putImageData(img,0,0)
   })
 }
 function bloomTexture(){
   return texture(128,(ctx,n)=>{
     const glow=ctx.createRadialGradient(64,64,0,64,64,64);
     for(let [stop,a] of [[0,1],[.05,.92],[.12,.61],[.24,.28],[.5,.085],[1,0]])glow.addColorStop(stop,'rgba(255,255,255,'+a+')');
     ctx.fillStyle=glow;ctx.fillRect(0,0,n,n)
   })
 }
 function lamp(p,materials,x,y,z,size=1) {
   const {iron,fire,glow}=materials,g=group(p,x,y,z),base=group(g);
   base.scale.setScalar(size);
   mesh(base,new T.CylinderGeometry(.085,.075,.211,8),fire,0,.15,0);
   for(let k=0;k<4;k++) {
     const a=tau*k/4+.78;
     box(base,iron,.012,.22,.012,.081*Math.sin(a),.15,.081*Math.cos(a))
   }
   for(let h of [.032,.266])mesh(base,new T.CylinderGeometry(.102,.1,.03,8),iron,0,h,0);
   mesh(base,new T.CylinderGeometry(.03,.116,.074,8),iron,0,.314,0);
   mesh(base,new T.TorusGeometry(.034,.006,6,14),iron,0,.371,0);
   const s=new T.Sprite(glow);g.add(s);s.position.y=.16*size;s.position.z=.07*size;s.scale.setScalar(size*1.7);
   return {base,s}
 }
 function materials(){
   const map=grain(true),noise=grain();
   return {noise,wood:paint(0x915333,.52,map),dark:paint(0x502e22,.72,map),trim:paint(0xbb8651,.46,map),
     iron:paint(0x261b16,.45),stone:paint(0x595b62),snow:paint(0xe6f3ff),
     fire:new T.MeshBasicMaterial({color:0xffedac,toneMapped:false}),
     glow:new T.SpriteMaterial({map:bloomTexture(),color:0xff7321,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})}
 }
 Object.assign(River,{T,V,tau,rng,mesh,group,paint,box,oval,beam,joint,grid,bake,texture,lamp,materials});
})();
