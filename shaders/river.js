River.glsl.water=`
 uniform sampler2D mirror;
 uniform mat4 reflected;
 uniform vec4 hull;
 uniform vec3 lamp;
 uniform vec4 splashes[4];
 uniform vec3 lights[6];
 uniform vec3 moon;
 varying vec3 pos;
 float ring(vec2 offset,float age){
   float r=length(offset)-age*.54;
   return sin(r*62.)*exp(-abs(r)*13.)*sat(1.-age*.54)*smoothstep(.0,.08,age);
 }
 float rainDrops(vec2 p){
   vec2 cell=floor(p),f=fract(p)-.5;
   float rand=hash(cell),t=fract(rand*42.+clock*1.93);
   float r=length(f-.21*vec2(sin(rand*60.),cos(rand*37.)))-t*.374;
   return sin(r*88.)*exp(-abs(r)*18.)*(1.-t)*smoothstep(.07,.18,t);
 }
 // Vertical streaks from light sources break into glints along short waves.
 vec3 glint(vec3 light,vec3 eye,float rough,float power){
   vec3 diff=light-cameraPosition;
   diff.y=-light.y-cameraPosition.y;
   vec3 r=normalize(diff);
   float horiz=abs(eye.x*r.z-r.x*eye.z+rough*.016);
   float lengthwise=abs(eye.y-r.y+rough*.082);
   float spread=.006+power*.013;
   float response=exp(-horiz/spread-lengthwise*8.)*max(0.,dot(eye,r));
   return power*vec3(1.,.477,.135)*response*(.65+sat(rough*2.8+.21));
 }
 void main(){
   float dist=distance(cameraPosition,pos);
   vec3 eye=normalize(pos-cameraPosition);
   vec2 p=pos.xz-vec2(0.,travel);
   vec2 d=pos.xz-hull.xy;
   d=mat2(cos(hull.z),sin(hull.z),-sin(hull.z),cos(hull.z))*d;
   float cut=pow(max(0.,1.-d.y*d.y/6.15),.79)*.543;
   
   float t=clock;
   vec2 drift=vec2(.56*t,-.89*t);
   vec2 ripples=(texture2D(noiseMap,(p*vec2(4.,14.)+drift)/512.).rg-.5)*.65;
   ripples+=texture2D(noiseMap,(p*vec2(1.95,6.)-drift*.78)/512.).bg-.5;
   ripples+=(texture2D(noiseMap,(p*vec2(13.,46.)+drift*2.1)/512.).br-.5)*.38;
   float crest=abs(d.x)-.29*(d.y+2.32)-.12*sin(d.y*1.41);
   float wake=exp(-abs(crest)*4.7)*smoothstep(-2.5,.14,d.y)*exp(-.19*max(.0,d.y));
   float slope=sin(crest*35.+ripples.x*1.3+clock*2.)*wake;
   float impact=0.;
   for(int i=0;i<4;i++){
     vec4 s=splashes[i];float age=t-s.w;
     if(age<2.)impact+=ring(pos.xz-s.xz,age);
   }
   if(rain>.001)impact+=rain*(rainDrops(p*1.65)+rainDrops(p*2.44+.4));
   ripples+=vec2(slope*.63,impact+slope*.65);
   vec4 proj=reflected*vec4(pos,1.);
   vec2 st=proj.xy/proj.w*.5+.5;
   float rough=ripples.y+.34*ripples.x;
   vec2 offset=ripples*vec2(.012,.046)*(1.+rain*.4);
   vec3 reflection=texture2D(mirror,clamp(st+offset,.002,.998)).rgb;
   float fresnel=pow(sat(1.+eye.y+.11*rough),3.);
   // Shallow riverbed caustics refracted by the moving surface normal.
   vec2 bed=p*6.+ripples*1.4;
   float pebbles=fb(bed);
   vec3 deep=mix(vec3(.016,.059,.103),vec3(.105,.219,.253),sun)*(.6+.7*pebbles);
   vec3 color=mix(deep,reflection,.27+.58*fresnel);
   float shadow=smoothstep(.26,1.06,length(d*vec2(1.,.32)));
   color*=.34+.62*shadow;
   color+=vec3(.22,.375,.49)*(max(0.,rough)*.22+.52*abs(impact)+wake*(.11+abs(rough)*.28));
   float streak=exp(-abs(eye.x-normalize(moon).x+.023*ripples.x)*24.);
   color+=mix(vec3(.52,.74,.96),vec3(1.,.54,.24),sun)*streak*(.12+.69*pow(sat(rough+.41),4.));
   for(int i=0;i<6;i++)color+=glint(lights[i],eye,rough,.34)*smoothstep(0.,3.,lights[i].y-pos.y);
   color+=glint(lamp,eye,rough,.93)*sat(shadow+.23);
   color+=.015*(hash(gl_FragCoord.xy)-.5);
   gl_FragColor=vec4(mix(color,haze,smoothstep(48.,158.,dist)),1.);
 }`;
