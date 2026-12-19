// Offline Playwright suite. No requests leave the browser. Run with npm run test:browser.
const {launch}=require('./preview.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve('index.html')).href;
const checkDir=process.env.QA_DIR||os.tmpdir();
const shot=(p,name)=>p.screenshot({path:path.join(checkDir,'river-'+name+'.png'),timeout:30000});
const errors=[];
async function setup(b,width,height,fallback=false){
 const p=await b.newPage({viewport:{width,height},hasTouch:width<800});
 p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)});
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('503')){console.warn(m.text());errors.push(m.text())}});
 if(fallback)await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null});
 await p.goto(url);
 return p
}
async function trial(run){
 const b=await launch();try{await run(b)}finally{await b.close()}
}
async function navigation(b){
 const p=await setup(b,1240,790,true);
 await p.waitForSelector('.shown.fallback');
 await p.evaluate(()=>{document.getAnimations().forEach(a=>a.finish())});
 await shot(p,'fallback');
 const click=s=>p.locator(s).first().click({timeout:6000});
 const open=label=>p.locator('nav button').filter({hasText:new RegExp('^'+label,'i')}).click({timeout:6000});
 await open('Work');assert.equal(await p.locator('.project').count(),4);await p.waitForTimeout(820);await shot(p,'work');
 await click('[data-project=crossing]');await p.waitForTimeout(860);
 await shot(p,'project');
 console.log('Video capability',await p.evaluate(()=>document.querySelector('video').canPlayType('video/mp4')));
 await p.evaluate(async()=>{const v=document.querySelector('video');v.muted=true;await v.play()});
 await p.waitForFunction(()=>document.querySelector('video').currentTime>0,null,{timeout:6000});
 await p.keyboard.press('Escape');
 await click('[data-filter="Graphic Design"]');assert.equal(await p.locator('.project').count(),1);await click('#close');
 for(let route of ['Motion','Film','Design','Digital']){
   await open(route);assert((await p.locator('.project').count())>0);await click('#close')
 }
 await open('About');await p.waitForTimeout(810);await shot(p,'about');await click('[data-open=services]');
 for(let j=0;j<4;j++){await click('[data-service="'+j+'"]');assert(await p.isVisible('[data-service="'+j+'"]+div'))}
 await shot(p,'services');await click('[data-open=contact]');await p.waitForTimeout(900);await shot(p,'contact');
 await click('[type=submit]');assert.equal(await p.evaluate(()=>document.querySelector('form').checkValidity()),false);
 await click('#close');
 for(const [w,h] of [[1024,768],[768,1024],[390,844],[320,568],[844,390]]){
   await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);
   const size=await p.locator('h1').boundingBox();assert(size.width<=w&&size.x>=0);
   if(await p.isVisible('#menu'))await click('#menu');
   if(w===390){await p.waitForTimeout(800);await shot(p,'phone-menu')}
   await open('Contact');await p.waitForTimeout(700);
   if(w===390)await shot(p,'phone-contact');
   const over=await p.evaluate(()=>{let el=document.getElementById('page');return el.scrollWidth-el.clientWidth});
   assert.equal(over,0,'Form width at '+w);await click('#close')
 }
 console.log('PASS fallback, navigation, project video, filtering, chapters, responsive layout')
}
async function fields(b){
 const p=await b.newPage();
 await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null});
 let payload,status=503;
 await p.route('https://after.test/**',async route=>{
   const name=new URL(route.request().url()).pathname;
   if(name==='/api/enquiry'){
     payload=route.request().postDataJSON();return route.fulfill({status,json:{ok:status===201}})
   }
   return route.fulfill({path:path.join(process.cwd(),name==='/'?'index.html':name)})
 });
 await p.goto('https://after.test/');
 await p.locator('nav button').last().click();await p.fill('[name=name]','QA');await p.fill('[name=email]','local@example.test');
 await p.selectOption('[name=type]','Graphic design');await p.fill('textarea','Testing offline form behaviour');
 await p.click('[type=submit]');await p.waitForSelector('#feedback:text("could not")');
 status=201;await p.click('[type=submit]');await p.waitForSelector('#feedback:text("Thank you")');
 assert.equal(payload.name,'QA');assert.equal(await p.inputValue('[name=name]'),'');
 console.log('PASS form validation, simulated failure, retry and success')
}
async function webgl(b){
 const p=await setup(b,680,455);
 const run=fn=>p.evaluate(fn);
 const stats=()=>run(()=>engine.stats());
 await p.waitForFunction(()=>window.engine?.stats().frame>0);
 await shot(p,'loading');
 await p.waitForFunction(()=>document.body.classList.contains('shown'),null,{timeout:45000});
 console.log('INTRO',await stats());assert.equal((await stats()).fly,1);
 await p.waitForTimeout(1200);
 await run(()=>engine.stop());
 await shot(p,'landscape');
 const step=dt=>p.evaluate(t=>{engine.update(t,1);return engine.stats()},dt);
 const key=async k=>{await p.keyboard.down(k);const result=await step(.26);await p.keyboard.up(k);return result};
 assert((await key('w')).speed>1);assert((await key('ArrowDown')).speed<1);
 assert((await key('d')).steer>0);assert((await key('ArrowLeft')).steer<0);
 await p.mouse.move(300,200);await p.mouse.down();await p.mouse.move(510,140);
 assert((await step(.4)).steer>0);await p.mouse.up();
 await p.locator('#sound').click();assert.equal(await p.getAttribute('#sound','aria-pressed'),'true');await p.locator('#sound').click();
 const choose=async(id,option)=>{
   await p.locator('#'+id+'>button').click();
   await p.locator('#'+id+' .choices button').filter({hasText:option}).click()
 };
 for(const time of ['Night','Sunset','Dawn']){
   await choose('time',time);
   for(const weather of ['Snow','Rain','Clear']){
     await choose('weather',weather);const obs=await step(1.8);
     assert.equal(Math.round(obs.weather),+(weather==='Snow'));assert.equal(Math.round(obs.rain),+(weather==='Rain'));
     assert.equal(Math.round(obs.sun),+(time!=='Night'));assert.equal(Math.round(obs.dusk),+(time==='Sunset'));
     if(weather==='Rain')await shot(p,time)
   }
 }
 await p.click('#enter');assert(await p.isVisible('#return'));await p.click('#pause');assert.equal(await p.textContent('#pause'),'Resume');
 await p.click('#pause');await p.click('#return');assert(await p.isHidden('#explore'));
 console.log('PASS keyboard, mouse, sound, 9 environments, explore controls',await stats());
}
async function mobile(b){
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
 await p.goto(url);await p.waitForSelector('.shown');await p.evaluate(()=>engine.stop());
 assert.equal(await p.evaluate(()=>engine.stats().fly),1);
 await shot(p,'reduced');
 await p.tap('#enter');
 const c=p.locator('canvas');
 await c.dispatchEvent('pointerdown',{pointerType:'touch',pointerId:1,clientX:155,clientY:440,button:0});
 await c.dispatchEvent('pointermove',{pointerType:'touch',pointerId:1,clientX:245,clientY:323});
 const state=await p.evaluate(()=>{engine.update(.45,1);return engine.stats()});assert(state.steer>0&&state.speed>1);
 await c.dispatchEvent('lostpointercapture',{pointerType:'touch',pointerId:1});
 await p.tap('#return');await p.tap('#menu');await p.locator('nav button').first().tap();assert(await p.isVisible('dialog'));
 console.log('PASS reduced motion and simulated touch steering')
}
(async()=>{
 const tests={navigation,fields,webgl,mobile};
 for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(tests)){
   try{await trial(tests[name])}catch(err){console.error(name,err);process.exitCode=1}
 }
 assert.deepEqual(errors,[])
})();
