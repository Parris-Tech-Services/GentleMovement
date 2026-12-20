import assert from 'node:assert/strict';
import test from 'node:test';
import {voicePhrasePlan} from './voice-phrases.mjs';
import {programmeArchive} from '../programmes.js';
import {phases} from '../data.js';
import {autoPhasePrompt} from '../auto-mode.js';
import {PREMIUM_SAMPLE,premiumAssetFor,recordedMovementSequence} from '../premium-voice.js';
test('one-time track planner covers every stored Auto Mode phrase and retains no secrets',()=>{
 const list=voicePhrasePlan(),sets=new Set(list);
 assert.ok(list.length>100,'there must be real variety in clips');
 assert.equal(list.length,sets.size);
 assert.ok(sets.has(PREMIUM_SAMPLE));
 for(const p of programmeArchive)for(const [index,e] of p.exercises.entries()){
  if(phases(e).length)for(let offset=0;offset<10;offset++)for(const phase of phases(e))
   assert.ok(sets.has(autoPhasePrompt(phase,{totalReps:e.reps,exerciseIndex:index,sessionSeed:offset*86400000})));
  assert.ok(!list.some(v=>/ELEVENLABS_API_KEY|joshua parris/i.test(v)));
 }
});

test('every built-in narrated phrase has an actual saved MP3',async()=>{
 const {readFile,stat}=await import('node:fs/promises');
 const manifest=JSON.parse(await readFile(new URL('../audio/elevenlabs/manifest.json',import.meta.url),'utf8'));
 for(const phrase of voicePhrasePlan()){
  const exact=premiumAssetFor(manifest,phrase);
  const paths=exact?[exact]:await recordedMovementSequence(manifest,phrase);
  assert.ok(paths?.length,'Missing recording: '+phrase);
  for(const file of paths)assert.ok((await stat(file)).size>1024,'Empty recording: '+phrase);
 }
});
