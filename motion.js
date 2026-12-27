import {Chess} from './chess.js';
const fenKey=fen=>fen.split(' ').slice(0,4).join(' ');
function legalTransition(from,to){try{let c=new Chess(from);return c.moves({verbose:true}).find(m=>fenKey(m.after)===fenKey(to))||null}catch{return null}}
// Derive all moving pieces from a real legal position transition. Rewinding a move
// uses the same path in reverse. On a multi-ply jump we crossfade rather than invent moves.
let lastTransition=null;
export function planMotion(from,to){
 if(lastTransition?.from===from && lastTransition?.to===to)return lastTransition.plan;
 const plan=transition(from,to);
 lastTransition={from,to,plan};return plan;
}
function transition(from,to){
 if(!from||!to||from===to)return null;
 let m=legalTransition(from,to),reverse=false;if(!m){m=legalTransition(to,from);reverse=true}
 if(!m)return {moves:[],capture:null,jump:true};
 let moves=[{from:m.from,to:m.to,color:m.color,type:m.piece,endType:m.promotion||m.piece}];
 const rank=m.color==='w'?'1':'8';
 if(m.flags.includes('k'))moves.push({from:'h'+rank,to:'f'+rank,color:m.color,type:'r',endType:'r'});
 if(m.flags.includes('q'))moves.push({from:'a'+rank,to:'d'+rank,color:m.color,type:'r',endType:'r'});
 let capture=m.captured?{square:m.flags.includes('e')?m.to[0]+m.from[1]:m.to,color:m.color==='w'?'b':'w',type:m.captured}:null;
 if(reverse)moves=moves.map(v=>({...v,from:v.to,to:v.from,type:v.endType,endType:v.type}));
 return {moves,capture,reverse,jump:false};
}
export function motionSnapshot(board){
 if(!board)return null;
 const bar=board.parentElement?.querySelector('.evalfill');
 const strip=board.closest('.review-focus')?.querySelector('.review-strip');
 const chips=strip?Object.fromEntries([...strip.children].map(el=>[el.dataset.ply,el.getBoundingClientRect().left])):{};
 return {chips,key:board.dataset.boardKey,fen:board.dataset.fen,flipped:board.dataset.flipped,mate:board.dataset.mate==='true',outcome:board.dataset.outcome,grade:board.querySelector('.board-grade .grade-badge')?.dataset.grade,evalHeight:bar?.style.height};
}
function animate(el,keyframes,options){if(!el?.animate)return null;try{return el.animate(keyframes,options)}catch{return null}}
const ease='cubic-bezier(.2,.8,.2,1)';
function cellRect(board,sq){const el=board.querySelector('[data-cell="'+sq+'"]');if(!el)return null;const br=board.getBoundingClientRect(),r=el.getBoundingClientRect();return {x:r.left-br.left,y:r.top-br.top,w:r.width,h:r.height,el}}
const activeFlights=new WeakMap();
const pendingRejections=new WeakMap();
function finishFlight(image){activeFlights.get(image)?.();}
function flight(board,move,duration){
 let from=cellRect(board,move.from),to=cellRect(board,move.to);if(!from||!to)return;
 let real=to.el.querySelector('.piece');if(!real)return;
 finishFlight(real);
 const image=real.getBoundingClientRect(),dx=(from.w-image.width)/2,dy=(from.h-image.height)/2;
 let clone=document.createElement('img');clone.src='pieces/'+move.color+move.type+'.png';clone.className='motion-fly';clone.alt='';clone.style.cssText='left:'+(from.x+dx)+'px;top:'+(from.y+dy)+'px;width:'+image.width+'px;height:'+image.height+'px;';board.appendChild(clone);
 real.classList.add('motion-hidden');
 let animation=animate(clone,[{transform:'translate3d(0,0,0)'},{transform:'translate3d('+(to.x-from.x)+'px,'+(to.y-from.y)+'px,0)'}],{duration:duration??Math.min(300,210+Math.hypot(to.x-from.x,to.y-from.y)/3),easing:ease,fill:'forwards'});
 const done=()=>{if(activeFlights.get(real)!==done)return;activeFlights.delete(real);real.classList.remove('motion-hidden');clone.remove()};activeFlights.set(real,done);if(animation){animation.onfinish=done;animation.oncancel=done}else done()
}
function captureEffect(board,cap,reverse){if(!cap)return;let pos=cellRect(board,cap.square);if(!pos)return;if(reverse){animate(pos.el.querySelector('.piece'),[{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'scale(1)'}],{duration:210,easing:ease});return}
 const ghost=document.createElement('img');ghost.src='pieces/'+cap.color+cap.type+'.png';ghost.className='capture-ghost';ghost.alt='';ghost.style.cssText='left:'+pos.x+'px;top:'+pos.y+'px;width:'+pos.w+'px;height:'+pos.h+'px;';board.appendChild(ghost);let a=animate(ghost,[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.52)'}],{duration:230,easing:ease,fill:'forwards'});const done=()=>ghost.remove();if(a){a.onfinish=done;setTimeout(done,280)}else done();
}
export function celebration(board,mate,anchor=null){
 const banner=board.parentElement?.nextElementSibling;if(banner?.classList.contains('finish-banner')){animate(banner,[{opacity:0,transform:'translateY(8px) scale(.98)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:350,delay:160,easing:ease,fill:'both'})}
 board.classList.add('victory-pulse');setTimeout(()=>board.classList.remove('victory-pulse'),1000);
 const layer=document.createElement('div');layer.className='celebration-layer';layer.setAttribute('aria-hidden','true');let center=anchor||board.querySelector(mate?'.winner-king':'.last');if(!center)center=board;const br=board.getBoundingClientRect(),r=center.getBoundingClientRect();layer.style.setProperty('--burst-x',(r.left-br.left+r.width/2)+'px');layer.style.setProperty('--burst-y',(r.top-br.top+r.height/2)+'px');
 const colors=['#91b2ff','#ffffff','#a0a0a0'];for(let i=0;i<16;i++){const p=document.createElement('i'),a=i*Math.PI*2/16,dist=36+(i%4)*11;p.style.cssText='--dx:'+Math.cos(a)*dist+'px;--dy:'+Math.sin(a)*dist+'px;--spin:'+(i*37+80)+'deg;--spark:'+colors[i%3]+';--delay:'+(150+i%3*35)+'ms';layer.appendChild(p)}board.appendChild(layer);setTimeout(()=>layer.remove(),1100)
}
export function applyMotion(old,board,enabled=true,duration){
 if(board && (!enabled || old?.fen!==board.dataset.fen || old?.flipped!==board.dataset.flipped)) pendingRejections.get(board)?.();

 if(!enabled||!old||!board||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
 const next=motionSnapshot(board);if(!next||old.key!==next.key||old.flipped!==next.flipped)return;
 if(old.fen!==next.fen){
  const focus=board.closest('.review-focus');
  if(focus){
   const copy=focus.querySelector('.coach-brief-copy');
   animate(copy,[{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:175,delay:140,easing:ease,fill:'backwards'});
   for(const chip of focus.querySelectorAll('.review-strip button')){
    const previous=old.chips?.[chip.dataset.ply];
    if(previous!==undefined){const dx=previous-chip.getBoundingClientRect().left;if(dx)animate(chip,[{transform:'translateX('+dx+'px)'},{transform:'none'}],{duration:235,easing:ease})}
   }
  }
  const plan=planMotion(old.fen,next.fen);if(plan?.jump){animate(board,[{opacity:.75},{opacity:1}],{duration:170,easing:ease})}else if(plan){captureEffect(board,plan.capture,plan.reverse);plan.moves.forEach(m=>flight(board,m,duration))}}
 if(old.evalHeight&&next.evalHeight&&old.evalHeight!==next.evalHeight){animate(board.parentElement.querySelector('.evalfill'),[{height:old.evalHeight},{height:next.evalHeight}],{duration:270,easing:ease})}
 if(next.grade&&(next.grade!==old.grade||old.fen!==next.fen))animate(board.querySelector('.board-grade'),[{opacity:0,transform:'scale(.55)'},{opacity:1,transform:'scale(1.15)'},{opacity:1,transform:'scale(1)'}],{duration:260,delay:120,easing:ease,fill:'both'});
 if((next.mate&&!old.mate&&next.outcome!=='revealed')||(next.outcome==='solved'&&old.outcome!=='solved'))celebration(board,next.mate)
}

// Show the attempted legal move and its return without changing the trainer's
// position, turn, score or timers. A new move cancels the old visual feedback.
export function rejectedMotion(board,move,enabled=true){
 if (!board || !enabled || board.dataset.fen!==move.before ||
     globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
 pendingRejections.get(board)?.();
 const plan=planMotion(move.before,move.after);
 if (!plan?.moves.length) return;
 const restore=[], animations=[];
 const done=()=>{
  if (pendingRejections.get(board)!==done) return;
  pendingRejections.delete(board);
  for (const a of animations) a.cancel();
  for (const restoreOne of restore) restoreOne();
 };
 pendingRejections.set(board,done);
 board.addEventListener('pointerdown',done,{once:true});
 board.addEventListener('keydown',done,{once:true});
 restore.push(()=>{board.removeEventListener('pointerdown',done);board.removeEventListener('keydown',done)});
 function play(el,frames){
  const a=animate(el,frames,{duration:540,easing:'ease-in-out'});
  if (a) animations.push(a);
 }
 for (const m of plan.moves) {
  const from=cellRect(board,m.from),to=cellRect(board,m.to),real=from?.el.querySelector('.piece');
  if (!real || !to) continue;
  finishFlight(real);
  const br=board.getBoundingClientRect(),r=real.getBoundingClientRect();
  const ghost=real.cloneNode(false);ghost.className='motion-fly';
  ghost.style.cssText='left:'+(r.left-br.left)+'px;top:'+(r.top-br.top)+'px;width:'+r.width+'px;height:'+r.height+'px';
  board.append(ghost);real.classList.add('motion-hidden');
  restore.push(()=>{real.classList.remove('motion-hidden');ghost.remove()});
  const end='translate('+(to.x-from.x)+'px,'+(to.y-from.y)+'px)';
  play(ghost,[{transform:'none'},{transform:end,offset:.4},{transform:end,offset:.6},{transform:'none'}]);
 }
 if (plan.capture) {
  const captured=cellRect(board,plan.capture.square)?.el.querySelector('.piece');
  play(captured,[{opacity:1},{opacity:1,offset:.27},{opacity:0,offset:.4},{opacity:0,offset:.6},{opacity:1}]);
 }
 if (animations.length) {
  animations[0].onfinish=done;animations[0].oncancel=done;
 } else done();
}

export function flipMotion(board,pieces){
 if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
 for (const [sq,p] of pieces) {
  const from='hgfedcba'['abcdefgh'.indexOf(sq[0])]+(9-Number(sq[1]));
  flight(board,{from,to:sq,color:p.color,type:p.type},360);
 }
}
