import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:393,height:852}});
 await context.addInitScript(()=>{
  const Native=window.Audio;window.musicPlayers=[];
  window.Audio=function(src){const a=new Native(src);if(src?.startsWith('./audio/chill/'))window.musicPlayers.push(a);return a};
 });
 const page=await context.newPage();
 await page.goto('http://127.0.0.1:8080/#settings');
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});
 await page.reload();
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.locator('#chill-style').selectOption('piano');
 await page.getByRole('button',{name:'Preview music (20 sec)'}).click();
 await page.waitForFunction(()=>window.musicPlayers.at(-1)?.currentTime>.1);
 for(const style of ['ambient','rain','forest','ocean']){
  await page.locator('#chill-style').selectOption(style);
  await page.waitForFunction(s=>window.musicPlayers.at(-1)?.src.endsWith('/'+s+'.mp3')&&window.musicPlayers.at(-1).currentTime>.1,style);
  assert.ok(await page.evaluate(()=>window.musicPlayers.slice(0,-1).every(a=>a.paused)));
 }
 await page.locator('#chill-volume').evaluate(el=>{el.value='60';el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))});
 assert.ok(await page.evaluate(()=>Math.abs(window.musicPlayers.at(-1).volume-.56)<.001));
 await page.getByRole('button',{name:'Stop preview'}).click();
 assert.ok(await page.evaluate(()=>window.musicPlayers.every(a=>a.paused)));
 await context.setOffline(true);
 await page.reload();
 assert.equal(await page.locator('#chill-style').inputValue(),'ocean');
 assert.equal(await page.locator('#chill-volume').inputValue(),'60');
 await page.getByRole('button',{name:'Preview music (20 sec)'}).click();
 await page.waitForFunction(()=>window.musicPlayers.at(-1)?.currentTime>.1);
 const range=await page.evaluate(async()=>{const r=await fetch('./audio/chill/ocean.mp3',{headers:{Range:'bytes=0-99'}});return [r.status,(await r.arrayBuffer()).byteLength]});
 assert.deepEqual(range,[206,100]);
 await page.getByRole('button',{name:'Stop preview'}).click();
 console.log('PASS: five actual MP3s play, switching stops previous track, volume persists, offline reload and range playback succeed.');
}finally{await browser.close()}
