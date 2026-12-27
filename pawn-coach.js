import {Chess} from './chess.js';
import {describeMove,explainPosition} from './coach.js';
import {ask as askPosition} from './position-facts.js';

const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const colour=c=>c==='w'?'White':'Black';

export function boardAnswer(context,question,engine){
 const {fen,lesson,feedback}=context;
 if(!fen)return context.pageHelp;
 const game=new Chess(fen),moves=game.moves({verbose:true});
 if(game.isGameOver())return explainPosition(fen,null);
 if(/counterplay/i.test(question)){
  const queenside=/queenside/i.test(question+' '+feedback);
  return 'Counterplay means creating a threat of your own that your opponent needs to answer.'+(queenside?' On the queenside, look at the a-, b- and c-files.':'')+
   (lesson?.includes('Sicilian')&&game.get('a6')?.color==='b'&&game.get('a6')?.type==='p'?' Here Black’s pawn on a6 controls b5 and supports a later b7–b5 push. That push gains space and may prepare …b4 to attack a knight on c3.':'');
 }
 const squares=question.toLowerCase().match(/\b[a-h][1-8]\b/g)||[];
 const candidate=moves.find(m=>question.split(/[\s,?!]+/).some(word=>word===m.san.replace(/[+#]$/,'')||word===m.san)||squares.length===2&&m.from===squares[0]&&m.to===squares[1]);
 if(candidate)return describeMove(fen,candidate.from+candidate.to+(candidate.promotion||''),[]);
 if(squares.length===1){
  const sq=squares[0],piece=game.get(sq);
  const attackers=['w','b'].map(side=>{const from=game.attackers(sq,side);return colour(side)+' attacks '+sq+' from '+from.join(', ')+'.'}).filter(x=>!x.endsWith('from .'));
  return (piece?colour(piece.color)+' has a '+names[piece.type]+' on '+sq+'.':sq+' is empty.')+' '+(attackers.join(' ')||'Neither side currently attacks it.');
 }
 if(/last move|just play|just happen|previous move/i.test(question)&&feedback)return feedback;
 if(/hint/i.test(question)&&context.hint)return context.hint;
 if(lesson&&/plan|idea|opening|why/i.test(question))return [lesson,feedback].filter(Boolean).join(' ');
 if(engine?.best){
  const best=moves.find(m=>m.from+m.to+(m.promotion||'')===engine.best||m.from+m.to===engine.best),plain=t=>t.replace(/\[([a-h][1-8])\]/g,'$1');
  let threat='';try{threat=plain(askPosition('threats',game,context.side||game.turn(),null).text)}catch{}
  return [explainPosition(fen,engine).split('. ')[0].replace(/\.?$/,'.'),threat,best?'The engine’s choice for '+colour(game.turn())+' is '+best.san+'. '+describeMove(fen,engine.best,[]):''].filter(Boolean).join(' ');
 }
 return feedback||colour(game.turn())+' to move. Ask about a square or a legal move, such as '+moves[0]?.san+'.';
}

export function mountCoach(getContext,evaluate,onTrainingHelp){
 const button=document.querySelector('#pawnCoach'),dialog=document.querySelector('#coachDialog');
 const form=dialog.querySelector('form'),input=form.querySelector('textarea'),log=dialog.querySelector('[role="log"]'),subtitle=dialog.querySelector('small'),send=form.querySelector('button');
 let history=[],scope='',pending=false;
 function line(who,value){const p=document.createElement('p');p.className=who;p.textContent=value;log.append(p);log.scrollTop=log.scrollHeight;}
 function refresh(){
  const c=getContext();
  if(c.scope!==scope){scope=c.scope;history=[];log.replaceChildren();}
  subtitle.textContent=c.title;
  return c;
 }
 button.onclick=()=>{refresh();dialog.showModal();input.focus()};
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>button.focus());
 async function ask(question){
  if(pending||!question.trim())return;
  const c=refresh(),originalScope=scope;
  pending=true;send.disabled=true;input.value='';line('user',question);
  const status=dialog.querySelector('[role="status"]');status.textContent='Thinking…';
  try{
   const avoidSpoiler=c.training&&!/solution|best move|tell me the move|show me the move/i.test(question);
   let engine=null;
   if(c.fen&&!avoidSpoiler)try{engine=await evaluate(c.fen)}catch{}
   const local=avoidSpoiler&&/hint|what should|next move/i.test(question)&&c.hint?c.hint:boardAnswer(c,question,engine);
   let answer,source;
   try{
    const response=await fetch('/api/coach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,history:history.slice(-6),context:{...c,engine:engine?{best:engine.best,pv:engine.pv?.slice(0,6),depth:engine.depth}:null,boardNotes:local}}),signal:AbortSignal.timeout(25000)});
    if(!response.ok)throw Error();
    const data=await response.json();if(!data.answer)throw Error();
    answer=data.answer;source='AI coach';
   }catch{answer=local;source='Built-in coach · AI chat unavailable'}
   if(originalScope===getContext().scope){
    if(c.training)onTrainingHelp?.(question);
    line('assistant',answer);history.push({role:'user',content:question},{role:'assistant',content:answer});history=history.slice(-6);status.textContent=source;}
  }catch{status.textContent='Could not read this position. Please try again.'}
  finally{pending=false;send.disabled=false;}
 }
 form.onsubmit=e=>{e.preventDefault();ask(input.value.trim())};
 dialog.querySelector('[data-prompt]').onclick=()=>{const c=refresh();ask(c.training?'Give me a hint':c.fen?'Explain this position':'How do I use this page?')};
}
