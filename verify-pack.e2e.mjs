// Compare every served recording with the release inventory. Play to completion
// in Chromium, including clips not reached by the representative programmes.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {inventory} from './scripts/audio-inventory.mjs';
const root=process.env.GENTLE_MOVEMENT_URL||'https://gentle-movement.vercel.app';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 const page=await browser.newPage({serviceWorkers:'block'});
 await page.goto(root+'/#settings');
 await page.getByRole('button',{name:'Hear a coaching count'}).click();
 const result=await page.evaluate(async files=>{
  const context=new AudioContext();
  await context.resume();
  const entries=Object.entries(files);
  let played=0;
  async function worker(){
   while(entries.length){
    const [file,hash]=entries.pop();
    const response=await fetch('/'+file,{cache:'no-store'});
    if(!response.ok)throw Error(file+' '+response.status);
    const bytes=await response.arrayBuffer();
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==hash)throw Error(file+' changed');
    const buffer=await context.decodeAudioData(bytes);
    if(buffer.duration<=0||!buffer.getChannelData(0).some(x=>Math.abs(x)>.005))throw Error('Silent '+file);
    const source=context.createBufferSource();
    source.buffer=buffer;
    source.playbackRate.value=8;
    source.connect(context.destination);
    await new Promise(resolve=>{source.onended=resolve;source.start()});
    played++;
   }
  }
  await Promise.all(Array.from({length:5},worker));
  await context.close();
  return played;
 },inventory());
 assert.equal(result,Object.keys(inventory()).length);
 console.log(root,result,'recordings matched, decoded, non-silent and played through');
}finally{await browser.close()}
