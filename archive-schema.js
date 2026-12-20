export function validateArchive(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.programmes) || raw.programmes.length < 1 || raw.programmes.length > 30) throw new Error('Archive must contain 1–30 programmes.');
  const programmes = raw.programmes.map((p,i) => {
    if (!p || typeof p.name !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.date) || !Array.isArray(p.exercises) || !p.exercises.length || p.exercises.length > 30) throw new Error('Invalid programme '+(i+1));
    const exercises = p.exercises.map((e,j) => {
      if (!e || typeof e.name !== 'string' || typeof e.text !== 'string' || !e.name.trim() || !e.text.trim()) throw new Error('Invalid exercise '+(j+1));
      const o={name:e.name.slice(0,120),text:e.text.slice(0,1200),area:String(e.area||'Custom').slice(0,40)};
      if (Number.isInteger(e.reps) && e.reps>0 && e.reps<=100) o.reps=e.reps;
      if (Number.isInteger(e.hold) && e.hold>0 && e.hold<=600) o.hold=e.hold;
      if (e.sides===true) o.sides=true;
      if (e.each===true) o.each=true;
      if (e.ambiguous===true) o.ambiguous=true;
      if (['rotation','flexion','extension','posture'].includes(e.visual)) o.visual=e.visual;
      if (typeof e.clarify==='string') o.clarify=e.clarify.slice(0,1200);
      return o;
    });
    return {id:'archive-'+p.date+'-'+i,custom:true,name:p.name.slice(0,150),date:p.date,source:String(p.source||'Imported archive').slice(0,200),frequency:String(p.frequency||'Frequency not specified').slice(0,1000),precaution:String(p.precaution||'Follow your clinician’s instructions.').slice(0,1000),expiresOn:/^\d{4}-\d{2}-\d{2}$/.test(p.expiresOn||'')?p.expiresOn:undefined,review:String(p.review||'').slice(0,300),exercises};
  });
  const notes=Array.isArray(raw.advice)?raw.advice.slice(0,100).filter(n=>n&&typeof n.title==='string'&&typeof n.text==='string').map(n=>({date:String(n.date||''),title:n.title.slice(0,150),text:n.text.slice(0,1500),source:String(n.source||'').slice(0,200),area:String(n.area||'General').slice(0,40)})):[];
  return {programmes,notes};
}

// Private links carry compressed JSON only in the URL fragment, never a query or server request.
export async function decodeArchiveFragment(encoded){
 if(!/^[A-Za-z0-9_-]+$/.test(encoded)||encoded.length>350000)throw Error('Invalid import link');
 const binary=atob(encoded.replace(/-/g,'+').replace(/_/g,'/'));
 const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const decoder=new TextDecoder();let text='',size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>256000)throw Error('Maximum archive size is 256 KB');text+=decoder.decode(value,{stream:true});}text+=decoder.decode();}finally{await reader.cancel();}
 return JSON.parse(text.replace(/^\uFEFF/,''));
}
export function mergeImportedArchive(state,candidate,phoneVoice,{savePartial=false,previousProgramme=null,now=Date.now()}={}){
 const s=state.session;
 if(s&&(!savePartial||!previousProgramme||previousProgramme.id!==s.programme))throw Error('Confirm saving your unfinished session before importing.');
 let history=state.history;
 if(s){
  const exercise=previousProgramme.exercises[s.index];
  const entry={...s,paused:true,timer:null,autoUntil:null,autoLeft:null,ended:now,after:null,movementAfter:'',notes:'Unfinished session saved when switching to a new imported programme. No additional exercise completion or discomfort rating was recorded.',status:s.stopped?'stopped':'partial',interruptedExercise:exercise?{name:exercise.name,steps:s.step||0,holdSeconds:s.holdSeconds||0}:null};
  history=[...state.history,entry];
 }
 const ids=new Set(candidate.programmes.map(p=>p.id));
 const notes=[...(state.advice||[])];
 for(const note of candidate.notes){if(!notes.some(n=>JSON.stringify(n)===JSON.stringify(note)))notes.push(note);}
 return {...state,history,session:null,custom:[...state.custom.filter(p=>!ids.has(p.id)),...candidate.programmes],advice:notes,active:candidate.programmes[0].id,settings:phoneVoice?{...state.settings,voice:true,voiceProvider:'elevenlabs',audioPack20261023:true}:state.settings};
}
