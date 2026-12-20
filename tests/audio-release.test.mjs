import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inventory} from '../scripts/audio-inventory.mjs';
import {voicePhrasePlan} from '../scripts/voice-phrases.mjs';
import {APP_VERSION,coachingExercises,COACHING_VERSION,consecutiveSetInfo,setAnnouncement} from '../auto-mode.js';
import {recordedMovementSequence} from '../premium-voice.js';
import {validateArchive} from '../archive-schema.js';

const read=file=>readFileSync(file,'utf8');
const json=file=>JSON.parse(read(file));
const manifest=json('audio/elevenlabs/manifest.json');

test('release ships the checked recordings and offline cache version',()=>{
 assert.equal(APP_VERSION,json('package.json').version);
 assert.ok(read('sw.js').includes('audio-'+APP_VERSION));
 assert.equal(manifest.voiceId,'2oKmj8Mq72d27JWiLtSX');
 const files=inventory();
 assert.deepEqual(files,json('audio/recordings.json'));
 for(const path of Object.keys(files).filter(p=>!p.includes('/elevenlabs/')))assert.ok(read('sw.js').includes(path),path);
 for(const file of Object.values(manifest.clips))assert.ok(files['audio/elevenlabs/'+file]);
 for(const file of ['app.js','voicebank/src/browser.js','voicebank/adapters/gentle-movement.js'])
  assert.doesNotMatch(read(file),/speechSynthesis|SpeechSynthesisUtterance/);
});

test('direct coaching lines belong to the recorded plan or a dedicated VO track',()=>{
 const plan=new Set(voicePhrasePlan());
 const app=read('app.js');
 for(const [,quote,line] of app.matchAll(/\bsay\(\s*(['"])([^'"]*)\1\s*(?=[,)])/g)){
  if(plan.has(line))continue;
  assert.ok((line.startsWith('Welcome back.')&&app.includes("'VO021'"))||
   (line.startsWith('That hold has finished.')&&app.includes("'VO035'")),'Unplanned narration '+line);
 }
});
test('imported groups have recorded introductions, side changes and all set numbers',async()=>{
 const [p]=validateArchive(json('tests/recorded-sets.json')).programmes;
 const exercises=coachingExercises(p.exercises,COACHING_VERSION);
 assert.equal(exercises.length,12);
 for(const [i,e] of exercises.entries()){
  const group=consecutiveSetInfo(exercises,i);
  assert.ok(await recordedMovementSequence(manifest,group.name+'. '+e.text));
  assert.ok(await recordedMovementSequence(manifest,e.text));
  const queue=await recordedMovementSequence(manifest,setAnnouncement(group));
  assert.ok(queue.includes('./audio/cues/set.mp3'));
  assert.equal(queue.at(-1),'./audio/elevenlabs/'+manifest.clips[group.number+'.']);
 }
});
