/* The four looks and the light/dark setting. The colours live in style.css under
   :root[data-skin][data-theme]; this file only picks which set is in use.
   index.html repeats the first step inline so the first paint is already right. */
export const LOOKS={
 club:{name:'Club',note:'Green felt, gold buttons',sq:['#eeebd6','#6b9a73'],act:'#f4b740'},
 night:{name:'Night',note:'Your blue, cleaned up',sq:['#dde6f0','#6d8db1'],act:'#9dc0ff'},
 arena:{name:'Arena',note:'Closest to Chess.com',sq:['#e9e7cf','#7b9a5c'],act:'#4c812c'},
 walnut:{name:'Walnut',note:'Wooden board, plum and tangerine',sq:['#ecd3ab','#a66d48'],act:'#ff9c55'}
};
export const APPEARANCES={auto:'Auto',light:'Light',dark:'Dark'};
const LOOK='knightsight-look',APPEARANCE='knightsight-appearance',dom=typeof document!=='undefined'&&!!document.documentElement,root=dom?document.documentElement:{dataset:{},classList:{toggle(){}},style:{setProperty(){}}};
const load=(key,allowed,fallback)=>{try{const v=localStorage.getItem(key);return Object.hasOwn(allowed,v)?v:fallback}catch{return fallback}};
const store=(key,v)=>{try{localStorage.setItem(key,v)}catch{}};
let look=load(LOOK,LOOKS,'club'),appearance=load(APPEARANCE,APPEARANCES,'auto');
const night=globalThis.matchMedia?.('(prefers-color-scheme: dark)')||{matches:false,addEventListener(){}};

function paint(){
 if(!dom)return;
 root.dataset.skin=look;
 root.dataset.theme=appearance==='auto'?(night.matches?'dark':'light'):appearance;
 const bg=getComputedStyle(root).getPropertyValue('--bg').trim();
 if(bg)document.querySelector('meta[name="theme-color"]')?.setAttribute('content',bg);
}
export const getLook=()=>look;
export const getAppearance=()=>appearance;
export function setLook(key){if(!Object.hasOwn(LOOKS,key))return;look=key;store(LOOK,key);paint();refresh()}
export function setAppearance(key){if(!Object.hasOwn(APPEARANCES,key))return;appearance=key;store(APPEARANCE,key);paint();refresh()}

/* Pickers return HTML. Taps are handled below, so no wiring is needed after a render. */
export const lookPicker=()=>`<div class="looks" role="radiogroup" aria-label="Look">${Object.entries(LOOKS).map(([k,L])=>`<button type="button" role="radio" aria-checked="${k===look}" data-look="${k}" style="--a:${L.sq[0]};--b:${L.sq[1]};--c:${L.act}"><i></i><b>${L.name}</b></button>`).join('')}</div>`;
export const lookNote=()=>`<p class="mut looknote">${LOOKS[look].note}</p>`;
export const appearancePicker=()=>`<div class="seg" role="radiogroup" aria-label="Light or dark">${Object.entries(APPEARANCES).map(([k,name])=>`<button type="button" role="radio" aria-checked="${k===appearance}" data-appearance="${k}">${name}</button>`).join('')}</div>`;
function refresh(){
 document.querySelectorAll('button[data-look]').forEach(b=>b.setAttribute('aria-checked',b.dataset.look===look));
 document.querySelectorAll('button[data-appearance]').forEach(b=>b.setAttribute('aria-checked',b.dataset.appearance===appearance));
 document.querySelectorAll('.looknote').forEach(n=>n.textContent=LOOKS[look].note);
}
if(dom){
document.addEventListener('click',e=>{
 const b=e.target.closest?.('button[data-look],button[data-appearance]');if(!b)return;
 if(b.dataset.look)setLook(b.dataset.look);else setAppearance(b.dataset.appearance);
});
night.addEventListener('change',paint);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)paint()});
paint();

/* iOS draws the keyboard over the page without resizing it. These two values let
   dialogs shrink to the part that is still visible, so Send stays above the keyboard. */
const vv=globalThis.visualViewport;
if(vv){
 const fit=()=>{
  if(vv.scale>1.01)return; // pinch-zoomed, not a keyboard
  const hidden=Math.round(innerHeight-vv.height-vv.offsetTop),open=innerHeight-vv.height>120;
  root.classList.toggle('kb',open);
  if(open){root.style.setProperty('--vvh',Math.round(vv.height)+'px');root.style.setProperty('--vvt',Math.round(vv.offsetTop)+'px');root.style.setProperty('--kb',Math.max(0,hidden)+'px')}
  else for(const k of ['--vvh','--vvt','--kb'])root.style.removeProperty(k);
 };
 vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);
}
}
