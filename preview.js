/* Preview only: fills an empty browser with a sample library, then starts the real app. */
const FLAG='knightsight-preview';
try{
 if(!localStorage.getItem(FLAG)){
  const s=await (await fetch('sample-library.json')).json();
  for(const [k,v] of Object.entries(s.ls))localStorage.setItem(k,v);
  const db=await new Promise((ok,no)=>{const q=indexedDB.open(s.db,1);q.onupgradeneeded=()=>['games','reviews','meta'].forEach(n=>q.result.createObjectStore(n));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
  const t=db.transaction(['games','reviews','meta'],'readwrite');
  for(const [store,rows] of Object.entries(s.idb))for(const [k,v] of Object.entries(rows))t.objectStore(store).put(v,k);
  await new Promise((ok,no)=>{t.oncomplete=ok;t.onerror=()=>no(t.error)});db.close();
  localStorage.setItem(FLAG,'1');
 }
}catch(e){console.warn('Sample library:',e)}
await import('./app.js?v=2');
