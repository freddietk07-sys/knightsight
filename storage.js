// Separate records keep a long game history from being serialised on every move.
import {account} from './accounts.js';
const DB=account.database;let db=null,opened=null;export let storageError='';
const key=g=>g.url||g.id;
function open(){if(opened)return opened;opened=new Promise((resolve,reject)=>{if(!globalThis.indexedDB)return reject(Error('IndexedDB unavailable'));const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{for(const n of ['games','reviews','meta'])if(!r.result.objectStoreNames.contains(n))r.result.createObjectStore(n)};r.onsuccess=()=>{db=r.result;resolve(db)};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Database upgrade blocked'))});return opened}
const done=t=>new Promise((res,rej)=>{t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||Error('Write cancelled'))});
async function all(name,source=open()){const d=await source,t=d.transaction(name,'readonly'),s=t.objectStore(name);return new Promise((res,rej)=>{const r=s.openCursor(),out={};r.onsuccess=()=>{const c=r.result;if(c){out[c.key]=c.value;c.continue()}else res(out)};r.onerror=()=>rej(r.error)})}
export async function initializeStorage(legacyGames,legacyReviews){
 try{const d=await open(),[storedGames,storedReviews]=await Promise.all([all('games'),all('reviews')]);if(!legacyGames.length&&!Object.keys(legacyReviews).length)return {games:Object.values(storedGames).sort((a,b)=>(a._order??0)-(b._order??0)),reviews:storedReviews,durable:true};const mergedGames=new Map(legacyGames.map((g,i)=>[key(g),{...g,_order:g._order??i}]));Object.values(storedGames).forEach(g=>mergedGames.set(key(g),{...g,_order:g._order??mergedGames.get(key(g))?._order??mergedGames.size}));
 const mergedReviews={...legacyReviews};for(const [id,r] of Object.entries(storedReviews))mergedReviews[id]={...r,...(legacyReviews[id]||{})};
 // Complete the migration atomically before retiring the legacy copies.
 const t=d.transaction(['games','reviews'],'readwrite');for(const [id,g] of mergedGames)t.objectStore('games').put(g,id);for(const [id,r] of Object.entries(mergedReviews))t.objectStore('reviews').put(r,id);await done(t);
 return {games:[...mergedGames.values()].sort((a,b)=>a._order-b._order),reviews:mergedReviews,durable:true};
 }catch(e){storageError=e.message;return {games:legacyGames,reviews:legacyReviews,durable:false}}
}
export async function writeGames(list){if(!db)throw Error('Local database unavailable');const t=db.transaction('games','readwrite');for(const g of list)t.objectStore('games').put(g,key(g));await done(t)}
export async function writeReview(id,review){if(!db)throw Error('Local database unavailable');const t=db.transaction('reviews','readwrite');t.objectStore('reviews').put(review,id);await done(t)}
export async function restoreDatabase(games,reviews){if(!db)throw Error('Local database unavailable');const t=db.transaction(['games','reviews'],'readwrite');t.objectStore('games').clear();t.objectStore('reviews').clear();for(const g of games)t.objectStore('games').put(g,key(g));for(const [id,r] of Object.entries(reviews))t.objectStore('reviews').put(r,id);await done(t)}
export async function clearDatabase(){if(!db)return;const t=db.transaction(['games','reviews','meta'],'readwrite');for(const n of ['games','reviews','meta'])t.objectStore(n).clear();await done(t)}

// Store journal buckets independently of the game cache. LocalStorage is a
// fast recovery copy; IndexedDB is the durable on-device copy.
export async function readTrainingRecords(){const meta=await all('meta');return Object.fromEntries(Object.entries(meta).filter(([key])=>key.startsWith('training:')).map(([key,data])=>[key.slice(9),data]))}
export async function writeTrainingRecord(id,data){const d=await open(),t=d.transaction('meta','readwrite');t.objectStore('meta').put(data,'training:'+id);await done(t)}

// Older versions kept every username import in one database. Reuse matching
// games and their reviews when one of those players opens a separate library.
export async function priorPlayerRecords(name){
 const connection=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('knightshift-local-v2');
  req.onupgradeneeded=()=>req.transaction.abort();
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>req.error?.name==='AbortError'?resolve(null):reject(req.error);
 });
 if(!connection)return {games:[],reviews:{}};
 try{
  const games=Object.values(await all('games',connection)).filter(g=>
   [g.white,g.black].some(player=>player?.toLowerCase()===name));
  if(!games.length)return {games,reviews:{}};
  const store=connection.transaction('reviews').objectStore('reviews');
  const records=await Promise.all(games.map(game=>new Promise((resolve,reject)=>{
   const id=key(game),req=store.get(id);
   req.onsuccess=()=>resolve([id,req.result]);req.onerror=()=>reject(req.error);
  })));
  return {games,reviews:Object.fromEntries(records.filter(([,review])=>review))};
 }finally{connection.close()}
}
