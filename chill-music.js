// Local recordings and original procedural music; never streams a third-party account.
export const MUSIC_STYLES=Object.freeze({
 generated:{label:'Endless generated ambient'},
 piano:{label:'Gentle piano',file:'piano',credit:'Gymnopédie No. 1 — Erik Satie, performed by Kevin MacLeod',source:'https://commons.wikimedia.org/wiki/File:Gymnopedie_No._1_(ISRC_USUAN1100787).mp3',license:'CC BY 3.0',licenceUrl:'https://creativecommons.org/licenses/by/3.0/'},
 ambient:{label:'Ambient soundscape',file:'ambient',credit:'Ambiment — Kevin MacLeod (incompetech.com)',source:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100630',license:'CC BY 4.0',licenceUrl:'https://creativecommons.org/licenses/by/4.0/'},
 lofi:{label:'Chill lo-fi · generated'},
 rain:{label:'Gentle rain',file:'rain',credit:'Sound of light rainfall — Mijesty',source:'https://commons.wikimedia.org/wiki/File:Sound_of_light_rainfall.ogg',license:'CC BY-SA 4.0',licenceUrl:'https://creativecommons.org/licenses/by-sa/4.0/'},
 forest:{label:'Birdsong & nature',file:'forest',credit:'Birds chirping in a garden — Akum20',source:'https://commons.wikimedia.org/wiki/File:Birds_chirping_in_a_garden.ogg',license:'CC0 1.0',licenceUrl:'https://creativecommons.org/publicdomain/zero/1.0/'},
 ocean:{label:'Ocean waves',file:'ocean',credit:'Oceanwavescrushing — Luftrum',source:'https://commons.wikimedia.org/wiki/File:Oceanwavescrushing.ogg',license:'CC BY 3.0',licenceUrl:'https://creativecommons.org/licenses/by/3.0/'},
 external:{label:'My own music app'}
});
export function musicPreferences(settings={}){
 return {style:Object.hasOwn(MUSIC_STYLES,settings.chillStyle)?settings.chillStyle:'generated',volume:typeof settings.chillVolume==='number'&&Number.isFinite(settings.chillVolume)?Math.min(100,Math.max(0,settings.chillVolume)):30,duck:settings.chillDuck!==false};
}
const CHORDS=[[48,55,60,64],[45,52,60,64],[41,48,57,60],[43,50,57,62],[50,57,60,65],[43,55,59,62],[48,55,59,64],[45,52,55,60]];
export function musicLevel({enabled,active,hidden,speaking,listening,volume=30,duck=true,style='generated'}){
 if(!enabled||!active||hidden||listening||style==='external')return 0;
 const v=Number.isFinite(volume)?Math.min(100,Math.max(0,volume)):30;
 return (speaking&&duck?.025:.14)*v/30;
}
export function createChillMusic({AudioContext,Audio,notify=()=>{},setTimer=setInterval,clearTimer=clearInterval}={}){
 let context,master,timer=null,voices=new Set(),index=0,wanted=false,level=0,style='generated',media=null,epoch=0;
 function tone(note,start,length,amp,type,attack){
  const osc=context.createOscillator(),gain=context.createGain();
  osc.type=type;osc.frequency.value=440*2**((note-69)/12);
  gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(amp,start+attack);
  gain.gain.setValueAtTime(amp*.65,start+Math.max(attack,length*.55));gain.gain.linearRampToValueAtTime(0,start+length);
  osc.connect(gain);gain.connect(master);voices.add(osc);
  osc.onended=()=>{voices.delete(osc);osc.disconnect();gain.disconnect()};
  osc.start(start);osc.stop(start+length+.05);
 }
 function chord(){
  if(!wanted||!context||context.state!=='running')return;
  const now=context.currentTime,notes=CHORDS[index++%CHORDS.length];
  if(style==='lofi'){
   notes.forEach((n,i)=>tone(n,now+i*.12,2.8,i===0?.13:.055,'triangle',.08));
   [0,1.4,2.8,4.2].forEach(t=>tone(notes[0]-12,now+t,.26,.055,'sine',.025));
   [0.7,2.1,3.5,4.9].forEach((t,i)=>tone(notes[1+i%3]+12,now+t,1.1,.045,'sine',.04));
  }else notes.forEach((n,i)=>tone(n,now+i*.45,8,i===0?.17:.065,i===0?'sine':'triangle',1.8));
 }
 function stop(){
  epoch++;wanted=false;
  if(timer!==null){clearTimer(timer);timer=null}
  if(media){const old=media;media=null;old.onerror=null;try{old.pause();old.removeAttribute('src');old.load?.()}catch{}}
  if(master){master.gain.cancelScheduledValues(context.currentTime);master.gain.setValueAtTime(0,context.currentTime)}
  for(const osc of voices){try{osc.stop()}catch{}}voices.clear();
 }
 function applyLevel(){
  if(media){try{media.volume=Math.min(1,level*2)}catch{}}
  if(master){const t=context.currentTime;master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(level,t,.035)}
 }
 function generate(token){
  try{
   if(!AudioContext)throw Error('Web Audio unavailable');
   if(!context){context=new AudioContext();master=context.createGain();master.gain.value=0;master.connect(context.destination)}
   Promise.resolve(context.resume()).then(()=>{
    if(!wanted||epoch!==token||timer!==null)return;
    if(context.state!=='running')throw Error('Audio context suspended');
    applyLevel();chord();timer=setTimer(chord,style==='lofi'?5600:7000);
   }).catch(()=>{if(wanted&&epoch===token)notify('Chill music unavailable. Toggle off and on to retry. Your exercise continues.')});
  }catch{notify('Chill music unavailable on this device. Your exercise continues.')}
 }
 function start(token,choice){
  if(!choice.file){generate(token);return}
  const fallback=()=>{
   if(!wanted||token!==epoch)return;
   if(media){const old=media;media=null;old.onerror=null;try{old.pause();old.removeAttribute('src');old.load?.()}catch{}}
   // Invalidate duplicate promise rejection / media error callbacks.
   const retry=++epoch;notify('Recording unavailable. Playing generated ambient instead.');generate(retry);
  };
  try{
   if(!Audio)throw Error('Audio unavailable');
   media=new Audio('./audio/chill/'+choice.file+'.mp3');
   media.loop=true;media.preload='auto';media.onerror=fallback;applyLevel();
   Promise.resolve(media.play()).catch(fallback);
  }catch{fallback()}
 }
 function sync(state){
  const next=Object.hasOwn(MUSIC_STYLES,state.style)?state.style:'generated';
  level=musicLevel({...state,style:next});
  if(!state.enabled||!state.active||state.hidden||next==='external'){stop();return}
  if(wanted&&style===next){applyLevel();return}
  stop();style=next;wanted=true;start(epoch,MUSIC_STYLES[style]);
 }
 return {sync,stop};
}
