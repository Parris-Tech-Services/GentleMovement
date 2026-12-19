import assert from 'node:assert/strict';
import test from 'node:test';
import {autoPhaseDuration,autoPhasePrompt,autoUnspecifiedPrompt,shouldAnnounceTenSeconds,AUTO_REP_SECONDS,AUTO_UNSPECIFIED_SECONDS} from './auto-mode.js';
test('preserves prescribed hold durations and untimed rep pacing',()=>{
 assert.equal(autoPhaseDuration({rep:5,seconds:30}),30000);
 assert.equal(autoPhaseDuration({rep:1,seconds:0}),AUTO_REP_SECONDS*1000);
});
test('finite recorded cues retain every side, repetition and exact hold duration',()=>{
 for(let n=1;n<=10;n++)for(const side of ['','Left','Right']){
  const phase={rep:n,side,seconds:0};
  assert.equal(autoPhasePrompt(phase),(side?side+', ':'')+n+'.');
  assert.equal(autoPhasePrompt({...phase,seconds:30}),(side?side+', ':'')+n+'. Hold for 30 seconds.');
  assert.equal(autoPhasePrompt(phase,{exerciseIndex:3,sessionSeed:86400000}),autoPhasePrompt(phase),'Dates must not invent unrecorded variants');
 }
});
test('unspecified exercise dose is clearly optional app pacing',()=>{
 const s=autoUnspecifiedPrompt({name:'Mirror posture',text:'Use a mirror.'});
 assert.match(s,/No timed duration was prescribed/);
 assert.match(s,/optional fifteen-second practice/);
 assert.equal(AUTO_UNSPECIFIED_SECONDS,15);
});

test('ten-second reminder never interrupts short holds or untimed reps',()=>{
 for(const seconds of [0,1,5,10]) assert.equal(shouldAnnounceTenSeconds({seconds},1000,false),false);
 assert.equal(shouldAnnounceTenSeconds({seconds:60},10001,false),false);
 assert.equal(shouldAnnounceTenSeconds({seconds:60},10000,false),true);
 assert.equal(shouldAnnounceTenSeconds({seconds:60},9000,true),false);
 assert.equal(shouldAnnounceTenSeconds({seconds:60},0,false),false);
 assert.equal(shouldAnnounceTenSeconds(undefined,1000,false),false);
});

import {consecutiveSetInfo,shouldIntroduceSet,autoSetPhasePrompt,AUTO_SET_REST_SECONDS} from './auto-mode.js';
import {phases} from './data.js';
const group=(name,reps,hold)=>Array.from({length:3},(_,i)=>({name:name+' — set '+(i+1)+' of 3',text:'Same instructions.',reps,...(hold?{hold,each:true}:{})}));
test('three exact sets share one introduction and count single holds by set',()=>{
 const list=group('Example movement',1,60);const first=consecutiveSetInfo(list,0),second=consecutiveSetInfo(list,1),third=consecutiveSetInfo(list,2);
 assert.deepEqual([first.number,second.number,third.number],[1,2,3]);assert.equal(first.start,third.start);
 assert.equal(shouldIntroduceSet({index:0,results:[]},first),true);
 assert.equal(shouldIntroduceSet({index:1,introducedSetGroup:0,results:[]},second),false);
 assert.equal(shouldIntroduceSet({index:2,results:[{status:'complete'},{status:'complete'}]},third),false);
 assert.equal(shouldIntroduceSet({index:1,results:[{status:'skipped'}]},second),true);
 assert.deepEqual(list.map((e,i)=>autoSetPhasePrompt(phases(e)[0],e,consecutiveSetInfo(list,i))),['1. Hold for 60 seconds.','2. Hold for 60 seconds.','3. Hold for 60 seconds.']);
 assert.equal(list.flatMap(phases).reduce((n,p)=>n+p.seconds,0),180);assert.equal(AUTO_SET_REST_SECONDS,10);
});
test('ten-repetition sets preserve clinical reps, holds and count sequence; mismatched instructions remain distinct',()=>{
 const list=[...group('Example movement A',10),...group('Example movement B',10,1)];
 assert.equal(consecutiveSetInfo(list,3).start,3);assert.equal(shouldIntroduceSet({index:3,introducedSetGroup:0,results:[]},consecutiveSetInfo(list,3)),true);
 const steps=phases(list[4]),set=consecutiveSetInfo(list,4);
 assert.deepEqual(steps.map((p,i)=>autoSetPhasePrompt(p,list[4],set,steps[i-1])),['1. Hold for 1 seconds.',...Array.from({length:9},(_,i)=>(i+2)+'.')]);
 assert.deepEqual(steps.map(autoPhaseDuration),Array(10).fill(1000));
 assert.equal(list.flatMap(phases).length,60);assert.equal(list.flatMap(phases).reduce((n,p)=>n+p.seconds,0),30);
 const changed=list.map(e=>({...e}));changed[1].text='Different instructions.';assert.equal(consecutiveSetInfo(changed,0),null);changed[1].text=changed[0].text;changed[1].reps=8;assert.equal(consecutiveSetInfo(changed,1),null);
 assert.equal(consecutiveSetInfo(list,6),null);
});

test('a short hold still gets a full first cue and repeated longer holds keep their cue',()=>{
 const short={rep:2,side:'Right',seconds:1};
 assert.equal(autoSetPhasePrompt(short,{reps:2},null,{seconds:0}),'Right, 2. Hold for 1 seconds.');
 assert.equal(autoSetPhasePrompt(short,{reps:2},null,{seconds:1}),'Right, 2.');
 assert.equal(autoSetPhasePrompt({...short,seconds:60},{reps:2},null,{seconds:60}),'Right, 2. Hold for 60 seconds.');
});

import {COACHING_VERSION,LEGACY_COACHING_VERSION,coachingVersion,coachingExercises,recoveryDuration,setAnnouncement} from './auto-mode.js';
test('version 1.1 preserves original programme and adds three sets per leg with one introduction',()=>{
 const original=group('Supine hamstring stretch',10,1),snapshot=JSON.stringify(original);
 const adjusted=coachingExercises(original,COACHING_VERSION);
 assert.equal(JSON.stringify(original),snapshot);
 assert.equal(coachingExercises(original,LEGACY_COACHING_VERSION),original);
 assert.equal(adjusted.length,6);
 assert.deepEqual(adjusted.map(e=>e.coachingSide),['Left','Left','Left','Right','Right','Right']);
 const sets=adjusted.map((e,i)=>consecutiveSetInfo(adjusted,i));
 assert.deepEqual(sets.map(setAnnouncement),['Left leg. Set one.','Ready for set two.','Set three.','Right leg. Set one.','Ready for set two.','Set three.']);
 assert.equal(shouldIntroduceSet({index:3,introducedSetGroup:0},sets[3]),false);
 assert.equal(adjusted.flatMap(phases).length,60);
 assert.equal(adjusted.flatMap(phases).reduce((sum,p)=>sum+p.seconds,0),60);
 assert.equal(recoveryDuration(phases(adjusted[0])[0],adjusted[0],COACHING_VERSION),4000);
 assert.equal(recoveryDuration({seconds:60},adjusted[0],COACHING_VERSION),0);
 assert.equal(recoveryDuration({seconds:1},adjusted[0],LEGACY_COACHING_VERSION),0);
 assert.equal(coachingVersion({voiceProvider:'elevenlabs'}),COACHING_VERSION);
 assert.equal(coachingVersion({voiceProvider:'browser'}),COACHING_VERSION);
 assert.equal(coachingVersion({voiceProvider:'browser',coachingVersion:LEGACY_COACHING_VERSION,coachingVersionChosen:true}),LEGACY_COACHING_VERSION);
 assert.equal(coachingExercises(group('Other movement',10,1),COACHING_VERSION).length,3);
});

import {migrateCoaching,setCuesEnabled,enhancedCoaching,PREVIOUS_COACHING_VERSION} from './auto-mode.js';
test('old Naomy preferences and ongoing sessions migrate without altering exercise list or progress',()=>{
 const state={settings:{voiceProvider:'elevenlabs',coachingVersion:'1.0.0'},session:{index:5,step:0,coachingVersion:'1.0.0',results:[]}};
 assert.equal(migrateCoaching(state),true);
 assert.equal(state.settings.voiceProvider,'elevenlabs');
 assert.equal(coachingVersion(state.settings),COACHING_VERSION);
 assert.equal(state.session.index,5);
 assert.equal(state.session.coachingVersion,'1.0.0');
 assert.equal(setCuesEnabled(state.session),true);
 assert.equal(enhancedCoaching(state.session.coachingVersion),false);
 assert.equal(recoveryDuration({seconds:1},{name:'Supine hamstring stretch - version 2'},setCuesEnabled(state.session)?COACHING_VERSION:state.session.coachingVersion),4000);
 assert.equal(migrateCoaching(state),false);
 assert.equal(enhancedCoaching(PREVIOUS_COACHING_VERSION),true);
 state.settings.coachingVersion=LEGACY_COACHING_VERSION;state.settings.coachingVersionChosen=true;
 assert.equal(coachingVersion(state.settings),LEGACY_COACHING_VERSION);
 assert.equal(setCuesEnabled({coachingVersion:LEGACY_COACHING_VERSION}),false);
});
