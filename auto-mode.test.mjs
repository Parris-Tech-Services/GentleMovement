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
 assert.deepEqual(phases(list[4]).map(p=>autoSetPhasePrompt(p,list[4],consecutiveSetInfo(list,4))),Array.from({length:10},(_,i)=>(i+1)+'. Hold for 1 seconds.'));
 assert.equal(list.flatMap(phases).length,60);assert.equal(list.flatMap(phases).reduce((n,p)=>n+p.seconds,0),30);
 const changed=list.map(e=>({...e}));changed[1].text='Different instructions.';assert.equal(consecutiveSetInfo(changed,0),null);changed[1].text=changed[0].text;changed[1].reps=8;assert.equal(consecutiveSetInfo(changed,1),null);
 assert.equal(consecutiveSetInfo(list,6),null);
});
