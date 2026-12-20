import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';

export function inventory(){
 const files=['elevenlabs','naomy-coach','cues'].flatMap(dir=>
  readdirSync('audio/'+dir).filter(name=>name.endsWith('.mp3')).map(name=>'audio/'+dir+'/'+name));
 return Object.fromEntries(files.sort().map(path=>[path,createHash('sha256').update(readFileSync(path)).digest('hex')]));
}
if(process.argv.includes('--print'))console.log(JSON.stringify(inventory(),null,2));
