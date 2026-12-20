// Guided pacing is not movement detection or a change to clinical instructions.
export const AUTO_REP_SECONDS = 5;
export const AUTO_UNSPECIFIED_SECONDS = 15;
export function autoPhaseDuration(phase) {
  if (!phase) throw new TypeError('A prescribed movement step is required');
  return (phase.seconds > 0 ? phase.seconds : AUTO_REP_SECONDS) * 1000;
}
export function autoPhasePrompt(phase,{totalReps=null,exerciseIndex=0,sessionSeed=0}={}) {
  if (!phase || !Number.isInteger(phase.rep) || phase.rep<1) throw new TypeError('A valid movement step is required');
  // A finite, complete-sentence catalogue keeps every prescribed cue recordable.
  const side=phase.side==='Left'||phase.side==='Right'?phase.side+', ':'';
  let cue=side+phase.rep+'.';
  if(phase.seconds>0)cue+=' Hold for '+phase.seconds+' seconds.';
  return cue;
}
export function autoUnspecifiedPrompt(exercise) {
  return `${exercise.name}. ${exercise.text} No timed duration was prescribed for this movement. Here is a short, optional fifteen-second practice window. Stop or pause at any time.`;
}

// A ten-second reminder is meaningful only for holds longer than ten seconds.
export function shouldAnnounceTenSeconds(phase, remainingMs, alreadyAnnounced) {
  return Boolean(phase?.seconds > 10 && !alreadyAnnounced && remainingMs > 0 && remainingMs <= 10000);
}

// Imported archives may represent each prescribed set as a separate exercise.
// Only contiguous, explicitly numbered sets with identical instructions and
// clinical dose are grouped; unrelated exercises never lose their introduction.
export const AUTO_SET_REST_SECONDS=10;
function parseSet(e){
 const match=/^(.+?)\s+[—–-]\s+set\s+(\d+)\s+of\s+(\d+)$/i.exec(e?.name||'');
 if(!match)return null;
 const number=Number(match[2]),total=Number(match[3]);
 if(!Number.isInteger(number)||!Number.isInteger(total)||number<1||number>total||total<2||total>30)return null;
 return {name:match[1],number,total};
}
export function consecutiveSetInfo(exercises,index){
 const e=exercises[index];if(e?.coachingSet)return e.coachingSet;const set=parseSet(e);if(!set||!e.reps)return null;
 const start=index-set.number+1;if(start<0||start+set.total>exercises.length)return null;
 for(let n=0;n<set.total;n++){
  const candidate=exercises[start+n],other=parseSet(candidate);
  if(!other||other.name!==set.name||other.number!==n+1||other.total!==set.total||candidate.text!==e.text||['reps','hold','each','sides','ambiguous','clarify'].some(k=>candidate[k]!==e[k]))return null;
 }
 return {...set,start};
}
export function shouldIntroduceSet(session,set){
 if(!set)return true;
 if(session.introducedSetGroup===(set.introStart??set.start))return false;
 // Recover old saved sessions that predate the introduction marker, only when
 // the immediately preceding set in this same group was actually completed.
 return !(set.number>1&&session.results?.[session.index-1]?.status==='complete');
}
export function autoSetPhasePrompt(phase,exercise,set,previousPhase){
 // Single-repetition sets count 1, 2, 3 aloud instead of repeating "one".
 // Existing recorded count catalogue supports up to ten; larger groups retain
 // the original repetition cue rather than asking for an unavailable recording.
 const spoken=set&&set.number<=10&&exercise.reps===1&&!exercise.sides?{...phase,rep:set.number}:phase;
 // One-second holds keep their timer on every rep. Give the full cue
 // at the start of each run of short holds, then just count.
 const repeatShortHold=spoken?.seconds===1&&previousPhase?.seconds===1;
 return autoPhasePrompt(repeatShortHold?{...spoken,seconds:0}:spoken);
}

export const LEGACY_COACHING_VERSION='1.0.0';
export const PREVIOUS_COACHING_VERSION='1.1.0';
export const COACHING_VERSION='1.1.1';
export const APP_VERSION='1.1.2';
export function coachingVersion(settings){
 return settings?.coachingVersionChosen===true&&settings.coachingVersion===LEGACY_COACHING_VERSION?LEGACY_COACHING_VERSION:COACHING_VERSION;
}
export function enhancedCoaching(version){return version===COACHING_VERSION||version===PREVIOUS_COACHING_VERSION}
export function setCuesEnabled(session){return enhancedCoaching(session?.coachingVersion)||session?.setCueUpgrade===true}
// Keep the exercise list and dose fixed for an unfinished session.
export function migrateCoaching(state){
 if(state.settings?.coachingMigration111)return false;
 state.settings.coachingMigration111=true;
 state.settings.coachingVersion=COACHING_VERSION;
 state.settings.coachingVersionChosen=false;
 if(state.session&&!enhancedCoaching(state.session.coachingVersion))state.session.setCueUpgrade=true;
 return true;
}
export function isSupineHamstring(exercise){return /^supine hamstring stretch(?:\s|$)/i.test(exercise?.name||'')}
export function recoveryDuration(phase,exercise,version){
 return enhancedCoaching(version)&&isSupineHamstring(exercise)&&phase?.seconds>0?Math.max(0,AUTO_REP_SECONDS-phase.seconds)*1000:0;
}
export function setAnnouncement(set){
 if(!set)return null;
 const n=['zero','one','two','three','four','five','six','seven','eight','nine','ten'][set.number]||String(set.number);
 return (set.side&&set.number===1?set.side+' leg. ':'')+(set.number===2?'Ready for set ':'Set ')+n+'.';
}
// Local session adaptation; never edit the imported prescription.
export function coachingExercises(exercises,version){
 if(!enhancedCoaching(version))return exercises;
 const result=[];
 for(let i=0;i<exercises.length;i++){
  const e=exercises[i],set=consecutiveSetInfo(exercises,i);
  if(isSupineHamstring(e)&&set?.number===1&&set.total===3&&e.reps===10&&!e.ambiguous&&!e.sides){
   const start=result.length;
   for(const [sideIndex,side] of ['Left','Right'].entries())for(let n=1;n<=3;n++){
    const original=exercises[i+n-1];
    result.push({...original,originalCoachingName:original.name,name:set.name+' — '+side.toLowerCase()+' leg — set '+n+' of 3',coachingSide:side,coachingSet:{name:set.name,number:n,total:3,start:start+sideIndex*3,introStart:start,side},clarify:'Personal adjustment: three sets of ten per leg. The original prescription did not specify side allocation; confirm this increased total with your physiotherapist.'});
   }
   i+=2;
  }else result.push(e);
 }
 return result;
}
