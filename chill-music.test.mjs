import test from 'node:test';
import assert from 'node:assert/strict';
import {musicLevel,createChillMusic} from './chill-music.js';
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
