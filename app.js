import {gentleMovementAdapter} from './voicebank/adapters/gentle-movement.js';
const sharedVoiceBankEnabled=new URLSearchParams(location.search).get('voicebank')!=='off';
const sharedVoice=gentleMovementAdapter('./audio/voicebank-manifest.json');sharedVoice.ready.catch(()=>{});
function uid(){return window.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
import{programmes,phases,remaining,expired,sydneyDate,defaultTimes,adviceArchive}from'./data.js';import{command}from'./data.js';import{validateArchive,decodeArchiveFragment,mergeImportedArchive}from'./archive-schema.js';import{makeExerciseLog}from'./exercise-feedback.js';import{makeClinicianReport}from'./clinician-report.js';import{clinicianReportMarkup}from'./clinician-report-view.js';import{getMovementGuide,movementGuideMarkup}from'./movement-guides.js';import{autoPhaseDuration,autoPhasePrompt,autoSetPhasePrompt,consecutiveSetInfo,shouldIntroduceSet,autoUnspecifiedPrompt,shouldAnnounceTenSeconds,AUTO_UNSPECIFIED_SECONDS,AUTO_SET_REST_SECONDS}from'./auto-mode.js';import{loadPremiumManifest,premiumAssetFor,recordedMovementSequence,PREMIUM_SAMPLE,approvedMovementTrackPath,auditMovementTracks}from'./premium-voice.js';import{introTrackForExercise,repTrackForPhase}from'./coach-tracks.js';
const $=s=>document.querySelector(s),app=$('#app');let state;try{state=JSON.parse(localStorage.getItem('gentle-motion-v1'))}catch{}state={active:programmes[0].id,history:[],session:null,settings:{voice:true,voiceProvider:'elevenlabs',browserVoiceURI:'',speed:.9,dark:false,font:1,reminders:false,times:defaultTimes},custom:[],advice:adviceArchive,...state};if(![...programmes,...state.custom].some(p=>p.id===state.active)){state.active=programmes[0].id;state.session=null}let screen=location.hash.slice(1)||'today',recognition,listening=false,speaking=false,pending=null,installPrompt=null,db,noticeTimeout,exerciseFeedbackDraft=null;let reportFilter={days:30,programme:'all'};let activeAudio=null,speechToken=0,premiumManifestPromise=null;if(state.settings.voiceProvider==='browser'&&!state.settings.audioPack20261023){state.settings.voiceProvider='elevenlabs';state.settings.audioPack20261023=true;try{localStorage.setItem('gentle-motion-v1',JSON.stringify(state))}catch{}}const all=()=>[...programmes,...state.custom],prog=()=>all().find(p=>p.id===(state.session?.programme||state.active))||programmes[0],ex=()=>prog().exercises[state.session?.index||0],esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),btn=(t,a,c='')=>`<button class="${c}" data-action="${a}">${t}</button>`;
function persist(){try{localStorage.setItem('gentle-motion-v1',JSON.stringify(state))}catch{notice('Storage is full or unavailable. Export your progress before closing.')}}
function notice(t){$('#notice').textContent=t;clearTimeout(noticeTimeout);noticeTimeout=setTimeout(()=>$('#notice').textContent='',6000)}
function cancelSpeech(){
 speechToken++;
 sharedVoice.stop();
 window.speechSynthesis?.cancel();
 if(activeAudio){activeAudio.onended=null;activeAudio.onerror=null;activeAudio.pause();activeAudio.removeAttribute('src');activeAudio=null}
 speaking=false;
}
function getPremiumManifest(){
 if(!premiumManifestPromise)premiumManifestPromise=loadPremiumManifest(fetch);
 return premiumManifestPromise;
}
function say(t,force=false,onDone=null,approvedTrackId=null){
 cancelSpeech();
 const token=speechToken;
 if(!state.settings.voice&&!force){onDone?.();return}
 speaking=true;try{recognition?.abort()}catch{}
 let finished=false,watchdog=null;
 const done=()=>{if(finished||token!==speechToken)return;finished=true;clearTimeout(watchdog);speaking=false;activeAudio=null;if(listening)setTimeout(listen,500);onDone?.()};
 const fallback=()=>{
  if(token!==speechToken)return;
  clearTimeout(watchdog);
  if(state.settings.voiceProvider==='elevenlabs'){
   notice('Recording unavailable. Follow the written cue. Retry with Resume, or choose Phone voice in Settings.');
   if(state.session?.auto&&!state.session.paused){
    if(activeAudio){activeAudio.pause();activeAudio=null}
    finished=true;speaking=false;state.session.paused=true;
    if(state.session.autoUntil){state.session.autoLeft=Math.max(0,state.session.autoUntil-Date.now());state.session.autoUntil=null}
    persist();render();return;
   }
   finished=true;speaking=false;if(listening)setTimeout(listen,500);return;
  }
  if(!('speechSynthesis'in window)){notice('Speech unavailable; follow the screen.');done();return}
  let u=new SpeechSynthesisUtterance(t);u.lang='en-AU';u.rate=Number(state.settings.speed)||1;
  const choices=speechSynthesis.getVoices();
  u.voice=choices.find(v=>v.voiceURI===state.settings.browserVoiceURI)||choices.find(v=>v.lang.toLowerCase()==='en-au')||choices.find(v=>v.lang.toLowerCase().startsWith('en'))||null;
  u.onend=u.onerror=done;
  if(onDone)watchdog=setTimeout(()=>{if(token===speechToken){speechSynthesis.cancel();done()}},40000);
  try{speechSynthesis.speak(u)}catch{done()}
 };
 if(state.settings.voiceProvider!=='elevenlabs'){fallback();return}
 const playPremium=src=>{
  const queue=Array.isArray(src)?[...src]:[src];
  function next(){
   if(token!==speechToken||finished)return;
   const track=queue.shift();
   if(!track){fallback();return}
   let audio;try{audio=new Audio(track)}catch{fallback();return}
   activeAudio=audio;audio.preload='auto';audio.playbackRate=Number(state.settings.speed)||1;
   audio.onended=()=>{clearTimeout(watchdog);if(token!==speechToken||finished)return;if(queue.length)next();else done()};
   audio.onerror=()=>{if(token!==speechToken)return;activeAudio=null;fallback()};
   if(onDone)watchdog=setTimeout(()=>{if(token===speechToken){audio.pause();activeAudio=null;fallback()}},90000);
   audio.play().catch(()=>{if(token===speechToken){audio.pause();activeAudio=null;fallback()}});
  }
  next();
 };
 function playManifest(){
  if(token!==speechToken)return;
  getPremiumManifest().then(async manifest=>{
   const exact=premiumAssetFor(manifest,t);
   playPremium(exact||await recordedMovementSequence(manifest,t));
  }).catch(fallback);
 }
 if(sharedVoiceBankEnabled&&!approvedTrackId){
  // The shared manifest loads asynchronously. Wait for it before deciding a cue
  // is absent; otherwise first-use prompts incorrectly fall through to phone TTS.
  Promise.race([sharedVoice.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Voice catalogue timeout')),5000))]).then(()=>{
   if(token!==speechToken)return;
   if(!sharedVoice.hasExact(t)){playManifest();return}
   sharedVoice.say(t,{rate:Number(state.settings.speed)||1}).then(result=>{
    if(token!==speechToken)return;
    if(result.status==='played')done();else if(result.status!=='cancelled')playManifest();
   }).catch(()=>{if(token===speechToken)playManifest()});
  }).catch(()=>{if(token===speechToken)playManifest()});
  return;
 }
 const approved=approvedMovementTrackPath(approvedTrackId);
 if(approved){playPremium(approved);return} // synchronous: retain the user's playback gesture
 playManifest();
}
async function refreshVoiceStatus(){
  const [approved,manifest]=await Promise.all([auditMovementTracks(fetch),getPremiumManifest()]);
  const recorded=Object.keys(manifest?.clips||{}).length;
  const message=`${approved.present.length}/20 approved physio MP3s available, plus ${recorded} recorded coaching cues and 5 new Naomy movement cues. Generic narration paraphrases matching instructions; prescribed counts and holds are unchanged. Audio by elevenlabs.io (personal non-commercial use). Recorded mode never switches to the phone voice.`;
  const el=$('#premium-status');if(el)el.textContent=message;
  return message;
}
// Warm the local cue index before the first exercise without blocking startup.
getPremiumManifest();
function repeatInstructions(){
 const s=state.session,e=ex();
 if(!s?.auto||s.paused){say(e.text,true,null,prog().id==='robins-2026-10-22'?introTrackForExercise(s?.index||0):null);return}
 const id=s.id,index=s.index,step=s.step,stage=s.autoStage;
 const left=s.autoUntil?Math.max(0,s.autoUntil-Date.now()):null;
 s.autoUntil=null;s.autoStage='speaking';persist();render();
 say(e.text,true,()=>{
  const live=state.session;if(!live||live.id!==id||live.index!==index||live.step!==step||live.paused||!live.auto||document.hidden)return;
  if(left!==null){live.autoStage=stage;live.autoUntil=Date.now()+left;persist();render()}
  else startAutoExercise();
 },prog().id==='robins-2026-10-22'?introTrackForExercise(index):null);
}
function listen(){if(!listening||speaking)return;try{recognition.start()}catch{}}
function toggleMic(){if(listening){listening=false;recognition?.abort();render();return}const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){notice('Speech recognition is unavailable. All actions have buttons.');return}if(!recognition){recognition=new R;recognition.lang='en-AU';recognition.continuous=false;recognition.interimResults=false;recognition.onresult=e=>{if(speaking)return;let r=e.results[e.resultIndex][0];notice('Heard: '+r.transcript);if(r.confidence&&r.confidence<.55){say('I did not catch that clearly. Please try again.');return}handleCommand(command(r.transcript))};recognition.onend=()=>{if(listening&&!speaking)setTimeout(listen,700)};recognition.onerror=e=>{if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error)){listening=false;notice('Microphone unavailable. Use the buttons below.');render()}else if(e.error==='network'){listening=false;notice('Voice recognition needs a connection on this device. Use the buttons.');render()}}}listening=true;listen();render()}
function handleCommand(c){if(state.session?.auto&&!state.session.paused&&['done','skip'].includes(c)){autoSkip();return}if(c==='hurt'){hurt();return}if(c==='confirm'&&pending){let action=pending;pending=null;$('#modal').close();act(action);return}if(c==='cancel'){pending=null;$('#modal').close();return}if(c==='done'||c==='skip'||c==='finish'){if(!state.session)return;pending=c==='done'?'complete':c;modal('Confirm your action',`<p>${c==='done'?'Mark this exercise complete? This records your report, not detected movement.':c==='skip'?'Skip this exercise?':'Finish this session now?'}</p><p>Say “confirm” or “cancel”.</p>`,[['Confirm','confirm'],['Cancel','cancel']]);say('Say confirm to '+(c==='done'?'mark the exercise complete':c==='skip'?'skip this exercise':'finish the session')+', or cancel.');return}if(c==='start')start();else if(c==='ready'||c==='timer')act('timer');else if(c==='rep')act('rep');else if(c==='repeat')repeatInstructions();else if(c==='left'){let s=state.session;if(s)say(`${Math.max(0,phases(ex()).length-s.step)} movement steps left.`,true)}else if(c==='pause')pause();else if(c==='resume')resume();else notice('Try “rep done”, “start timer”, “done”, “pause” or “that hurts”.')}
function modal(title,body,actions){$('#modal').innerHTML=`<h2>${title}</h2>${body}<div class="row">${actions.map(([t,a])=>btn(t,a)).join('')}</div>`;if(!$('#modal').open)$('#modal').showModal()}
function visual(e,options={}){const guide=getMovementGuide(options.programme||prog().id,e);if(guide)return movementGuideMarkup(guide,e,options);return`<div class="visual"><h3>Use the technique demonstrated by your clinician</h3><p>The archived instructions do not include an independently verified illustration of this exact exercise. Rather than guess the position or technique, the app shows the written directions.</p><p class="small">${esc(e.text)}</p></div>`}
function applySettings(){document.body.classList.toggle('dark',!!state.settings.dark);document.documentElement.style.fontSize=(16*state.settings.font)+'px'}
function render(){applySettings();document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+screen));if(screen==='session'&&state.session)renderSession();else if(screen==='library')renderLibrary();else if(screen==='advice')renderAdvice();else if(screen==='progress')renderProgress();else if(screen==='report')renderReport();else if(screen==='settings')renderSettings();else renderToday()}
function goto(s){screen=s;if(location.hash!=='#'+s)history.replaceState(null,'','#'+s);render();window.scrollTo(0,0)}
function renderToday(){let p=all().find(p=>p.id===state.active)||programmes[0],today=state.history.filter(h=>sydneyDate(h.ended)===sydneyDate()),done=today.filter(h=>h.status==='complete').length;app.innerHTML=`<div class="row spread"><div class="eyebrow">${new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Sydney',weekday:'long',day:'numeric',month:'long'}).format(new Date())}</div><span class="pill">Your space to move gently</span></div><section class="hero"><div><div class="eyebrow">TODAY’S PROGRAMME</div><h1>A little movement.<br>A little more ease.</h1><p>${esc(p.name)}<br>Prescribed by your clinician · ${p.date}</p>${btn(state.session?'Resume My Exercises':'▶ Start Auto Mode',state.session?'resume-session':'start-auto','primary big')}${!state.session?btn('Start manually','start','big'):''}<p class="small" style="margin:12px 0 0">${p.exercises.length} exercises · Go at your own pace</p></div>${visual(p.exercises[0],{programme:p.id,compact:true,pose:'move'})}</section>${expired(p)?`<div class="note"><strong>Review due.</strong> The saved course has ended. You can still open your previous exercises after acknowledging the review warning, but this does not renew the prescription. ${esc(p.review||'')}</div>`:''}<div class="grid"><section class="card"><div class="row spread"><h2>Your gentle routine</h2><span class="pill">${p.exercises.length} steps</span></div>${p.exercises.map((e,i)=>`<div class="exercise-row"><span class="num">${i+1}</span><div><h3>${esc(e.name)}</h3><p class="small">${e.reps?e.reps+(e.sides?' each side':' reps'):'No fixed dose'}${e.hold?' · '+e.hold+'-second hold':''}</p></div></div>`).join('')}<details><summary>Prescription & precautions</summary><p>${esc(p.frequency)}</p><p>${esc(p.precaution)}</p>${source(p)}</details></section><div><section class="card"><div class="eyebrow">A MOMENT FOR YOU</div><h2>Every session counts.</h2><div class="stats"><div><div class="stat">${done}</div><p>complete today</p></div><div><div class="stat">${today.length-done}</div><p>partial / stopped</p></div></div><p class="small">No catching up required. Your next session is a fresh start.</p></section><section class="card"><h3>Small steps, safely</h3><p>${esc(p.precaution)}</p><a href="#library">Contact your clinic</a></section></div></div>`}
function source(p){return p.source?`<p class="small">Source: ${esc(p.source)} · imported archive record</p>`:p.custom?'<p class="small">Custom routine · entered by you.</p>':'<p class="small">Template programme. Original PDFs are not included with this public source.</p>'}
function start(auto=false,reviewAcknowledged=false){if(prog().id==='unconfigured'){notice('Add your own approved routine in the Library before starting.');return}if(state.session){goto('session');return}let p=prog();if(expired(p)&&!reviewAcknowledged){modal('Programme review due',`<p>This saved course ended on ${esc(p.expiresOn)}. ${esc(p.review||'Please arrange a review with your clinician.')}</p><p>Continuing uses the <strong>old programme</strong>, not a renewed prescription. If symptoms persist or worsen, contact your clinician. Stop if any movement causes concerning symptoms.</p><p class="small">${esc(p.precaution)}</p>`,[[auto?'Continue Auto Mode':'Continue manually',auto?'review-continue-auto':'review-continue-manual'],['Not now','cancel']]);return}if(auto){begin(true);return}modal('Before we begin',`<p>Optional: how does it feel right now?</p><label for="pain">Pain / discomfort (0–10)</label><select id="pain"><option value="">Not recorded</option>${Array.from({length:11},(_,i)=>`<option>${i}</option>`).join('')}</select><label for="comfort">Movement feels</label><select id="comfort"><option value="">Not recorded</option><option>Very restricted</option><option>Somewhat restricted</option><option>Comfortable</option></select><p class="small">${esc(p.precaution)}</p>`,[['Let’s begin','begin'],['Not now','cancel']]);say('Time for your exercises. We will take it gently. Say I am ready to begin.')}
function begin(auto=false){
 const pain=$('#pain')?.value??'';
 state.session={id:uid(),programme:state.active,started:Date.now(),index:0,step:0,timer:null,holdSeconds:0,results:[],guidePose:'start',guideSide:'Left',before:pain===''?null:Number(pain),movementBefore:$('#comfort')?.value||'',paused:false,auto,handsfree:auto,autoStage:null,autoUntil:null,autoLeft:null};
 if($('#modal').open)$('#modal').close();persist();goto('session');wake();
 if(auto&&state.active==='robins-2026-10-22')say('Welcome back. Take a moment to get comfortable. We will follow your prescribed programme, and you can pause whenever you need.',false,()=>{if(state.session?.auto&&!state.session.paused&&!document.hidden)startAutoExercise()},'VO021');else if(auto)startAutoExercise();else say(ex().text,false,null,prog().id==='robins-2026-10-22'?introTrackForExercise(state.session.index):null);
}
async function wake(){try{if('wakeLock'in navigator)await navigator.wakeLock.request('screen')}catch{}}
function renderSession(){
 const s=state.session,p=prog();
 if(s.index>=p.exercises.length){app.innerHTML='<section class="card"><h1>Routine finished.</h1><p>Save your session to keep your progress.</p>'+btn('Save session','finish')+'</section>';return}
 const e=ex(),steps=phases(e),phase=steps[s.step],completed=steps.length>0&&s.step>=steps.length,set=consecutiveSetInfo(p.exercises,s.index);
 const resting=s.autoStage==='rest';
 const sets=set?`<span class="session-set">${resting?'Next: set':'Set'} ${set.number} of ${set.total}</span>`:'';
 let panel='';
 if(s.paused)panel='<h2>Paused. Take your time.</h2>'+btn('Resume','resume','primary');
 else if(s.auto){
  const count=s.autoUntil?Math.max(0,Math.ceil((s.autoUntil-Date.now())/1000)):'…';
  const label=resting?'Rest between sets':s.autoStage==='undosed'?'Optional practice':s.autoStage==='speaking'?'Listen to your coach':phase?.side?esc(phase.side)+' side':'Auto guidance';
  const reps=phase?`<span class="counter">${phase.rep}<span class="muted"> / ${e.reps}</span></span><span class="metric-label">Rep</span>`:'';
  const timing=resting?'10-second break (app pacing, not prescribed)':s.autoStage==='undosed'?'15-second app practice window (not prescribed)':phase?.seconds?'Prescribed '+phase.seconds+'-second hold':'5-second app pacing per repetition (not prescribed)';
  panel=`<div class="coach-status"><span class="eyebrow">${label}</span>${sets}</div>
    <div class="coach-metrics">${!resting&&reps?`<div>${reps}</div>`:''}<div><span class="timer" id="auto-countdown" aria-live="off">${count}</span><span class="metric-label">Seconds</span></div></div>
    <p class="small">${timing}</p><div class="progress"><div style="width:${steps.length?s.step/steps.length*100:0}%"></div></div><p class="small">${s.step} / ${steps.length||'unspecified'} guided steps · timed only, not movement verified</p>`;
 }else if(phase){
  panel=`<div class="eyebrow">${phase.side||'YOUR PACE'}</div><div class="counter">${phase.rep}<span class="muted"> / ${e.reps}</span></div>${phase.seconds?`<div class="timer" id="timer">${remaining(s.timer)||(!s.timer?phase.seconds:0)}<span class="small"> sec</span></div>${btn(s.timer?.end?'Hold running':s.timer?'Continue hold':'I’m ready · start hold','timer','primary')}${btn('Hold complete','rep',remaining(s.timer)>0||!s.timer?'':'primary')}`:btn('✓ Rep done','rep','primary')}`;
 }else panel=`<h2>${completed?'Repetitions recorded.':'No fixed repetition count.'}</h2><p>${completed?'Mark complete when you are ready.':'Follow your clinician’s guidance, then mark this exercise complete.'}</p>`;
 const manualProgress=!s.auto?`<div class="progress"><div style="width:${steps.length?s.step/steps.length*100:0}%"></div></div><p class="small">${s.step} / ${steps.length||'unspecified'} movement steps recorded · self-reported</p>`:'';
 app.innerHTML=`<section class="session ${s.handsfree?'handsfree':''}">
  <h1>${esc(set?.name||e.name)}</h1>
  <div class="coach-panel${s.auto?' auto-panel':''}">${(!s.auto||s.paused)&&sets?`<div>${sets}</div>`:''}${panel}${manualProgress}</div>
  ${s.auto?`<div class="row auto-actions">${btn('⏸ Pause','pause','primary')}${btn('Skip','auto-skip')}${btn('That hurts · Stop','hurt','danger')}</div>`:`<div class="row session-actions">${btn('✓ Exercise done','complete','primary')}${btn('Pause','pause')}${btn('Skip this one','skip')}${btn('That hurts · stop','hurt','danger')}${btn('Finish session','finish')}</div>`}
  <div class="session-controls"><div class="row spread">${btn('← Save & leave','leave')}<span class="eyebrow">${s.index+1} / ${p.exercises.length} EXERCISES</span>${btn(listening?'● Listening':'♩ Voice control','mic')}</div><div class="progress" aria-label="Session progress"><div style="width:${s.index/p.exercises.length*100}%"></div></div><div class="auto-bar"><strong>${s.auto?'▶ Auto Mode running':'Manual mode'}</strong>${btn(s.auto?'Switch to manual':'▶ Turn on Auto Mode','auto-toggle',s.auto?'':'primary')}</div>${expired(p)?`<div class="note"><strong>Review due.</strong> This is your saved plan, not a renewed prescription. ${esc(p.review||'Contact your clinician.')}</div>`:''}</div>
  <div class="row spread session-instructions">${btn(s.handsfree?'Standard view':'Large hands-free view','handsfree')}${btn('↻ Hear instructions','speak')}</div><p class="caption">${esc(e.text)}</p>${visual(e,{programme:p.id,pose:s.guidePose||'start',side:s.guideSide||'Left'})}${e.clarify?`<div class="note">${esc(e.clarify)}</div>`:''}
  ${s.auto?`<div class="note auto-note">Auto Mode speaks the instructions, paces repetitions, starts the exact prescribed holds and moves to the next exercise. <strong>It cannot detect whether you move.</strong> Pause or stop if needed; the screen must stay open. The 5-second rep, 10-second between-set break and 15-second optional practice intervals are app pacing, not prescribed durations.</div>`:''}<details><summary>Voice commands & prescription</summary><p>“Pause”, “resume”, “skip this one”, “that hurts”, “repeat that”, “finish session”. In manual mode: “rep done”, “start timer”, “done”, “confirm”, “next exercise”.</p><p>Voice recognition requires the microphone enabled and may need internet. Auto Mode guides timing only and works without the microphone; it cannot verify repetitions. If the app loses visibility it pauses for safety.</p><p>${esc(p.precaution)}</p>${source(p)}</details></section>`;
 if(!s.auto){if(s.timer&&remaining(s.timer)>0)app.querySelector('[data-action="rep"]')?.setAttribute('disabled','');if(phase?.seconds&&!s.timer)app.querySelector('[data-action="rep"]')?.setAttribute('disabled','')}
}
function startAutoMode(){
 if(state.session){goto('session');return}
 if(prog().id==='unconfigured'){notice('Add an approved routine before starting.');return}
 if(expired(prog())){start(true);return}
 begin(true);
}
function startAutoExercise(){
 const s=state.session;if(!s||!s.auto||s.paused||document.hidden)return;
 const e=ex(),steps=phases(e),phase=steps[s.step],expectedId=s.id,expectedIndex=s.index,expectedStep=s.step,set=consecutiveSetInfo(prog().exercises,s.index);
 if(steps.length&&s.step>=steps.length){autoNextExercise();return}
 s.autoStage='speaking';s.autoUntil=null;s.autoLeft=null;
 if(phase?.side)s.guideSide=phase.side;
 s.guidePose='move';s.tenSecondReminder=false;persist();render();
 const instruction=steps.length?autoSetPhasePrompt(phase,e,set,steps[s.step-1]):autoUnspecifiedPrompt(e);
 const currentPhysio=prog().id==='robins-2026-10-22';
 const afterSpeech=()=>{
  const live=state.session;
  if(!live||!live.auto||live.paused||document.hidden||live.id!==expectedId||live.index!==expectedIndex||live.step!==expectedStep)return;
  live.autoStage=phase?'moving':'undosed';
  live.autoUntil=Date.now()+(phase?autoPhaseDuration(phase):AUTO_UNSPECIFIED_SECONDS*1000);
  persist();render();
 };
 if(s.step===0&&steps.length&&shouldIntroduceSet(s,set)){
  say(e.name+'. '+e.text,false,()=>{
   const live=state.session;
   if(live&&live.auto&&!live.paused&&!document.hidden&&live.id===expectedId&&live.index===expectedIndex&&live.step===expectedStep){if(set){live.introducedSetGroup=set.start;persist()}say(instruction,false,afterSpeech,currentPhysio?repTrackForPhase(s.index,phase):null);}
  },currentPhysio?introTrackForExercise(s.index):null);
 }else say(instruction,false,afterSpeech,currentPhysio&&s.step===0?introTrackForExercise(s.index):null);
}
function autoNextExercise(skipped=false){
 const s=state.session;if(!s||!s.auto||s.paused)return;
 const e=ex(),steps=phases(e),set=consecutiveSetInfo(prog().exercises,s.index),nextSet=consecutiveSetInfo(prog().exercises,s.index+1);
 if(!skipped&&steps.length&&s.step<steps.length)return;
 const needsRest=!skipped&&steps.length>0&&set&&nextSet&&set.start===nextSet.start&&nextSet.number===set.number+1;
 s.autoUntil=null;s.autoLeft=null;
 const feedback={note:'Auto-guided pacing only; movements were not detected or verified.'};
 s.results.push(makeExerciseLog(e,{step:s.step,totalSteps:steps.length,holdSeconds:s.holdSeconds},{skip:skipped,manual:true,feedback}));
 s.index++;s.step=0;s.holdSeconds=0;s.timer=null;s.autoStage=null;s.guidePose='start';s.guideSide='Left';
 persist();if(s.index>=prog().exercises.length){autoSaveSession();return}
 if(needsRest){
  s.autoStage='rest';s.autoUntil=Date.now()+AUTO_SET_REST_SECONDS*1000;s.tenSecondReminder=true;persist();render();navigator.vibrate?.(25);
  if(steps.at(-1)?.seconds>0)say('That hold has finished. Come back to a comfortable resting position.',false,null,'VO035');
  return;
 }
 render();startAutoExercise();
}
function autoSaveSession(){
 const s=state.session;if(!s)return;
 const p=prog();
 state.history.push({...s,ended:Date.now(),after:null,movementAfter:'',notes:'Completed the auto-guided timeline. Exercise movement was not detected or independently verified.',status:s.results.length===p.exercises.length&&s.results.every(r=>r.status==='complete')?'complete':'partial',interruptedExercise:null});
 state.session=null;persist();goto('progress');
 notice('Auto-guided session saved. Movements were not verified.');
 say(p.id==='robins-2026-10-22'?'You have reached the end of the guided routine. The app cannot check your movement, but your time and attention still count.':'Your guided routine is finished. Well done for taking time to move gently.',false,null,p.id==='robins-2026-10-22'?'VO039':null);
}
function autoSkip(){
 const s=state.session;if(!s||!s.auto||s.paused)return;
 cancelSpeech();s.autoUntil=null;
 autoNextExercise(true);
}
function autoToggle(){
 const s=state.session;if(!s)return;
 if(s.auto){
  s.auto=false;s.autoUntil=null;s.autoLeft=null;s.autoStage=null;
  cancelSpeech();persist();render();notice('Manual mode is on.');
 }else{
  s.auto=true;s.handsfree=true;s.paused=false;s.timer=null;s.autoUntil=null;s.autoLeft=null;
  persist();startAutoExercise();wake();
 }
}
function autoTick(now=Date.now()){
 const s=state.session;if(!s?.auto||s.paused||!s.autoUntil)return;
 const el=$('#auto-countdown');if(el)el.textContent=String(Math.max(0,Math.ceil((s.autoUntil-now)/1000)));
 if(s.autoStage==='rest'){
  if(now<s.autoUntil)return;
  if(document.hidden||now-s.autoUntil>2500){pause();notice('Auto Mode paused because the app was inactive. Resume when ready.');return}
  s.autoUntil=null;startAutoExercise();return;
 }
 const hold=phases(ex())[s.step];
 if(s.autoStage==='moving'&&shouldAnnounceTenSeconds(hold,s.autoUntil-now,s.tenSecondReminder)){
  s.tenSecondReminder=true;persist();say('Ten seconds remain on this hold.',false,null,prog().id==='robins-2026-10-22'?'VO034':null);
 }
 if(now<s.autoUntil)return;
 if(document.hidden||now-s.autoUntil>2500){pause();notice('Auto Mode paused because the app was inactive. Resume when ready.');return}
 s.autoUntil=null;
 if(s.autoStage==='undosed'){autoNextExercise();return}
 if(s.autoStage!=='moving')return;
 const phase=phases(ex())[s.step];if(!phase)return;
 if(phase.seconds)s.holdSeconds+=phase.seconds;
 s.step++;s.guidePose='start';persist();
 const next=()=>{if(!state.session||state.session.id!==s.id||s.paused)return;if(s.step>=phases(ex()).length)autoNextExercise();else startAutoExercise();navigator.vibrate?.(25)};
 if(phase.seconds&&prog().id==='robins-2026-10-22')say('That hold has finished. Come back to a comfortable resting position.',false,next,'VO035');else next();
}
function pause(){
 let s=state.session;if(!s)return;
 if(s.timer?.end)s.timer={left:remaining(s.timer)};
 if(s.autoUntil){s.autoLeft=Math.max(0,s.autoUntil-Date.now());s.autoUntil=null}
 const wasAuto=s.auto;s.paused=true;cancelSpeech();persist();render();if(wasAuto&&!document.hidden)say('Pausing is fine. Resume when you are ready, or stop the session if the exercise is aggravating your symptoms.',false,null,prog().id==='robins-2026-10-22'?'VO036':null);
}
function resume(){
 let s=state.session;if(!s)return;s.paused=false;persist();goto('session');wake();
 if(s.auto){
  if(s.autoLeft>0&&['moving','undosed','rest'].includes(s.autoStage)){
   s.autoUntil=Date.now()+s.autoLeft;s.autoLeft=null;persist();render();say('Continuing your exercise.');
  }else startAutoExercise();
 }else say('Resume when you are ready. Start the hold timer when you are in position.');
}
function timer(){if($('#modal').open&&$('#pain')){begin();return}let s=state.session;if(!s||s.paused)return;let phase=phases(ex())[s.step];if(!phase?.seconds){say('Move at your own pace. Say rep done after each movement.');return}if(s.timer?.end)return;s.timer={end:Date.now()+(s.timer?s.timer.left:phase.seconds)*1000,left:s.timer?s.timer.left:phase.seconds};persist();render()}
function rep(){let s=state.session;if(!s||s.paused)return;let phase=phases(ex())[s.step];if(!phase)return;if(phase.seconds&&(!s.timer||remaining(s.timer)>0)){notice('Finish the hold timer first, or use Exercise done to record manually.');return}if(phase.seconds)s.holdSeconds+=phase.seconds;s.step++;s.timer=null;persist();render();let next=phases(ex())[s.step];say(next?autoPhasePrompt(next,{totalReps:ex().reps}):'Repetitions recorded. Say done when ready.');if(navigator.vibrate)navigator.vibrate(30)}
function complete(skip=false,manual=false){let s=state.session;if(!s)return;if(s.paused&&!skip){notice('Resume first, or skip this exercise.');return}const steps=phases(ex());if(!skip&&!manual&&s.step<steps.length){pending='manual-complete';modal('Record completion manually?',`<p>The counter has ${s.step} of ${steps.length} movement steps. If you completed the exercise without the counter, you can record that now. Untracked repetitions and holds will remain unverified.</p>`,[['I completed it','manual-complete'],['Return to exercise','cancel']]);say('The counter is not finished. If you completed the exercise yourself, say confirm to record it manually, or cancel.');return}exerciseFeedbackDraft={skip,manual};pending='feedback-no-rating';modal(skip?'Exercise skipped · optional check-in':'Exercise complete · optional check-in',`<p class="small">How did <strong>${esc(ex().name)}</strong> feel? You can leave everything blank.</p><label for="feedback-pain">Discomfort after this exercise (0–10)</label><select id="feedback-pain"><option value="">Not recorded</option>${Array.from({length:11},(_,i)=>`<option value="${i}">${i} / 10</option>`).join('')}</select><label for="feedback-difficulty">Difficulty</label><select id="feedback-difficulty"><option value="">Not recorded</option><option value="easy">Easy</option><option value="manageable">Manageable</option><option value="difficult">Difficult</option></select><label for="feedback-note">Optional note (up to 500 characters)</label><textarea id="feedback-note" maxlength="500" placeholder="e.g. stiffer when turning left, or a headache started"></textarea><p class="small">Your feedback is saved only on this device. If this movement triggered a headache, significant pain or worsening symptoms, stop and follow your clinician’s advice.</p>`,[['Save & continue','feedback-save'],['Stop & save session','feedback-stop'],['Continue without rating','feedback-no-rating'],['Back to exercise','cancel']]);}
function saveExerciseFeedback(noRating=false,stopAfter=false){if(!state.session||!exerciseFeedbackDraft)return;let s=state.session,e=ex(),draft=exerciseFeedbackDraft;let feedback=noRating?{}:{pain:$('#feedback-pain')?.value??'',difficulty:$('#feedback-difficulty')?.value??'',note:$('#feedback-note')?.value??''};let result=makeExerciseLog(e,{step:s.step,totalSteps:phases(e).length,holdSeconds:s.holdSeconds},{skip:draft.skip,manual:draft.manual,feedback});s.results.push(result);exerciseFeedbackDraft=null;pending=null;$('#modal').close();s.index++;s.step=0;s.timer=null;s.holdSeconds=0;s.guidePose='start';s.guideSide='Left';persist();if(stopAfter){finish(true);return}if(s.index>=prog().exercises.length){finish();return}render();say(ex().text,false,null,prog().id==='robins-2026-10-22'?introTrackForExercise(s.index):null)}
function finish(stopped=false){if(!state.session)return;pause();state.session.stopped=stopped;modal(stopped?'Session stopped':'A little care, well done',`<p>${stopped?'Stop the exercise. If it triggered a headache or significant pain, contact your clinician.':'You made time to care for yourself. How do you feel now?'}</p>${stopped?'<a href="#library">Call your clinic</a>':''}<label for="after">Pain / discomfort afterwards (0–10)</label><select id="after"><option value="">Not recorded</option>${Array.from({length:11},(_,i)=>`<option>${i}</option>`).join('')}</select><label for="movementAfter">Movement feels</label><select id="movementAfter"><option value="">Not recorded</option><option>Very restricted</option><option>Somewhat restricted</option><option>Comfortable</option></select><label for="notes">Optional note</label><textarea id="notes" placeholder="Anything you’d like your clinician to know"></textarea>`,[['Save session','save-session']]);say(stopped&&prog().id==='robins-2026-10-22'?"If an exercise triggers a headache or symptoms worsen, stop and follow John's advice about contacting the clinic.":stopped?'Session stopped. If this triggers a headache or significant pain, contact your clinician.':'Well done. Say confirm to save your session, or add a comfort rating first.',false,null,stopped&&prog().id==='robins-2026-10-22'?'VO037':null);pending='save-session'}
function hurt(){if(state.session)finish(true);else say('Stop exercising and contact your clinician if you have a headache or significant pain.')}
function saveSession(){let s=state.session;if(!s)return;let p=prog(),a=$('#after')?.value??'';state.history.push({...s,ended:Date.now(),after:a===''?null:Number(a),movementAfter:$('#movementAfter')?.value||'',notes:$('#notes')?.value||'',status:s.stopped?'stopped':s.results.length===p.exercises.length&&s.results.every(r=>r.status==='complete')?'complete':'partial',interruptedExercise:s.index<p.exercises.length?{name:p.exercises[s.index].name,steps:s.step,holdSeconds:s.holdSeconds}:null});state.session=null;pending=null;$('#modal').close();persist();goto('progress');say('Session saved. Take care, and keep going gently.')}
function archiveStatus(message){const el=$('#archive-status');if(el)el.textContent=message;notice(message)}
function stageArchive(raw){
 const result=validateArchive(raw);window.archiveCandidate=result;
 const existingSession=state.session;
 if(existingSession){cancelSpeech();existingSession.paused=true;if(existingSession.timer?.end)existingSession.timer={left:remaining(existingSession.timer)};if(existingSession.autoUntil){existingSession.autoLeft=Math.max(0,existingSession.autoUntil-Date.now());existingSession.autoUntil=null;}persist();}
 const p=result.programmes[0];
 modal('Import exercise archive?',`<p>Found ${result.programmes.length} dated programme(s): <strong>${esc(p.name)}</strong> · ${esc(p.date)} · ${p.exercises.length} steps.</p><p>Matching archive IDs will be replaced. Other programmes, advice and progress are retained. The first imported programme becomes current.</p>${existingSession?`<div class="note"><strong>Unfinished session:</strong> ${esc(prog().name)}. Importing will save this session as partial (or stopped if already stopped), without claiming any unfinished exercises were completed.</div>`:''}<label><input id="archive-phone-voice" type="checkbox" checked> Enable Phone voice for these new instructions (saved recordings may not cover them).</label>`,[[existingSession?'Save partial session & import':'Import archive','archive-confirm'],['Cancel','cancel']]);
}
async function importArchiveFile(){
 const file=$('#archive-file')?.files?.[0];
 if(!file){archiveStatus('No file selected. Choose a JSON file, paste its contents, or use a private import link.');return}
 try{if(file.size>256000)throw Error('Maximum file size is 256 KB.');stageArchive(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));}
 catch(err){archiveStatus('Archive not imported: '+err.message)}
}
async function importPrivateLink(){
 const fragment=location.hash;
 if(!fragment.startsWith('#import='))return false;
 history.replaceState(null,'','#library');screen='library';render();
 try{stageArchive(await decodeArchiveFragment(fragment.slice(8)))}
 catch(err){archiveStatus('Private import failed: '+err.message+'. You can still use the JSON file or paste option.')}
 return true;
}
function renderLibrary(){app.innerHTML=`<div class="eyebrow">YOUR PRESCRIPTION ARCHIVE</div><h1>Care, kept together.</h1><p>Each date is its own prescription. Historical plans stay separate from today’s exercises.</p><label for="filter">Filter by body area</label><select id="filter"><option>All areas</option>${['Neck','Headaches','Back','Shoulders','Chest','Posture'].map(a=>`<option>${a}</option>`).join('')}</select><div id="library-results">${libraryCards('All areas')}</div><section class="card"><h2>Import dated exercise programmes</h2><p>Choose a locally saved Gentle Motion archive JSON. Imported routines stay on this device and are labelled by source and date.</p><label for="archive-file">Archive JSON</label><input id="archive-file" type="file"><div class="row">${btn('Review selected file','archive-review-file','primary')}</div><details><summary>Paste JSON instead</summary><label for="archive-paste">Programme JSON</label><textarea id="archive-paste" rows="5" placeholder="Paste the programme JSON here"></textarea>${btn('Review pasted programme','archive-review-paste','primary')}</details><p id="archive-status" role="status" aria-live="polite"></p><p class="small">Existing programmes and session history are kept. Imported records with matching archive IDs are replaced. Files are read on this device only.</p></section><section class="card"><h2>Add future instructions</h2><p>Keep original PDFs privately on this device. Importing a document does not activate exercises or guess its dosage.</p><label for="pdf">Add original PDF (up to 15 MB)</label><input id="pdf" type="file" accept="application/pdf"><div id="documents"></div><details><summary>Create a custom routine</summary><p>Clearly labelled as your own routine. Never attributed to your clinician.</p><label for="custom-name">Routine name</label><input id="custom-name"><label for="custom-text">One exercise per line: name | exact instructions</label><textarea id="custom-text" placeholder="Exercise name | Instructions you want to retain"></textarea>${btn('Save custom routine','custom')}</details></section>`;listDocs()}
function libraryCards(filter){return all().map(p=>{let es=p.exercises.filter(e=>filter==='All areas'||e.area===filter);if(!es.length)return'';return`<section class="card" style="margin-top:20px"><span class="pill">${p.custom?'CUSTOM':p.date}</span><h2>${esc(p.name)}</h2><p>${esc(p.frequency)}</p>${source(p)}${es.map(e=>`<details><summary>${esc(e.name)} <span class="muted">· ${esc(e.area||'Custom')}</span></summary><p>${esc(e.text)}</p>${e.clarify?`<div class="note">${esc(e.clarify)}</div>`:''}${visual(e,false)}</details>`).join('')}<p class="small">${esc(p.precaution)}</p>${btn(p.id===state.active?'Current programme':'Choose this programme','choose:'+p.id,p.id===state.active?'':'primary')}</section>`}).join('')}
function renderProgress(){const history=state.history,week=history.filter(h=>Date.now()-h.ended<7*864e5),complete=week.filter(h=>h.status==='complete').length,results=week.flatMap(h=>h.results),rate=results.length?Math.round(results.filter(r=>r.status==='complete').length/results.length*100):0;const days=Array.from({length:7},(_,i)=>{let d=Date.now()-(6-i)*864e5;return{label:new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Sydney',weekday:'short'}).format(d),date:sydneyDate(d),count:history.filter(h=>sydneyDate(h.ended)===sydneyDate(d)&&h.status==='complete').length}});app.innerHTML=`<div class="eyebrow">YOUR PROGRESS</div><h1>Notice the small changes.</h1><p>A record to reflect on, not a score to chase.</p><section class="card"><h2>This week</h2><div class="stats"><div><div class="stat">${complete}</div><p>complete sessions</p></div><div><div class="stat">${week.length-complete}</div><p>partial / stopped</p></div><div><div class="stat">${rate}%</div><p>logged exercises complete</p></div></div><div class="days">${days.map(d=>`<div class="day" title="${d.date}">${d.label}<strong>${d.count}</strong>${d.date.slice(5)}</div>`).join('')}</div><p class="small" style="margin-top:16px">${week.length?'You made space for movement this week. Bring this record to your next review.':'Your first session will appear here. Start whenever you are ready.'}</p></section><section class="card"><h2>Discomfort after sessions</h2><p class="small">Recorded ratings, 0–10. Self-reported; this does not diagnose improvement.</p><div class="chart" role="img" aria-label="Recorded after-session discomfort">${history.filter(h=>h.after!==null).slice(-14).map(h=>`<div class="bar" style="height:${Math.max(3,h.after*9)}px" title="${sydneyDate(h.ended)}: ${h.after}/10"></div>`).join('')||'<p>No ratings recorded yet.</p>'}</div></section><div class="row">${btn('Export progress CSV','csv')}${btn('Back up all progress','backup')}${btn('Clinician report','report')}</div><h2 style="margin-top:28px">Session history</h2>${history.length?[...history].reverse().map(h=>`<details class="card"><summary>${sydneyDate(h.ended)} · ${new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Sydney',hour:'numeric',minute:'2-digit'}).format(h.ended)} · ${h.status}</summary><p>${esc(all().find(p=>p.id===h.programme)?.name||h.programme)}</p><p>Discomfort: ${h.before??'—'} → ${h.after??'—'} / 10<br>Movement: ${esc(h.movementBefore||'Not recorded')} → ${esc(h.movementAfter||'Not recorded')}</p>${h.results.map(r=>`<p>${esc(r.name)}: ${r.status}; ${r.steps} movement steps; ${r.holdSeconds}s timed holds${r.manual?'; manually reported completion':''}${r.pain!==null&&r.pain!==undefined?'; discomfort '+r.pain+'/10':''}${r.difficulty?'; '+esc(r.difficulty):''}</p>${r.note?`<p class="small">Note: ${esc(r.note)}</p>`:''}`).join('')}<p>${esc(h.notes)}</p></details>`).join(''):'<p>No sessions yet. Your history stays on this device.</p>'}`}
function renderReport(){const report=makeClinicianReport(state.history,reportFilter);app.innerHTML=clinicianReportMarkup(report,all(),reportFilter)}
function renderAdvice(){const entries=state.advice||[];app.innerHTML=`<div class="eyebrow">EDUCATION & CLINICIAN NOTES</div><h1>Advice worth keeping.</h1><p>These are dated notes from your archive. General resources are not a replacement for your current prescription.</p>${entries.length?entries.map(n=>`<section class="card"><div class="row spread"><span class="pill">${esc(n.date)}</span><span class="pill">${esc(n.area||'General')}</span></div><h2>${esc(n.title)}</h2><p>${esc(n.text)}</p><p class="small">Source: ${esc(n.source||'Imported advice')}</p></section>`).join(''):'<section class="card"><h2>No advice imported yet</h2><p>Use Programmes → Import dated exercise programmes to add your archive, including historical advice.</p></section>'}`}
function renderSettings(){app.innerHTML=`<div class="eyebrow">MAKE YOURSELF COMFORTABLE</div><h1>Your pace. Your preferences.</h1><div class="grid"><div><section class="card"><h2>Voice & display</h2><p class="small">From Today, use Start Auto Mode for voice-led exercises, timed holds and automatic progression. It does not detect or verify physical movement.</p><label><input id="voice" type="checkbox" ${state.settings.voice?'checked':''}> Spoken guidance</label><label for="voiceProvider">Coaching voice</label><select id="voiceProvider"><option value="browser" ${state.settings.voiceProvider!=='elevenlabs'?'selected':''}>Phone voice · offline fallback</option><option value="elevenlabs" ${state.settings.voiceProvider==='elevenlabs'?'selected':''}>ElevenLabs · Naomy (calm Australian)</option></select><p class="small" id="premium-status">Checking the saved physio recordings and extra coaching cues. Includes generic knee, pelvis and hamstring narration. Recorded mode never switches to the phone voice. Audio generated by elevenlabs.io for personal, non-commercial use.</p><label for="browserVoice">Choose phone voice / fallback</label><select id="browserVoice"><option value="">Automatic Australian / English</option>${('speechSynthesis'in window?speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)):[]).map(v=>`<option value="${esc(v.voiceURI)}" ${state.settings.browserVoiceURI===v.voiceURI?'selected':''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select><label for="speed">Speech speed</label><input id="speed" type="range" min="0.6" max="1.3" step=".1" value="${state.settings.speed}">${btn('Hear a sample','sample')}${btn('Hear a coaching count','sample-count')}<label for="font">Text size</label><select id="font"><option value="1">Standard</option><option value="1.15" ${state.settings.font==1.15?'selected':''}>Larger</option><option value="1.3" ${state.settings.font==1.3?'selected':''}>Largest</option></select><p class="small">Australian English is selected when installed. Speech recognition may send audio to your browser’s speech provider; enable it only when you choose.</p>${btn(listening?'Stop voice control':'Enable voice control','mic')}</section><section class="card"><h2>Install & offline</h2><p>In Android Chrome, use the menu → Add to Home screen → Install, when offered.</p>${btn('Install app','install')}<p id="offline-status" class="small">Offline status: checking…</p><p class="small">First load needs internet. Your library and saved sessions work offline after caching. Recognition and some voices need internet.</p></section></div><div><section class="card"><h2>Gentle reminders</h2><span class="pill">Australia/Sydney · daylight saving aware</span><p>No external reminder delivery is configured by this template.</p><label for="times">Optional in-app times (comma separated, 24-hour)</label><input id="times" value="${esc(state.settings.times.join(', '))}"><p class="small">These apply only while this app is open and active. Background push/email scheduling is not provided by this app. Changing these does not change the ChatGPT task.</p><label><input id="reminders" type="checkbox" ${state.settings.reminders?'checked':''}> Enable additional in-app reminders (may duplicate ChatGPT)</label>${btn('Test browser notification','test-notify')}<p class="small">Dated programmes stop in-app reminders after their configured expiresOn date. Test notification delivery on your phone.</p></section><section class="card"><h2>Private by default</h2><p>Your progress and imported files are stored in this browser. This template does not provide hosting authentication. Use owner-only hosting for personal prescriptions. There is no analytics or account sync.</p>${btn('Export backup','backup')}<label for="restore">Restore progress backup (replaces local progress)</label><input id="restore" type="file" accept="application/json"><p class="small">PDF uploads are separate from JSON backups. Clearing browser data removes local progress and imported documents.</p></section></div></div>`;if(state.settings.voiceProvider==='elevenlabs')refreshVoiceStatus().catch(()=>{const el=$('#premium-status');if(el)el.textContent='Voice pack unavailable. Follow the written cues or select Phone voice.'});if(!('serviceWorker'in navigator)&&$('#offline-status'))$('#offline-status').textContent='Offline installation requires a supported browser and HTTPS. Test on the deployed app.';navigator.serviceWorker?.ready.then(()=>{if($('#offline-status'))$('#offline-status').textContent='Offline shell installed. Open the app once online before travelling offline.'}).catch(()=>{})}
function download(name,data,type){let u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function exportCSV(){const rows=[['date','programme','status','pain_before','pain_after','movement_before','movement_after','exercise','exercise_status','movement_steps','timed_hold_seconds','manual_completion','exercise_discomfort','exercise_difficulty','exercise_note','notes']];state.history.forEach(h=>(h.results.length?h.results:[{}]).forEach(r=>rows.push([new Date(h.ended).toISOString(),h.programme,h.status,h.before,h.after,h.movementBefore,h.movementAfter,r.name,r.status,r.steps,r.holdSeconds,r.manual,r.pain,r.difficulty,r.note,h.notes])));download('gentle-motion-progress.csv',rows.map(r=>r.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'),'text/csv')}
async function notifyTest(){if(!('Notification'in window)){notice('Browser notifications are not supported here.');return}let permission=await Notification.requestPermission();if(permission!=='granted'){notice('Notification permission not granted.');return}let reg=await navigator.serviceWorker.ready;await reg.showNotification('Gentle Motion · test',{body:'Test notification. Open your gentle routine.',icon:'icon-192.png',data:{url:'/#today'},actions:[{action:'start',title:'Start exercises'}]});notice('Test requested. Check that it arrived on your phone; delivery is not verified.')}
async function listDocs(){try{db=await new Promise((resolve,reject)=>{let r=indexedDB.open('gentle-motion-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdfs',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});let tx=db.transaction('pdfs'),r=tx.objectStore('pdfs').getAll();r.onsuccess=()=>{if($('#documents'))$('#documents').innerHTML=r.result.map(f=>`<div class="row" style="margin-top:10px"><span>${esc(f.name)}</span>${btn('Open PDF','doc:'+f.id)}${btn('Remove','remove-doc:'+f.id)}</div>`).join('')}}catch{notice('Document storage unavailable in this browser.')}}
async function act(a){if(a==='start')start();else if(a==='start-auto')startAutoMode();else if(a==='auto-toggle')autoToggle();else if(a==='auto-skip')autoSkip();else if(a==='begin')begin();else if(a==='review-continue-auto'){$('#modal').close();start(true,true)}else if(a==='review-continue-manual'){$('#modal').close();start(false,true)}else if(a==='cancel'){$('#modal').close();pending=null;exerciseFeedbackDraft=null;window.archiveCandidate=null}else if(a==='confirm'){let p=pending;pending=null;$('#modal').close();if(p)act(p)}else if(a==='resume-session')goto('session');else if(a==='rep')rep();else if(a==='timer')timer();else if(a==='complete')complete();else if(a==='feedback-save')saveExerciseFeedback();else if(a==='feedback-stop')saveExerciseFeedback(false,true);else if(a==='feedback-no-rating')saveExerciseFeedback(true);else if(a==='manual-complete'){$('#modal').close();complete(false,true)}else if(a==='skip')complete(true);else if(a==='pause')pause();else if(a==='resume')resume();else if(a==='hurt')hurt();else if(a==='finish')finish();else if(a==='save-session')saveSession();else if(a==='leave'){pause();goto('today')}else if(a==='speak')repeatInstructions();else if(a==='mic')toggleMic();else if(a.startsWith('guide:')){if(!state.session)return;const [,field,value]=a.split(':');if(field==='pose'&&['start','move'].includes(value))state.session.guidePose=value;else if(field==='side'&&['Left','Right'].includes(value)&&ex().sides)state.session.guideSide=value;else return;persist();render()}else if(a==='handsfree'){state.session.handsfree=!state.session.handsfree;persist();render()}else if(a==='sample-count')say('1.',true,()=>notice('Coaching count finished.'));else if(a==='sample')say(state.settings.voiceProvider==='elevenlabs'?'Welcome back. Take a moment to get comfortable. We will follow your prescribed programme, and you can pause whenever you need.':PREMIUM_SAMPLE,true,null,state.settings.voiceProvider==='elevenlabs'?'VO021':null);else if(a==='backup')download('gentle-motion-backup.json',JSON.stringify({version:1,state},null,2),'application/json');else if(a==='csv')exportCSV();else if(a==='print')window.print();else if(a==='report')goto('report');else if(a==='report-print')window.print();else if(a==='install'){if(installPrompt){await installPrompt.prompt();installPrompt=null}else notice('Use Chrome’s menu → Add to Home screen. Install availability depends on your browser.')}else if(a==='test-notify')await notifyTest();else if(a.startsWith('choose:')){let id=a.split(':')[1];if(state.session){notice('Finish or save your current session before changing programmes.');return}modal('Choose this dated programme?',`<p>Historical programmes are not automatically current. Confirm with your clinician that this plan is appropriate before using it.</p><p>${esc(all().find(p=>p.id===id).name)}</p>`,[['Activate separately','activate:'+id],['Cancel','cancel']])}else if(a.startsWith('activate:')){state.active=a.split(':')[1];persist();$('#modal').close();goto('today')}else if(a==='archive-review-file'){await importArchiveFile()}else if(a==='archive-review-paste'){try{const value=$('#archive-paste').value;if(value.length>256000)throw Error('Maximum size is 256 KB.');stageArchive(JSON.parse(value.replace(/^\uFEFF/,'')))}catch(err){archiveStatus('Archive not imported: '+err.message)}}else if(a==='archive-confirm'){const candidate=window.archiveCandidate;if(!candidate)return;const next=mergeImportedArchive(state,candidate,$('#archive-phone-voice').checked,{savePartial:true,previousProgramme:state.session?prog():null});try{localStorage.setItem('gentle-motion-v1',JSON.stringify(next))}catch{notice('Import not saved: storage unavailable. Your previous data is unchanged.');return}cancelSpeech();state=next;pending=null;window.archiveCandidate=null;$('#modal').close();goto('today');notice('Exercise archive imported and saved. Review your current programme before starting.')}else if(a==='custom'){let name=$('#custom-name').value.trim(),lines=$('#custom-text').value.trim().split('\n');if(!name||lines.some(l=>!l.includes('|')||!l.split('|')[1].trim())){notice('Enter a name and each exercise as name | instructions.');return}state.custom.push({id:'custom-'+uid(),date:sydneyDate(),name,custom:true,frequency:'As entered by you. No automatic dose.',precaution:'Custom routine, not a clinician-prescribed programme.',exercises:lines.map(l=>({name:l.split('|')[0].trim(),text:l.split('|').slice(1).join('|').trim(),area:'Custom'}))});persist();render()}else if(a.startsWith('doc:')){let r=db.transaction('pdfs').objectStore('pdfs').get(a.slice(4));r.onsuccess=()=>{let u=URL.createObjectURL(r.result.blob);window.open(u,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(u),60000)}}else if(a.startsWith('remove-doc:')){let tx=db.transaction('pdfs','readwrite');tx.objectStore('pdfs').delete(a.slice(11));tx.oncomplete=listDocs}else if(a.startsWith('snooze:')){state.snooze=Date.now()+Number(a.split(':')[1])*60000;persist();$('#modal').close();notice('Snoozed while the app is open.')}else if(a==='reminder-start'){$('#modal').close();start()}else if(a==='reminder-dismiss'){$('#modal').close()}}
document.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(b)act(b.dataset.action).catch(err=>notice('That action could not finish: '+err.message))});$('#theme').onclick=()=>{state.settings.dark=!state.settings.dark;persist();render()};window.addEventListener('hashchange',()=>{if(screen==='session'&&state.session)pause();if(location.hash.startsWith('#import=')){importPrivateLink();return}screen=location.hash.slice(1)||'today';render()});document.addEventListener('change',async e=>{const id=e.target.id,v=e.target.value;if(id==='voiceProvider'){state.settings.voiceProvider=v;state.settings.audioPack20261023=true;persist();cancelSpeech();if(v==='elevenlabs')refreshVoiceStatus().then(notice).catch(()=>notice('The voice pack could not be checked. Phone speech is available.'));}else if(id==='browserVoice'){state.settings.browserVoiceURI=v;persist();say(PREMIUM_SAMPLE,true)}else if(['voice','speed','font','reminders','times'].includes(id)){if(id==='times'){let t=v.split(',').map(s=>s.trim());if(t.some(s=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))){notice('Use HH:MM times, separated by commas.');return}state.settings.times=[...new Set(t)].sort()}else state.settings[id]=['voice','reminders'].includes(id)?e.target.checked:Number(v);persist();applySettings()}else if(id==='report-period'){reportFilter.days=v==='all'?'all':Number(v);renderReport()}else if(id==='report-programme'){reportFilter.programme=v;renderReport()}else if(id==='filter')$('#library-results').innerHTML=libraryCards(v);else if(id==='archive-file'){await importArchiveFile()}else if(id==='pdf'){let f=e.target.files[0];if(!f)return;if(f.size>15*1024*1024||f.type!=='application/pdf'){notice('Choose a PDF under 15 MB.');return}if(!db)await listDocs();let tx=db.transaction('pdfs','readwrite');tx.objectStore('pdfs').put({id:uid(),name:f.name,blob:f});tx.oncomplete=()=>{notice('PDF saved privately on this device.');listDocs()};tx.onerror=()=>notice('PDF could not be saved. Storage may be full.')}else if(id==='restore'){let f=e.target.files[0];if(!f)return;try{let data=JSON.parse(await f.text());if(data.version!==1||!Array.isArray(data.state?.history)||!Array.isArray(data.state?.custom)||!data.state?.settings||!Array.isArray(data.state.settings.times))throw Error('Invalid backup');window.restoreCandidate=data.state;modal('Replace local progress?',`<p>This backup contains ${data.state.history.length} sessions. Existing local progress will be replaced. PDFs are unaffected.</p>`,[['Replace progress','restore-confirm'],['Cancel','cancel']])}catch{notice('Invalid backup. Your current data is unchanged.')}}});document.addEventListener('click',e=>{if(e.target.dataset.action==='restore-confirm'){state=window.restoreCandidate;state.session=null;persist();$('#modal').close();goto('progress')}});document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.session){pause();persist()}else if(state.session)wake()});if('speechSynthesis'in window)speechSynthesis.addEventListener?.('voiceschanged',()=>{if(screen==='settings')renderSettings()});window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
setInterval(()=>{autoTick();let s=state.session;if(s?.timer?.end){let n=remaining(s.timer);let el=$('#timer');if(el)el.innerHTML=n+'<span class="small"> sec</span>';if(n===0){s.timer={left:0};persist();render();say('Hold finished. Release, then say rep done.');navigator.vibrate?.([40,70,40])}}if(state.settings.reminders&&!expired(all().find(p=>p.id===state.active)||programmes[0])&&!document.hidden&&!state.session&&!$('#modal').open){let time=new Intl.DateTimeFormat('en-GB',{timeZone:'Australia/Sydney',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(Date.now()),key=sydneyDate()+' '+time;let due=state.settings.times.includes(time)&&state.lastReminder!==key;if(state.snooze&&state.snooze<=Date.now()){due=true;state.snooze=null}if(due){state.lastReminder=key;persist();modal('A gentle reminder',`<p>Ready for your exercises? You can also take a little more time.</p>`,[['Start exercises','reminder-start'],['10 min','snooze:10'],['20 min','snooze:20'],['30 min','snooze:30'],['Dismiss','reminder-dismiss']])}}},500);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>notice('Offline caching could not be enabled.'));if(state.session){state.session.paused=true;if(state.session.timer?.end)state.session.timer={left:remaining(state.session.timer)};if(state.session.autoUntil){state.session.autoLeft=Math.max(0,state.session.autoUntil-Date.now());state.session.autoUntil=null}persist()}if(location.hash.startsWith('#import='))importPrivateLink();else render();
