// Real MP3 decoding/playback through every prescribed step. Only media rate and
// exercise-clock waits are accelerated; no fake Audio or speech completions.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {validateArchive} from './archive-schema.js';
import {programmes,phases} from './data.js';
const archived=Number(process.env.PROGRAMME||0);
assert.ok(Number.isInteger(archived)&&programmes[archived]);
const sets=process.env.TEST_SETS==='1';
const fixture=sets?validateArchive(JSON.parse(await readFile('tests/recorded-sets.json'))).programmes[0]:archived?{...programmes[archived]}:null;
if(fixture)fixture.finish=JSON.parse(await readFile('audio/elevenlabs/manifest.json')).clips['Your guided routine is finished. Well done for taking time to move gently.'];
const root=resolve('.');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.mp3':'audio/mpeg','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://local').pathname);const path=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!path.startsWith(root+sep))throw Error('outside root');const bytes=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'});res.end(bytes)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=process.env.GENTLE_MOVEMENT_URL||'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,...(process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'}}:{})});
const sleep=()=>new Promise(r=>setTimeout(r,35));
try{
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'});
 await context.addInitScript(({fixture,sets})=>{
  if(!localStorage.getItem('gentle-motion-v1'))localStorage.setItem('gentle-motion-v1',JSON.stringify({active:fixture?.id||'robins-2026-10-22',session:null,history:[],custom:sets?[fixture]:[],settings:{voice:true,voiceProvider:'elevenlabs',speed:1,dark:false,font:1,reminders:false,times:[]}}));
  window.__finish=fixture?fixture.finish:'VO039.mp3';
  window.__audio=[];window.__played=[];window.__tts=0;
  speechSynthesis.speak=()=>{window.__tts++};
  const NativeAudio=window.Audio;
  window.Audio=function(src){const a=new NativeAudio(src);window.__audio.push(a);a.addEventListener('playing',()=>window.__played.push(a.src),{once:true});return a};
  const rate=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'playbackRate');
  Object.defineProperty(HTMLMediaElement.prototype,'playbackRate',{get:rate.get,set(){rate.set.call(this,8)}});
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   window.__played.push('web-audio');
   this.playbackRate.value=5;
   return start.apply(this,args);
  };
 },{fixture,sets});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')console.log('Browser:',m.text())});
 await page.clock.install({time:new Date('2026-10-24T01:00:00Z')});
 const appResponse=page.waitForResponse(r=>new URL(r.url()).pathname==='/app.js'&&r.ok());
 await page.goto(base+'/#today');
 const servedApp=await (await appResponse).body();
 assert.equal(createHash('sha256').update(servedApp).digest('hex'),createHash('sha256').update(await readFile('app.js')).digest('hex'),'The browser must load the tested app version before the session begins');
 // Wait for the actual complete offline installation before testing a session.
 console.log('Loaded',base);
 await page.evaluate(()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Offline installation timeout')),30000))]));console.log('Offline pack ready');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 async function runSession(label){
  await page.getByRole('button',{name:/Start Auto Mode/}).click();
  if(!fixture)await page.getByRole('button',{name:'↻ Hear instructions',exact:true}).click();
  let paused=false,iterations=0,prior=[];const end=Date.now()+180000;
  while(Date.now()<end){
   const info=await page.evaluate(()=>({saved:JSON.parse(localStorage.getItem('gentle-motion-v1')),now:Date.now(),active:window.__audio.some(a=>!a.paused&&!a.ended),tts:window.__tts}));
   assert.equal(info.tts,0,'Recorded mode must never invoke native TTS');
   const s=info.saved.session;if(!s)break;

   assert.equal(s.paused,false,'Unexpected pause: '+await page.locator('#notice').innerText());
   if(!paused&&s.autoUntil&&s.autoStage==='moving'){
    await page.getByRole('button',{name:'⏸ Pause',exact:true}).click();
    const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('gentle-motion-v1')).session.step);
    if(sets){
     assert.equal(info.tts,0);
     prior=await page.evaluate(()=>window.__played);
     await page.reload();
     await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
    }
    await page.clock.runFor(15000);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('gentle-motion-v1')).session.step),before);
    await page.getByRole('button',{name:'Resume',exact:true}).click();paused=true;continue;
   }
   if(s.autoUntil&&!info.active){
    let remaining=s.autoUntil-info.now;
    // Exercise hold reminders must also decode/play before the hold finishes.
    if(remaining>10500&&!s.tenSecondReminder)remaining-=10000;
    await page.clock.runFor(Math.max(500,remaining+500));iterations++;
   }else await sleep();
  }
  // The history entry is saved before the asynchronous completion cue.
  await page.waitForFunction(()=>window.__audio.some(a=>a.ended&&a.src.endsWith('/'+window.__finish)),null,{timeout:20000});
  const result=await page.evaluate(()=>({state:JSON.parse(localStorage.getItem('gentle-motion-v1')),tts:window.__tts,played:window.__played}));
  result.played.unshift(...prior);
  assert.equal(result.state.session,null,'The whole routine must finish');
  const record=result.state.history.at(-1);
  assert.equal(record.status,'complete');assert.equal(record.results.length,sets?12:programmes[archived].exercises.length);
  if(sets){
   assert.deepEqual(record.results.map(r=>r.holdSeconds),[60,60,60,0,0,0,10,10,10,10,10,10]);
   assert.deepEqual(record.results.map(r=>r.steps),[1,1,1,...Array(9).fill(10)]);
   const count=file=>result.played.filter(url=>url.endsWith('/'+file+'.mp3')).length;
   assert.equal(count('set'),12);
   assert.equal(count('knee-hugs'),1);
   for(const id of ['left','right','hamstring','pelvic-tilt'])assert.equal(count(id),1,id);
  }else{
   const exercises=programmes[archived].exercises;
   assert.deepEqual(record.results.map(r=>r.steps),exercises.map(e=>phases(e).length));
   assert.deepEqual(record.results.map(r=>r.holdSeconds),exercises.map(e=>phases(e).reduce((sum,p)=>sum+(p.seconds||0),0)));
  }
  assert.equal(result.tts,0);assert.ok(result.played.length>=(archived?record.results.length:50),'Must really start complete recorded cues');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({label,history:result.state.history.length,recordedPlaybackStarts:result.played.length,nativeTTS:result.tts,exerciseSteps:record.results.map(r=>r.steps),holdSeconds:record.results.map(r=>r.holdSeconds),clockAdvances:iterations}));
  return result;
 }
 await runSession(sets?'sets online':'online');
 await page.locator('nav a[href="#today"]').click();
 await context.setOffline(true);await page.reload();
 await page.getByRole('button',{name:/Start Auto Mode/}).waitFor();
 await runSession(sets?'sets offline':'offline after reload');
 await context.setOffline(false);
 // A missing clip pauses rather than skipping the instruction or using phone TTS.
 const failureContext=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await failureContext.addInitScript(()=>{window.__tts=0;speechSynthesis.speak=()=>window.__tts++});
 const failurePage=await failureContext.newPage();
 await failurePage.route('**/audio/elevenlabs/VO021.mp3',r=>r.abort());
 await failurePage.clock.install({time:new Date('2026-10-24T01:00:00Z')});
 await failurePage.goto(base+'/?voicebank=off#today');
 await failurePage.getByRole('button',{name:/Start Auto Mode/}).click();
 await failurePage.getByRole('button',{name:'Resume',exact:true}).waitFor();
 assert.equal(await failurePage.evaluate(()=>window.__tts),0);
 assert.match(await failurePage.locator('#notice').innerText(),/Recording unavailable/);
 await failureContext.close();
 console.log('Missing audio safely pauses; online/offline complete sessions passed');
 await context.close();
}finally{await browser.close();await new Promise(r=>server.close(r))}
