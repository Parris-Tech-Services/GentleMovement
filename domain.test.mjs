import test from 'node:test';
import assert from 'node:assert/strict';
import {phases,remaining,expired,command,programmes,adviceArchive} from './data.js';
test('four dated clinician programmes are available',()=>{assert.equal(programmes.length,4);assert.equal(programmes[0].date,'2026-10-22');assert.equal(programmes[0].exercises.length,5);assert.equal(adviceArchive.length,4)});
test('bilateral counts remain separate and holds sum correctly',()=>{const p=phases({reps:3,sides:true,hold:12,each:true});assert.equal(p.length,6);assert.equal(p.filter(x=>x.side==='Left').length,3);assert.equal(p.reduce((s,x)=>s+x.seconds,0),72)});
test('last hold differs from each-repetition hold',()=>{assert.deepEqual(phases({reps:3,hold:12}).map(p=>p.seconds),[0,0,12]);assert.deepEqual(phases({reps:3,hold:12,each:true}).map(p=>p.seconds),[12,12,12])});
test('unknown and ambiguous dosage never gets invented',()=>{assert.deepEqual(phases({}),[]);assert.ok(phases({reps:3,hold:12,ambiguous:true}).every(p=>p.seconds===0))});
test('paused hold is independent of wall clock',()=>{assert.equal(remaining({left:8},999999),8);assert.equal(remaining({end:10000},11000),0)});
test('Sydney programme expiry uses local calendar',()=>{const p={expiresOn:'2030-01-01'};assert.equal(expired(p,Date.parse('2030-01-01T12:59:59Z')),false);assert.equal(expired(p,Date.parse('2030-01-01T13:00:00Z')),true)});
test('the 22 October exercises do not expire after the short-term frequency schedule',()=>{
 const p=programmes.find(x=>x.id==='robins-2026-10-22');
 assert.ok(p);
 assert.equal(Object.hasOwn(p,'expiresOn'),false);
 assert.equal(expired(p,Date.parse('2026-10-27T00:00:00Z')),false);
 assert.match(p.frequency,/3–4 days/);
});
test('voice commands reject partial or negated matches',()=>{assert.equal(command('not done'),null);assert.equal(command('That hurts'),'hurt');assert.equal(command('confirm done'),'confirm')});

import {validateArchive} from './archive-schema.js';
test('archive import validates exercise counts',()=>{const r=validateArchive({version:1,programmes:[{name:'Example',date:'2026-01-01',exercises:[{name:'Step',text:'Move slowly',reps:3}]}]});assert.equal(r.programmes.length,1);assert.equal(r.programmes[0].exercises[0].reps,3)});

import {normaliseExerciseFeedback,makeExerciseLog} from './exercise-feedback.js';
test('no rating stays explicitly unrecorded, not zero',()=>{
  assert.deepEqual(normaliseExerciseFeedback(),{pain:null,difficulty:'',note:''});
  assert.equal(normaliseExerciseFeedback({pain:'0'}).pain,0);
  assert.equal(normaliseExerciseFeedback({pain:'10'}).pain,10);
});
test('invalid discomfort and unknown difficulty are rejected',()=>{
  for(const pain of ['-1','11','2.5','banana'])assert.throws(()=>normaliseExerciseFeedback({pain}),RangeError);
  assert.throws(()=>normaliseExerciseFeedback({difficulty:'severe'}),RangeError);
});
test('exercise feedback preserves manual and skipped status',()=>{
  const entry=makeExerciseLog({name:'Neck turn'},{step:3,totalSteps:10,holdSeconds:30},{skip:true,manual:true,feedback:{pain:'7',difficulty:'difficult',note:'  Headache began  '}});
  assert.deepEqual([entry.status,entry.steps,entry.total,entry.holdSeconds,entry.manual,entry.pain,entry.difficulty,entry.note],['skipped',3,10,30,true,7,'difficult','Headache began']);
});
test('notes are limited and past logs can omit newer optional fields',()=>{
  const entry=makeExerciseLog({name:'Posture'},{step:0,totalSteps:0,holdSeconds:0},{feedback:{note:'x'.repeat(700)}});
  assert.equal(entry.note.length,500);
  assert.equal(entry.pain,null);
  const old={name:'Posture',status:'complete',steps:0,holdSeconds:0};
  assert.equal(old.pain??null,null);
});

import {gzipSync} from 'node:zlib';
import {decodeArchiveFragment,mergeImportedArchive} from './archive-schema.js';
test('private compressed link imports exactly the original JSON',async()=>{
 const raw={version:1,programmes:[{name:'Test',date:'2026-01-01',exercises:[{name:'Example',text:'Follow instructions',reps:3,hold:1,each:true}]}]};
 const link=gzipSync(JSON.stringify(raw)).toString('base64url');
 assert.deepEqual(await decodeArchiveFragment(link),raw);
 await assert.rejects(decodeArchiveFragment('!invalid'));
 await assert.rejects(decodeArchiveFragment(gzipSync('x'.repeat(256001)).toString('base64url')));
});
test('archive import preserves unrelated programmes, advice and history and explicitly enables phone voice',()=>{
 const old={custom:[{id:'archive-old'},{id:'archive-2026-01-01-0',name:'Old'}],advice:[{title:'Existing'}],history:[{id:'history'}],session:null,settings:{voice:false,voiceProvider:'elevenlabs'}};
 const candidate=validateArchive({version:1,programmes:[{date:'2026-01-01',name:'New',exercises:[{name:'Test',text:'Test',reps:2}]}]});
 const next=mergeImportedArchive(old,candidate,true);
 assert.deepEqual(next.custom.map(p=>p.id),['archive-old','archive-2026-01-01-0']);assert.equal(next.custom[1].name,'New');assert.deepEqual(next.advice,old.advice);assert.equal(next.history,old.history);assert.equal(next.settings.voiceProvider,'browser');assert.equal(next.settings.voice,true);assert.equal(old.settings.voiceProvider,'elevenlabs');assert.throws(()=>mergeImportedArchive({...old,session:{}},candidate,true));
});

test('import explicitly saves an unfinished session as partial without adding completed movements',()=>{
 const session={id:'unfinished',programme:'old',started:1,index:1,step:2,holdSeconds:12,results:[{name:'First',status:'complete'}],before:4,autoUntil:5000,timer:{end:5000}};
 const old={session,history:[{id:'existing'}],custom:[],advice:[],settings:{voiceProvider:'elevenlabs'}};
 const previousProgramme={id:'old',exercises:[{name:'First'},{name:'Second'}]};
 const candidate=validateArchive({version:1,programmes:[{date:'2026-12-08',name:'New',exercises:[{name:'Test',text:'Test',reps:2}]}]});
 assert.throws(()=>mergeImportedArchive(old,candidate,true));
 const result=mergeImportedArchive(old,candidate,true,{savePartial:true,previousProgramme,now:6000});
 assert.equal(result.session,null);assert.equal(result.history.length,2);assert.equal(result.active,candidate.programmes[0].id);
 const saved=result.history[1];assert.equal(saved.status,'partial');assert.equal(saved.after,null);assert.equal(saved.timer,null);assert.equal(saved.autoUntil,null);assert.equal(saved.ended,6000);assert.deepEqual(saved.results,session.results);assert.deepEqual(saved.interruptedExercise,{name:'Second',steps:2,holdSeconds:12});assert.equal(old.history.length,1);assert.equal(old.session,session);
 const stopped=mergeImportedArchive({...old,session:{...session,stopped:true}},candidate,false,{savePartial:true,previousProgramme});assert.equal(stopped.history[1].status,'stopped');
});
