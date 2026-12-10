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
 const e=exercises[index],set=parseSet(e);if(!set||!e.reps)return null;
 const start=index-set.number+1;if(start<0||start+set.total>exercises.length)return null;
 for(let n=0;n<set.total;n++){
  const candidate=exercises[start+n],other=parseSet(candidate);
  if(!other||other.name!==set.name||other.number!==n+1||other.total!==set.total||candidate.text!==e.text||['reps','hold','each','sides','ambiguous','clarify'].some(k=>candidate[k]!==e[k]))return null;
 }
 return {...set,start};
}
export function shouldIntroduceSet(session,set){
 if(!set)return true;
 if(session.introducedSetGroup===set.start)return false;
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
