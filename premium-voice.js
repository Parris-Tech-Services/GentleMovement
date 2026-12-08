// Read-only one-off MP3 pack: no API calls to ElevenLabs and no credentials on the website.
export const PREMIUM_SAMPLE='A little movement, at your own pace. We will take it gently.';
export const PREMIUM_MANIFEST_URL='./audio/elevenlabs/manifest.json';
export function premiumAssetFor(manifest,text){
 const filename=manifest?.clips?.[text];
 if(typeof filename!=='string'||!/^[a-f0-9]{64}\.mp3$/.test(filename))return null;
 return './audio/elevenlabs/'+filename;
}
// Colab-approved physical-therapy tracks. Fixed IDs only.
export function approvedMovementTrackPath(id){
 if(typeof id!=='string'||!/^VO0(?:2[1-9]|3[0-9]|40)$/.test(id))return null;
 return './audio/elevenlabs/'+id+'.mp3';
}
export async function auditMovementTracks(fetcher){
 const present=[],missing=[];
 await Promise.all(Array.from({length:20},(_,i)=>'VO'+String(i+21).padStart(3,'0')).map(async id=>{
  try{const r=await fetcher(approvedMovementTrackPath(id),{method:'HEAD',cache:'no-store'});(r.ok?present:missing).push(id)}
  catch{missing.push(id)}
 }));
 return {total:20,present:present.sort(),missing:missing.sort()};
}
export async function loadPremiumManifest(fetcher){
 try{const r=await fetcher(PREMIUM_MANIFEST_URL,{cache:'no-cache'});if(!r.ok)return null;
  const value=await r.json();return value?.provider==='elevenlabs'&&value.clips&&typeof value.clips==='object'?value:null;
 }catch{return null}
}

// Only explicitly matched movement instructions can use these generic paraphrases.
// Fingerprints do not contain patient names, source documents, or private clinical records.
const MOVEMENT_CUE_HASHES={
  "knee-hugs": [
    "f7a482a059334377f48dd853983085913a1a185abe9915de3335fa700b07af1e",
    "d415e4a14d86bcb528e354e97b331545e5620ee4161bd8da47147655bef52df0",
    "b365a6fe362e87d0ba4b40c030a952a323b940b5cb27e9f523c4f37fbd1849b6",
    "cd207076bd1b8d65b56cfdfb2b8ef17af0eaec1a326e5e2e40c0460d56f12649"
  ],
  "pelvic-tilt": [
    "a0528eeb8388129f2953025e6047b787f58d07c84e38002b12a28315973ffd46",
    "7d4cd8966e5dee9789bfcb38542eb2a03f177dc2fc084ca514dde8037f3190af",
    "0fb58ea72085838275c58e55b3cfb3e1928b1226a67c4bd71acd66baa1edc283",
    "688d37e9932d38a064b2b0a76d4de91d508cfd0dc71125144d6e6f55d7cebc6f"
  ],
  "hamstring": [
    "0f707983abcb20b2ccf2f5312de1405b239f0dfa594842c1288005e67c068a6c",
    "9e49412f60d1fe9e8a516f31c9a17a7468a12f9dcd219b6fe906df45072d4442",
    "bea6dfc302ad06e9e0f778171677f8f49128d11e0c0dff057dba58d7bb90cd64",
    "464b0aef38a73696c43401351a3f1f6477d7cbde345e69bbba6938417d30ec9a"
  ]
};
const COACH='./audio/naomy-coach/';
export function recordedMovementCueForHash(hash){
 for(const [id,hashes] of Object.entries(MOVEMENT_CUE_HASHES))if(hashes.includes(hash))return COACH+id+'.mp3';
 return null;
}
export async function recordedMovementSequence(manifest,text){
 // A count followed by a complete, same-voice hold instruction. Start the timer
 // only when both recordings finish. Unknown durations must never be guessed.
 const count=/^(10|[1-9])\. Hold for (1|60) seconds?\.$/.exec(text);
 if(count){const rep=premiumAssetFor(manifest,count[1]+'.');if(!rep)return null;return [rep,COACH+(count[2]==='1'?'hold-one':'hold-sixty')+'.mp3'];}
 if(!globalThis.crypto?.subtle)return null;
 const bytes=new TextEncoder().encode(text);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const file=recordedMovementCueForHash(hash);
 return file?[file]:null;
}
