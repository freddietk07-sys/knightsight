/* Plays one lesson from lessons.js: watch, spot, show, decide, transfer.
   It owns the board for as long as it is on screen. reply(fen) returns the engine's best move (UCI) or null. */
import {Chess} from './chess.js';
import {Board} from './board.js';
import {btn,coach,gradeIcon,ic,rich,strip,top} from './ui.js';

const NAMES={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'},WORTH={p:1,n:3,b:3,r:5,q:9,k:0};
class LessonBoard extends Board{
 badge(sq,name){const el=document.createElement('span');el.className='board-grade';el.innerHTML='<span class="grade-badge">'+gradeIcon(name)+'</span>';this.cells.get(sq)?.append(el);this.badges.push(el)}
}
/* Used only when the engine is busy: take the most valuable thing that isn't simply taken back. */
export function simpleReply(game){let best=null,value=-Infinity;for(const m of game.moves({verbose:true})){game.move(m);const back=game.moves({verbose:true}).some(r=>r.to===m.to),v=(game.isCheckmate()?1000:0)+(m.captured?WORTH[m.captured]:0)-(back?WORTH[m.piece]:0);game.undo();if(v>value){value=v;best=m}}return best?.san||null}

export function mountLesson(root,lesson,{from=0,reply,calm=()=>false,tick=()=>{},onStage=()=>{},onExit,onDone}){
 const S=lesson.stages,log={first:0,decide:0,other:0,hints:0,transfer:false};let alive=true,g=new Chess(),stage=from;
 root.innerHTML=`${top(`<div class="track" role="img" aria-label="Lesson progress">${S.map((_,i)=>`<i class="${i<from?'on':''}"></i>`).join('')}</div>`,'<span style="width:4px"></span>','data-lesson-exit')}${coach('')}<div class="boardwrap"><div data-host></div></div><div class="acts"></div>`;
 const q=s=>root.querySelector(s),B=new LessonBoard(q('[data-host]'),{flipped:lesson.side==='Black'}),actions=new Map();
 const ms=n=>calm()?0:n,wait=n=>new Promise(r=>setTimeout(()=>{if(alive)r()},calm()?Math.min(n,650):n));
 root.onclick=e=>{const b=e.target.closest('[data-do],[data-lesson-exit],[data-sq]');if(!b)return;if(b.dataset.sq)B.flash(b.dataset.sq);else if(b.dataset.do)actions.get(b.dataset.do)?.();else{alive=false;onExit(stage)}};
 const say=(text,mood='calm',tag='',tone='')=>{q('.coach').outerHTML=coach(rich(text),{mood,tag,tone})};
 const acts=(html='')=>{q('.acts').innerHTML=html};
 const last=()=>g.history({verbose:true}).at(-1),put=(dur=220)=>{B.clear();B.set(g.fen(),{dur:ms(dur),instant:calm()});B.last(last())};
 const play=async(move,after=620)=>{const v=g.move(move);put();tick(v.captured?'take':'move');await wait(after);return v};
 const back=async(n,after=420)=>{while(n--)g.undo();put(300);await wait(after)};
 const next=(label='Next')=>new Promise(ok=>{acts(btn(label,'data-do="next"','go'));actions.set('next',()=>{acts();ok()})});
 const at=path=>{const c=new Chess();for(const m of path)c.move(m);return c};
 const legal=seat=>sq=>{const p=g.get(sq);return p&&p.color===g.turn()&&p.color===seat?[...new Set(g.moves({square:sq,verbose:true}).map(m=>m.to))]:[]};

 async function open(s,first){const path=s.path.split(' ').filter(Boolean),lead=Math.min(s.lead||0,path.length),same=!first&&g.fen()===s.fen;
  B.clear();B.unmark('last right wrong look');B.legal=null;B.onTap=null;B.onMove=null;
  if(B.flipped!==(s.seat==='b')){B.flip(s.seat==='b',{animate:!calm()});await wait(480)}
  if(same&&!lead){B.last(last());return}
  g=at(path.slice(0,path.length-lead));put(first?0:380);await wait(lead?450:240);for(const m of path.slice(path.length-lead))await play(m)}

 async function spot(s){say(s.prompt,'think');let misses=0;
  await new Promise(ok=>{B.onTap=sq=>{if(!alive)return;B.unmark('right wrong');if(sq===s.answer){B.onTap=null;ok();return}
   B.mark(sq,'wrong');B.shake(sq);tick('bad');misses++;say(s.wrong,misses===1?'oh':'calm');
   if(misses===1){const p=s.from&&g.get(s.from);if(p){const f=g.fen().split(' ');f[1]=p.color;f[3]='-';try{B.dots(new Chess(f.join(' ')).moves({square:s.from,verbose:true}).map(m=>m.to))}catch{}}}
   else if(s.from&&s.from!==s.answer){if(misses===2)B.arrow(s.from,s.answer,'threat')}else{B.unmark('look');B.mark(s.answer,'look')}}});
  B.clear();B.mark(s.answer,'right');if(s.from&&s.from!==s.answer)B.arrow(s.from,s.answer,'threat');tick('good');say(s.right,'happy');await wait(400);await next()}

 async function decide(s,final){let hint=0,tries=0;log.decide++;
  const ask=()=>{put(0);say(s.prompt,'think');acts(`<div class="rowb">${btn(ic.bulb+'Hint','data-do="hint"')}</div>`);B.legal=legal(s.seat)};
  actions.set('hint',()=>{hint=Math.min(3,hint+1);log.hints++;const h=s.hints[hint-1];B.clear();if(hint===1)say(h,'think');else if(hint===2){B.mark(h.square,'look');say(h.text,'think')}else{B.arrow(...h.arrow,'best');say(h.text,'calm')}});
  ask();
  await new Promise(ok=>{B.onMove=async(a,z)=>{
   const promo=g.get(a)?.type==='p'&&/[18]/.test(z[1])?'q':undefined;B.legal=null;acts();const v=g.move({from:a,to:z,promotion:promo});put();tick(v.captured?'take':'move');tries++;await wait(320);
   const undo=(n,label='Take it back')=>{acts(btn(label,'data-do="undo"','go'));actions.set('undo',async()=>{acts();await back(n);ask()})};
   if(s.accept[v.san]){const best=v.san===s.best,clean=tries===1&&!hint;B.mark(z,'right');B.badge(z,best?'Best':'Works');tick('good');if(clean)log.first++;if(final)log.transfer=clean;
    say(s.accept[v.san],'happy',gradeIcon(best?'Best':'Works',18)+(clean?'First try':best?'That’s the one':'That works'),'right');ok();return}
   const w=s.works[v.san];
   if(w){log.other++;B.badge(z,'Works');tick('good');const tag=gradeIcon('Works',18)+w.title;
    if(w.show?.length){say(w.text,'think',tag,'look');await wait(1300);for(const m of w.show)await play(m,850);await wait(500);await back(w.show.length,300);B.badge(z,'Works')}
    if(w.arrow)B.arrow(...w.arrow,'warn');say(w.after||w.text,'think',tag,'look');undo(1,w.after?'Take it back and find it':'Take it back');return}
   const r=s.refute[v.san];let line=r?r.line:[];
   if(!r&&!g.isGameOver()){let u=null;try{u=await Promise.race([reply(g.fen()),new Promise(ok=>setTimeout(ok,2500))])}catch{}if(!alive)return;
    const m=u&&g.moves({verbose:true}).find(m=>m.from+m.to===u.slice(0,4)&&(!u[4]||m.promotion===u[4]));line=[m?.san||simpleReply(g)]}
   tick('bad');say(r?r.text:s.otherwise,'oh',gradeIcon('Wrong',18)+'Not yet','wrong');await wait(700);let m;for(const x of line)m=await play(x,850);if(m)B.badge(m.to,'Wrong');undo(1+line.length)}});
  B.onMove=null;await wait(350);await next(final?'Finish':'Next')}

 (async()=>{await wait(250);
  for(;stage<S.length;stage++){const s=S[stage];onStage(stage);await open(s,stage===from);
   if(s.type==='watch'){say(s.say);await wait(1000);for(const m of s.moves)await play(m,820);await next()}
   else if(s.type==='spot')await spot(s);
   else if(s.type==='show'){say(s.say,'oh');await wait(1200);for(const m of s.line)await play(m,1000);if(s.arrow)B.arrow(...s.arrow,'warn');await wait(300);await next();await back(s.line.length,200)}
   else await decide(s,s.type==='transfer');
   q('.track').children[stage].classList.add('on')}
  alive=false;onDone(log)})().catch(e=>{console.warn('Lesson:',e);if(alive){alive=false;onExit(stage)}});
 return {stop(){alive=false},board:B,get fen(){return g.fen()},get text(){return strip(q('.bubble')?.textContent||'')},get stage(){return stage}};
}
export {NAMES};
