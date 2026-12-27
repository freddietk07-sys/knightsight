import {account} from './accounts.js';
// Sync complete records, with small batches and version checks. IndexedDB stays the offline cache.
export const recordKey=r=>r.kind+':'+r.id;
const stable=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(stable).join(',')+']':'{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';
export function fingerprint(v){const s=stable(v);let a=2166136261,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}return s.length+':'+(a>>>0).toString(16)+':'+(b>>>0).toString(16)}
const rank=e=>[Number(!!e?.best&&!!e?.actual),Number(e?.gradeVersion)||0,Number(e?.depth)||0];
function better(a,b){const x=rank(a),y=rank(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]>y[i];return false}
export function mergedReview(remote={},local={}){const out={...remote};for(const [k,v] of Object.entries(local))if(!out[k]||better(v,out[k]))out[k]=v;return out}
async function request(path,records){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);try{const response=await fetch('/api/cloud/'+path,{cache:'no-store',credentials:'same-origin',signal:controller.signal,headers:{'X-KnightSight-Account':account.scope,'Content-Type':'application/json'},...(records?{method:'POST',body:JSON.stringify({records})}:{})});if(!response.ok)throw Error(response.status===401?'Sign in on this device':'Cloud connection unavailable');const data=await response.json();if(!Array.isArray(data.records))throw Error('Invalid cloud response');return data.records}finally{clearTimeout(timer)}}
function batch(list){const groups=[];let group=[],size=0;for(const r of list){const n=JSON.stringify(r).length;if(group.length&&(group.length>=12||size+n>1800000)){groups.push(group);group=[];size=0}group.push(r);size+=n}if(group.length)groups.push(group);return groups}
export function createCloudSync({list,apply,onStatus,readIndex,saveIndex,transport=request,cacheLocalHashes=false}){
 let running=null,known=readIndex()||{},lastSuccess=0;
 const localHashes = new WeakMap();
 function localHash(data) {
   if (!cacheLocalHashes) return fingerprint(data);
   let hash = localHashes.get(data);
   if (hash === undefined) {
     hash = fingerprint(data);
     localHashes.set(data, hash);
   }
   return hash;
 }
 // Capture server hashes before apply can share nested move objects with the UI.
 // A later local edit must never become the acknowledged server fingerprint.
 async function accept(rows, payload) {
   const versions = rows.map(r => [recordKey(r), {version:r.version, hash:fingerprint(r.data)}]);
   await apply(rows, known, payload);
   for (const [key, value] of versions) known[key] = value;
   saveIndex(known);
 }
 function sync(){if(running)return running;running=run().finally(()=>{running=null});return running}
 async function run(){try{
   onStatus('Connecting to your cloud library…',true);const remote=await transport('manifest');const initial=list(), keys=new Set(initial.map(recordKey));
   const needed=remote.filter(r=>!keys.has(recordKey(r))||known[recordKey(r)]?.version!==r.version).sort((a,b)=>({training:0,profile:1,game:2,review:3}[a.kind]-{training:0,profile:1,game:2,review:3}[b.kind]));
   let pulled=0;for(const group of batch(needed)){const rows=await transport('pull',group);await accept(rows);pulled+=rows.length;onStatus('Restoring cloud library · '+pulled+'/'+needed.length+' records',true)}
   const local=needed.length?list():initial,pending=local.filter(r=>known[recordKey(r)]?.hash!==localHash(r.data)).sort((a,b)=>({training:0,game:1,profile:2,review:3}[a.kind]-{training:0,game:1,profile:2,review:3}[b.kind]));
   let uploaded=0;for(const group of batch(pending)){// Serialize before awaiting; newer analysis can continue locally.
     const payload=JSON.parse(JSON.stringify(group));const rows=await transport('push',payload);await accept(rows,payload);uploaded+=rows.length;onStatus('Saving cloud library · '+uploaded+'/'+pending.length+' records',true)}
   lastSuccess=Date.now();onStatus('Synced across devices · '+new Date(lastSuccess).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),false);return true;
 }catch(e){onStatus((lastSuccess?'Sync paused':'Cloud sync pending')+' · '+(e.message||'Offline')+'. Local data is safe.',false);return false}}
 return {sync,invalidate(data){localHashes.delete(data)},get running(){return !!running},hasPending(kind){return list().some(r=>r.kind===kind&&known[recordKey(r)]?.hash!==localHash(r.data))}}
}
