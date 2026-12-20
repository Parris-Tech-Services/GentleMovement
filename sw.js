const CACHE='gentle-movement-v29-audio-1.1.2';
const FILES=['./audio/chill/piano.mp3','./audio/chill/ambient.mp3','./audio/chill/rain.mp3','./audio/chill/forest.mp3','./audio/chill/ocean.mp3','./chill-music.js','./audio/naomy-coach/manifest.json','./audio/naomy-coach/knee-hugs.mp3','./audio/naomy-coach/pelvic-tilt.mp3','./audio/naomy-coach/hamstring.mp3','./audio/naomy-coach/hold-one.mp3','./audio/naomy-coach/hold-sixty.mp3','./voicebank/src/index.js','./voicebank/src/browser.js','./voicebank/adapters/gentle-movement.js','./audio/voicebank-manifest.json','./','./index.html','./app.js','./auto-mode.js','./premium-voice.js','./coach-tracks.js','./data.js','./programmes.js','./exercise-feedback.js','./clinician-report.js','./clinician-report-view.js','./movement-guides.js','./archive-schema.js','./style.css','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./audio/elevenlabs/manifest.json'];
FILES.push(...Array.from({length:20},(_,i)=>'./audio/elevenlabs/VO0'+(21+i)+'.mp3'));
FILES.push(...["./audio/cues/11.mp3", "./audio/cues/12.mp3", "./audio/cues/13.mp3", "./audio/cues/14.mp3", "./audio/cues/15.mp3", "./audio/cues/16.mp3", "./audio/cues/17.mp3", "./audio/cues/18.mp3", "./audio/cues/19.mp3", "./audio/cues/20.mp3", "./audio/cues/30.mp3", "./audio/cues/after.mp3", "./audio/cues/count.mp3", "./audio/cues/each.mp3", "./audio/cues/for.mp3", "./audio/cues/hold-30.mp3", "./audio/cues/left.mp3", "./audio/cues/leg.mp3", "./audio/cues/ready.mp3", "./audio/cues/release.mp3", "./audio/cues/right.mp3", "./audio/cues/set.mp3", "./audio/cues/then.mp3"]);
async function installPack(cache){
 await cache.addAll(FILES);
 const manifest=await (await cache.match('./audio/elevenlabs/manifest.json')).json();
 const files=[...new Set(Object.values(manifest.clips))];
 for(let i=0;i<files.length;i+=12)await cache.addAll(files.slice(i,i+12).map(f=>'./audio/elevenlabs/'+f));
}
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(installPack).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(new URL(e.request.url).pathname.endsWith('.mp3')){
  e.respondWith((async()=>{
   const cached=await caches.open(CACHE).then(c=>c.match(e.request.url));
   if(!cached)return fetch(e.request);
   const range=e.request.headers.get('Range');
   if(!range)return cached;
   const bytes=await cached.arrayBuffer(),size=bytes.byteLength;
   const m=/^bytes=(\d*)-(\d*)$/.exec(range);
   if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
   const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
   const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
   if(start>=size||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
   return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
  })());return;
 }
 e.respondWith(fetch(e.request).then(r=>{
  if(r.ok&&!r.redirected){const clone=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,clone)).catch(()=>{}));}
  return r;
 }).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow(self.registration.scope+'#today'))});
