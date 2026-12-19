// Independent filtered noise beds. Create the context only on an explicit sound gesture.
River.soundscape=()=>{
 let ctx,bus,buffer,on=false,mode='Snow',inside=false;
 const layers={};
 function mix(){
   if(!ctx)return;
   const smooth=(g,v,s=.48)=>g.gain.setTargetAtTime(v,ctx.currentTime,s);
   smooth(bus,on?(inside?.11:.48):0,.22);
   smooth(layers.snow,mode==='Snow'?.082:.0);
   smooth(layers.rain,mode==='Rain'?.16:0);
   smooth(layers.wind,mode==='Clear'?.19:.31)
 }
 function build(){
   ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
   buffer=ctx.createBuffer(2,ctx.sampleRate*8,ctx.sampleRate);
   for(let i=0;i<2;i++){
     const a=buffer.getChannelData(i);
     for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1
   }
   function bed(id,f,kind,vol,rate,width){
     let noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();
     noise.buffer=buffer;noise.loop=true;noise.playbackRate.value=rate;
     filter.type=kind;filter.frequency.value=f;filter.Q.value=width;
     g.gain.value=vol;layers[id]=g;noise.connect(filter).connect(g).connect(bus);noise.start(0,Math.random()*6);
     const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.frequency.value=.048+rate*.046;depth.gain.value=f*.26;
     lfo.connect(depth).connect(filter.frequency);lfo.start()
   }
   bed('water',690,'lowpass',.29,.73,.57);bed('wind',224,'bandpass',0,.53,1);
   bed('snow',3600,'bandpass',0,.47,1.7);bed('rain',5500,'bandpass',0,1.14,.73);
   bed('hull',116,'lowpass',.34,.34,1.5)
 }
 function stroke(){
   if(!on||inside)return;
   const when=ctx.currentTime;
   for(let i=0;i<3;i++){
     let s=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter();
     s.buffer=buffer;s.playbackRate.value=.5+Math.random();
     filter.type='bandpass';filter.frequency.value=[370,1270,3970][i];
     const t=when+.068*i;
     g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.38/(i+1),t+.067);
     g.gain.exponentialRampToValueAtTime(.0001,t+1.6);
     s.connect(filter).connect(g).connect(bus);s.start(t,Math.random()*4);s.stop(t+1.7);
   }
 }
 return {async toggle(){if(!ctx)build();await ctx.resume();on=!on;mix();return on},
   change(weather,panel){mode=weather;inside=panel;mix()},stroke,dispose(){ctx?.close()}};
};
