import test from 'node:test';
import assert from 'node:assert/strict';
import {musicLevel,createChillMusic,musicPreferences,MUSIC_STYLES} from './chill-music.js';
const active={enabled:true,active:true,hidden:false,speaking:false,listening:false};
test('music is opt-in, session-only and quiet during guidance',()=>{
 assert.equal(musicLevel(active),.14);
 assert.equal(musicLevel({...active,speaking:true}),.025);
 for(const change of [{enabled:false},{active:false},{hidden:true},{listening:true}])assert.equal(musicLevel({...active,...change}),0);
});
test('music starts once, ducks, stops and restarts without duplicate timers',async()=>{
 let starts=0,stops=0,scheduled=0,cleared=0;
 const levels=[];
 const gain={value:0,setValueAtTime(v){levels.push(v)},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(v){levels.push(v)}};
 class FakeContext{state='running';currentTime=0;destination={};resume(){return Promise.resolve()}createGain(){return {gain,connect(){},disconnect(){}}}createOscillator(){return {frequency:{},connect(){},disconnect(){},start(){starts++},stop(){stops++}}}}
 const music=createChillMusic({AudioContext:FakeContext,setTimer:()=>++scheduled,clearTimer:()=>cleared++});
 music.sync(active);music.sync(active);await Promise.resolve();
 assert.equal(starts,4);assert.equal(scheduled,1);
 music.sync({...active,speaking:true});assert.equal(levels.at(-1),.025);
 music.sync({...active,active:false});assert.equal(cleared,1);assert.equal(levels.at(-1),0);assert.ok(stops>=8);
 music.sync(active);await Promise.resolve();assert.equal(scheduled,2);
 music.stop();assert.equal(cleared,2);
});
test('stopping during pending autoplay does not schedule sound',async()=>{
 let resolve,scheduled=0;
 class FakeContext{state='running';currentTime=0;destination={};resume(){return new Promise(r=>resolve=r)}createGain(){return {gain:{value:0,cancelScheduledValues(){},setValueAtTime(){}},connect(){}}}}
 const music=createChillMusic({AudioContext:FakeContext,setTimer:()=>++scheduled});
 music.sync(active);music.stop();resolve();await Promise.resolve();assert.equal(scheduled,0);
});

test('preferences are validated and volume is independent of coaching',()=>{
 assert.deepEqual(musicPreferences({}),{style:'generated',volume:30,duck:true});
 assert.deepEqual(musicPreferences({chillStyle:'bogus',chillVolume:200,chillDuck:false}),{style:'generated',volume:100,duck:false});
 assert.equal(musicLevel({...active,volume:0}),0);
 assert.equal(musicLevel({...active,speaking:true,duck:false}),musicLevel(active));
 assert.equal(musicLevel({...active,style:'external'}),0);
 assert.equal(musicLevel({...active,volume:60}),.28);
 assert.equal(Object.values(MUSIC_STYLES).filter(s=>s.file).length,5);
});
test('recorded music loops, adjusts volume and switches without overlapping players',async()=>{
 const players=[];
 class FakeAudio{constructor(src){this.src=src;players.push(this)}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}removeAttribute(){}}
 const music=createChillMusic({Audio:FakeAudio});
 music.sync({...active,style:'piano'});await Promise.resolve();
 assert.equal(players.length,1);assert.equal(players[0].src,'./audio/chill/piano.mp3');assert.equal(players[0].loop,true);
 assert.equal(players[0].volume,.28);
 music.sync({...active,style:'piano',speaking:true});assert.equal(players[0].volume,.05);
 music.sync({...active,style:'piano',speaking:true,duck:false});assert.equal(players[0].volume,.28);
 music.sync({...active,style:'rain'});assert.equal(players[0].paused,true);assert.equal(players[1].src,'./audio/chill/rain.mp3');
 music.sync({...active,style:'external'});assert.equal(players[1].paused,true);
});
test('stale audio rejection cannot restart music after stop',async()=>{
 let reject,notices=0;
 class FakeAudio{play(){return new Promise((_,r)=>reject=r)}pause(){}removeAttribute(){}}
 const music=createChillMusic({Audio:FakeAudio,notify:()=>notices++});
 music.sync({...active,style:'piano'});music.stop();reject(Error('late error'));await Promise.resolve();assert.equal(notices,0);
});
