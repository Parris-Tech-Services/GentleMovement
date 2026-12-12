// Original, locally generated ambient accompaniment. No network, samples or keys.
const CHORDS=[[48,55,60,64],[45,52,60,64],[41,48,57,60],[43,50,57,62]];
export function musicLevel({enabled,active,hidden,speaking,listening}){
 return enabled&&active&&!hidden?(listening?0:speaking?.025:.14):0;
}
export function createChillMusic({AudioContext,notify=()=>{},setTimer=setInterval,clearTimer=clearInterval}={}){
 let context,master,timer=null,voices=new Set(),index=0,wanted=false,failed=false,level=0;
 function chord(){
  if(!wanted||!context||context.state!=='running')return;
  const now=context.currentTime;
  const notes=CHORDS[index++%CHORDS.length];
  notes.forEach((note,i)=>{
   const osc=context.createOscillator(),gain=context.createGain(),start=now+i*.45;
   osc.type=i===0?'sine':'triangle';osc.frequency.value=440*2**((note-69)/12);
   gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(i===0?.17:.065,start+1.8);
   gain.gain.setValueAtTime(i===0?.17:.065,start+5);gain.gain.linearRampToValueAtTime(0,start+8);
   osc.connect(gain);gain.connect(master);voices.add(osc);
   osc.onended=()=>{voices.delete(osc);osc.disconnect();gain.disconnect()};
   osc.start(start);osc.stop(start+8.05);
  });
 }
 function stop(){
  wanted=false;failed=false;
  if(timer!==null){clearTimer(timer);timer=null}
  if(master){master.gain.cancelScheduledValues(context.currentTime);master.gain.setValueAtTime(0,context.currentTime)}
  for(const osc of voices){try{osc.stop()}catch{}}voices.clear();
 }
 function applyLevel(){
  if(master){const t=context.currentTime;master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(level,t,.035)}
 }
 function sync(state){
  level=musicLevel(state);
  if(!state.enabled||!state.active||state.hidden){stop();return}
  if(wanted){applyLevel();return}
  wanted=true;
  if(failed)return;
  try{
   if(!AudioContext)throw Error('Web Audio not available');
   if(!context){context=new AudioContext();master=context.createGain();master.gain.value=0;master.connect(context.destination)}
   // Calling resume immediately within a start/resume/toggle gesture unlocks mobile audio.
   Promise.resolve(context.resume()).then(()=>{
    if(!wanted||timer!==null)return;
    if(context.state!=='running')throw Error('Audio context suspended');
    applyLevel();chord();timer=setTimer(chord,7000);
   }).catch(()=>{if(wanted){failed=true;notify('Chill music unavailable. Toggle it off and on to retry. Your exercise continues.')}});
  }catch{failed=true;notify('Chill music unavailable on this device. Your exercise continues.')}
 }
 return {sync,stop};
}
