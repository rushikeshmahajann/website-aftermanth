// GLSL kept in classic script strings so index.html works over file:// too.
River.glsl={};
River.glsl.common=`
 uniform float clock, snow, rain, sun, dusk, travel, wind;
 uniform sampler2D noiseMap;
 uniform vec3 haze;
 float sat(float n){return clamp(n,0.,1.);}
 float noise2(vec2 p){return texture2D(noiseMap,(p+.5)/512.).r;}
 float fb(vec2 p){return .53*noise2(p)+.29*noise2(p*2.07)+.13*noise2(p*4.17)+.05*noise2(p*8.39);}
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 vec3 srgb(vec3 x){return pow(max(vec3(0.),x),vec3(.45455));}
 vec3 atmosphere(vec3 col,vec3 p,float dist){
   float mist=1.-exp(-max(0.,dist-6.)*(.013+.009*snow+.016*rain));
   return mix(col,haze,mist*.94);
 }
`;
River.glsl.sky=`
 uniform sampler2D mountains;
 uniform float viewSpan;
 uniform vec3 moon;
 varying vec3 ray;
 void main(){
   vec3 d=normalize(ray);
   vec2 k=d.xy/max(.01,-d.z);
   vec2 uv=vec2(.5+atan(k.x+.063)/(2.*atan(.64*viewSpan)),.042+(k.y-.014)*2.43);
   vec3 c=texture2D(mountains,clamp(uv,.002,.998)).rgb;
   c=mix(c,vec3(.006,.029,.068),smoothstep(.893,1.035,uv.y));
   float brightness=dot(c,vec3(.21,.65,.14));
   float nearSky=smoothstep(.09,.23,k.y+.08*(1.-abs(uv.x-.5)*2.));
   vec3 morning=mix(vec3(.22,.31,.48),vec3(1.,.74,.57),sat(2.7*brightness));
   vec3 evening=mix(vec3(.21,.13,.31),vec3(1.,.485,.238),sat(3.1*brightness));
   vec3 light=mix(morning,evening,dusk);
   c=mix(c,light*(.54+brightness*1.05+.18*nearSky),sun);
   float radius=distance(d,normalize(moon));
   vec3 tint=mix(vec3(.66,.858,1.),mix(vec3(1.,.83,.56),vec3(1.,.49,.2),dusk),sun);
   float disc=1.-smoothstep(.0145,.0157,radius);
   float halo=.26*exp(-radius*13.)+.22*exp(-radius*39.)+.18*exp(-radius*84.);
   c+=halo*tint;
   c=mix(c,mix(vec3(.97,1.,1.),vec3(1.,.9,.59),sun)*(.84+.23*fb(k*320.)),disc);
   c=mix(c,haze,.5*rain);
   c=mix(haze,c,smoothstep(-.045,.056,k.y));
   c+=.007*(hash(gl_FragCoord.xy)-.5);
   gl_FragColor=vec4(c,1.);
 }`;
River.glsl.ground=`
 varying vec3 pos; varying vec3 nrm;
 uniform float rock;
 void main(){
   vec3 p=pos-vec3(0.,0.,travel);
   float grit=fb((p.xz+p.y*vec2(.8,1.2))*27.);
   float patches=fb(p.xz*1.26);
   float slope=abs(normalize(nrm).y);
   float white=snow*smoothstep(.47,.86,slope*.55+patches*.4+grit*.36-.21*rock)
                 *smoothstep(.005,.17,pos.y);
   vec3 grass=mix(vec3(.036,.077,.081),vec3(.345,.355,.185),sun);
   vec3 granite=mix(vec3(.052,.087,.139),vec3(.29,.236,.22),sun);
   vec3 ice=mix(vec3(.255,.39,.545),vec3(.96,.783,.73),sun);
   vec3 c=mix(mix(grass,granite,max(rock,1.-smoothstep(.03,.23,pos.y))),ice,white);
   float key=max(.0,dot(normalize(nrm),normalize(vec3(.34,.74,-.41))));
   c*=(.21+key*.49+.18*slope)*(.36+.52*grit+.73*patches);
   c*=1.-rain*.28;
   c+=rain*pow(slope,13.)*vec3(.11,.14,.18)*grit;
   gl_FragColor=vec4(atmosphere(c,pos,length(cameraPosition-pos)),1.);
 }`;
River.glsl.grassVertex=`
 attribute vec4 blade;
 varying float h,seed,dist;
 void main(){
   vec3 p=blade.xyz+modelMatrix[3].xyz;
   dist=length(p-cameraPosition);
   seed=blade.w;h=position.y;
   float a=seed*68.;
   float wave=sin(1.8*p.x+.59*p.z-clock*2.2)+.35*sin(4.*p.x+p.z*2.-clock*3.);
   float lean=wind*(.55+.4*wave)+.41*cos(a);
   float len=(.115+.4*seed)*(1.-snow*.26);
   p+=vec3(position.x*cos(a)+lean*h*h*len,h*len,position.x*sin(a)+.36*h*h*len*sin(a));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
River.glsl.grassFragment=`
 varying float h,seed,dist;
 void main(){
   vec3 c=mix(vec3(.072,.142,.17),vec3(.55,.54,.194),sun);
   c=mix(c,mix(vec3(.42,.565,.767),vec3(.99,.89,.775),sun),snow*smoothstep(.41,1.09,h+.24*seed));
   c*=(.18+.81*h)*(.35+.79*seed);
   gl_FragColor=vec4(atmosphere(c,vec3(0.),dist),1.);
 }`;
River.glsl.fog=`
 varying vec2 uv0;varying vec3 pos;
 void main(){
   float nu=fb(pos.xy*vec2(.18,.6)+vec2(-clock*.153,pos.z*.53));
   float edge=sin(uv0.x*3.14159)*sin(uv0.y*3.14159);
   gl_FragColor=vec4(haze*1.12,edge*smoothstep(.16,.81,nu)*(.37+.26*rain+.13*snow));
 }`;
River.glsl.fallVertex=`
 attribute vec3 seed;
 varying float opacity,stretch;
 uniform float ratio;
 void main(){
   float isRain=step(seed.z,rain);
   stretch=isRain;
   float speed=mix(.49+.49*seed.x,11.+seed.x*2.,isRain);
   vec3 p=position;
   p.x=mod(p.x+clock*wind*.55+sin(clock*.78+14.*seed.y+p.z)*.39,32.)-16.;
   p.y=mod(p.y-clock*speed,14.);
   p.z=mod(p.z+travel,35.)-35.;
   vec4 v=viewMatrix*vec4(p+vec3(cameraPosition.x,0.,cameraPosition.z),1.);
   gl_Position=projectionMatrix*v;
   float s=.5+seed.y*seed.y;
   float near=1.-smoothstep(0.,4.,-v.z);
   gl_PointSize=ratio*clamp((23.+near*16.)*s/max(.5,-v.z),1.,11.)*(1.+isRain*2.6);
   opacity=(1.-smoothstep(17.,36.,-v.z))*smoothstep(.6,2.,-v.z)*smoothstep(.0,.28,p.y);
   opacity*=mix(.21+.72*seed.x,.55,isRain)*(.07+.93*step(seed.z,snow+rain));
   opacity*=1.-.68*near;
 }`;
River.glsl.fallFragment=`
 varying float opacity,stretch;
 void main(){
   vec2 p=gl_PointCoord-.5;
   p.x-=p.y*.128*stretch;p.x*=1.+stretch*10.;
   float a=(1.-smoothstep(.08,.49,length(p)))*opacity;
   gl_FragColor=vec4(mix(vec3(.82,.91,1.),vec3(1.,.94,.79),sun),a);
 }`;
