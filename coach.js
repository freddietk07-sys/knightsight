// Explanations based on legal moves, real captures and verified engine lines.
// Evaluations are always interpreted from the side to move at the root.
import {Chess} from './chess.js';
const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const value={p:1,n:3,b:3,r:5,q:9,k:0};
const side=c=>c==='w'?'White':'Black';
const uci=m=>m.from+m.to+(m.promotion||'');
const move=(c,u)=>c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
const balance=(c,color)=>c.board().flat().reduce((n,p)=>n+(p?(p.color===color?1:-1)*value[p.type]:0),0);
const cap=m=>m.captured?names[m.captured]+' on '+(m.flags.includes('e')?m.to[0]+m.from[1]:m.to):null;
function verified(fen,root,pv=[],max=6){
 try{const c=new Chess(fen),color=c.turn(),start=balance(c,color),before=new Chess(fen),steps=[];
  for(const u of [root,...(pv[0]===root?pv.slice(1):[])].slice(0,max)){
   if(!u||!/^([a-h][1-8]){2}[qrbn]?$/.test(u))break;
   try{const m=move(c,u);steps.push({m,delta:balance(c,color)-start,mate:c.isCheckmate(),check:c.isCheck()})}catch{break}
  }
  if(!steps.length)return null;
  return {before,c,steps,color,start};
 }catch{return null}
}
function rootFacts(fen,u){
 const t=verified(fen,u,[],1);if(!t)return null;const {before,c,color}=t,m=t.steps[0].m,enemy=c.turn();
 const targets=c.board().flat().filter(p=>p&&p.color===enemy&&['q','r','k','b','n'].includes(p.type)&&c.attackers(p.square,color).includes(m.to));
 const valuable=targets.filter(p=>p.type==='k'||value[p.type]>=value[m.piece]);
 const facts=[];
 if(c.isCheckmate())facts.push('delivers checkmate — the king has no legal escape');
 else if(c.isStalemate())facts.push('results in stalemate, so the game is drawn');
 else{
  if(m.captured)facts.push('captures the '+cap(m));
  if(m.promotion)facts.push('promotes to a '+names[m.promotion]);
  if(c.isCheck())facts.push('puts '+side(enemy)+' in check');
  if(m.san.startsWith('O-O'))facts.push('castles, moving the king and rook into new positions');
  if(valuable.length>=2)facts.push('attacks both '+valuable.slice(0,2).map(p=>names[p.type]+' on '+p.square).join(' and '));
  else if(valuable.length===1&&!c.isCheck()&&!m.captured&&valuable[0].type!=='k')facts.push('attacks the '+names[valuable[0].type]+' on '+valuable[0].square);
  if(!facts.length&&before.isAttacked(m.from,enemy)&&!c.isAttacked(m.to,enemy))facts.push('moves the '+names[m.piece]+' away from attack');
  if(!facts.length&&m.piece==='p'&&['d4','e4','d5','e5'].includes(m.to))facts.push('occupies a central square');
  if(!facts.length&&['n','b'].includes(m.piece)&&m.from[1]===(color==='w'?'1':'8')&&Number(before.fen().split(' ')[5])<=12)facts.push('develops the '+names[m.piece]+' from its back rank');
 }
 return {...t,m,text:facts.length?m.san+' '+facts.join('; ')+'.':m.san+' moves the '+names[m.piece]+' to '+m.to+'.',specific:!!facts.length};
}
function replyEvidence(fen,u,pv){
 const t=verified(fen,u,pv,6);if(!t||t.steps.length<2)return '';
 const [,reply,follow]=t.steps,r=reply.m;
 if(reply.mate)return r.san+' is checkmate.';
 if(r.captured){
  let text=r.san+' takes the '+cap(r)+'.';
  if(follow?.m.captured&&follow.m.to===r.to)text+=' '+follow.m.san+' recaptures the '+names[follow.m.captured]+'.';
  else if(follow?.m.captured)text+=' '+follow.m.san+' counters by taking the '+cap(follow.m)+'.';
  // Do not call a temporary capture a material loss without its reply.
  return text;
 }
 if(reply.check)return r.san+' gives check'+(follow?', and '+follow.m.san+' is the engine’s reply.':'.');
 const tactical=t.steps.slice(2).find(x=>x.m.captured||x.mate);
 if(tactical)return 'The line continues '+t.steps.slice(1,t.steps.indexOf(tactical)+1).map(x=>x.m.san).join(' ')+(tactical.mate?', ending in checkmate.':' — '+tactical.m.san+' takes the '+cap(tactical.m)+'.');
 return 'One engine line is '+t.steps.map(x=>x.m.san).join(' ')+'.';
}
const mate=e=>e?.kind==='mate'&&!e.terminal?e.value:0;
const advantage=e=>e?.terminal==='mate'?-10000:e?.terminal==='draw'?0:e?.kind==='mate'?Math.sign(e.value||-1)*10000:Number(e?.value)||0;
const strength=e=>Math.abs(advantage(e))<40?'roughly level':Math.abs(advantage(e))<120?'a small advantage':Math.abs(advantage(e))<300?'a clear advantage':'a substantial advantage';
export function describeMove(fen,u,pv){
 const fact=rootFacts(fen,u);if(!fact)return 'The engine did not return a legal suggestion for this position.';
 return fact.text+(fact.c.isGameOver()?'':(' '+replyEvidence(fen,u,pv)).trimEnd());
}
function exchangeComparison(fen,played,best,actualPv,bestPv){
 const a=verified(fen,played,actualPv,3),b=verified(fen,best,bestPv,3);
 if(a?.steps.length!==3||b?.steps.length!==3)return '';
 const [x,y,z]=a.steps.map(s=>s.m),[i,j,k]=b.steps.map(s=>s.m);
 if(x.to===i.to&&x.captured===i.captured&&y.to===x.to&&z.to===x.to&&j.to===i.to&&k.to===i.to&&y.captured===x.piece&&j.captured===i.piece&&z.captured&&k.captured&&value[x.piece]>value[i.piece])return 'In these exchanges, '+i.san+' trades your '+names[i.piece]+' rather than your '+names[x.piece]+'.';
 return '';
}
export function explainMove(entry,m,fen){
 const u=uci(m),best=entry?.best,actual=entry?.actual;
 const played=rootFacts(fen,u);if(!played)return 'This move could not be verified.';
 if(played.c.isGameOver())return played.text;
 const opt=rootFacts(fen,best?.best),same=best?.best===u;
 if(!opt||!actual)return played.text;
 if(mate(actual)<0&&mate(best)>=0)return played.m.san+' allows a forced mate for '+side(played.c.turn())+'. '+replyEvidence(fen,u,actual.pv)+' Instead, '+opt.text;
 if(mate(best)>0&&mate(actual)<=0)return 'There was a forced mate available with '+opt.m.san+'. '+opt.text+' '+played.m.san+' misses that mating line. '+replyEvidence(fen,best.best,best.pv);
 if(same){let text=played.text;if(entry.label==='Brilliant')text+=' The engine considers the sacrifice sound in this line.';else if(entry.label==='Great')text+=' Alternatives evaluated substantially worse.';else if(entry.label==='Book')text+=' This is a recognised opening move.';return text+' '+replyEvidence(fen,u,actual.pv)}
 const bad=(entry.expectedLoss||0)>=.05;
 const a=advantage(actual),b=advantage(best);
 const result=b>=120&&a<40?'The advantage is reduced or lost.':b>=-40&&a<-120?'This leaves '+side(played.color)+' worse.':bad?'The engine prefers '+opt.m.san+'.':'Both moves remain playable; the engine slightly prefers '+opt.m.san+'.';
 const actualReply=replyEvidence(fen,u,actual.pv),bestReply=replyEvidence(fen,best.best,best.pv),exchange=exchangeComparison(fen,u,best.best,actual.pv,best.pv);
 if(exchange)return played.text+' '+actualReply+' '+exchange+' '+bestReply;
 if(bad)return played.text+' '+actualReply+' '+result+' '+opt.text+' '+bestReply;
 if(played.specific)return played.text+' '+result+' '+opt.text+' '+actualReply;
 return result+' '+opt.text+' '+actualReply;
}
export function explainPosition(fen,e){
 try{const c=new Chess(fen),turn=side(c.turn()),other=side(c.turn()==='w'?'b':'w');
 if(c.isCheckmate())return other+' has won by checkmate.';
 if(c.isDraw())return 'The position is drawn under the chess rules.';
 if(!e)return turn+' to move. The engine is calculating.';
 const cp=advantage(e),fav=cp>=0?turn:other;
 let lead=mate(e)?fav+' has a forced mate in '+Math.abs(e.value)+'.':Math.abs(cp)<40?'The engine sees a roughly balanced position.':fav+' has '+strength(e)+'.';
 if(c.isCheck())lead=turn+' is in check and must respond. '+lead;
 const fact=rootFacts(fen,e.best),material=balance(c,c.turn());
 if(!fact)return lead;
 if(Math.abs(material)>=3&&Math.abs(cp)<120)lead+=' Despite '+(material>0?turn:other)+' having about '+Math.abs(material)+' points more material, the evaluation is close.';
 return lead+' '+fact.text+' '+replyEvidence(fen,e.best,e.pv);
 }catch{return 'The position could not be analysed.'}
}
export function whiteScore(fen,e){if(!e)return null;return advantage(e)*(new Chess(fen).turn()==='w'?1:-1)}
export function compareVariation(beforeFen,before,afterFen,after,last){
 if(!before||!after||!last)return '';
 const a=whiteScore(beforeFen,before),b=whiteScore(afterFen,after),gain=(b-a)*(last.color==='w'?1:-1);
 if(Math.abs(gain)>=9990)return gain<0?'This move changes the position to a forced loss or removes a winning mate.':'This move changes the forced-mate outlook.';
 if(before.kind==='mate'||after.kind==='mate'||before.terminal||after.terminal)return '';
 if(Math.abs(gain)<40)return 'The evaluation stays similar after '+last.san+'.';
 return last.san+' '+(gain>0?'improves':'reduces')+' '+side(last.color)+'’s evaluation by about '+(Math.abs(gain)/100).toFixed(1)+' pawns.';
}

// Prefer the engine's mating result to a material gain that only looks decisive.
function matingLesson(fen, played, entry, fact) {
 const {actual, best} = entry || {};
 if (actual?.best !== played) return '';
 const score = mate(actual);
 const bestScore = mate(best);
 if (Number.isInteger(score) && score !== 0) {
  const winner = side(score > 0 ? fact.color : fact.c.turn());
  const lead = fact.m.captured ? fact.m.san + ' takes the ' + names[fact.m.captured] + '. ' : '';
  const line = verified(fen, played, actual.pv, 6)?.steps.slice(1) || [];
  const continuation = line.length ? ' One line is ' + line.map(step => step.m.san).join(' ') + '.' : '';
  return lead + winner + ' can force mate in ' + Math.abs(score) + '.' + continuation;
 }
 if (bestScore > 0 && best.best !== played) {
  const alternative = rootFacts(fen, best.best);
  if (alternative) return fact.m.san + ' misses a forced mate. Start with ' + alternative.m.san + '.';
 }
 return '';
}
export function pawnLesson(fen,played,entry){
 const fact=rootFacts(fen,played);if(!fact)return '';
 const {m,c,color}=fact,who=side(color),other=side(c.turn());
 const piece=names[m.piece];
 let text=who+' moves the '+piece+' from '+m.from+' to '+m.to+'.';
 if(c.isCheckmate())return who+' delivers checkmate. The king is in check and there is no legal reply.';
 if(c.isStalemate())return other+' has no legal move, but the king is safe. That makes this a draw by stalemate.';
 const forced=matingLesson(fen,played,entry,fact);
 if(forced)return forced;
 if(m.san.startsWith('O-O'))text=who+' castles '+(m.san.startsWith('O-O-O')?'queenside':'kingside')+', bringing the rook towards the centre.';
 else if(m.promotion)text=who+' promotes the pawn on '+m.to+' to a '+names[m.promotion]+'.';
 else if(m.captured)text=who+' uses the '+piece+' to take the '+cap(m)+'.';
 else if(fact.specific)text=who+' '+fact.text.slice(m.san.length+1).replaceAll('; ',' and ');
 if(entry?.expectedLoss>=.05&&entry.best?.best!==played){
  const line=verified(fen,played,entry.actual?.pv,2),reply=line?.steps[1];
  if(reply?.mate)return text+' That gives '+other+' checkmate with '+reply.m.san+'.';
  if(reply?.m.captured)return text+' Watch the reply: '+other+' can take the '+cap(reply.m)+' with the '+names[reply.m.piece]+'.';
  const alt=rootFacts(fen,entry.best?.best);
  if(alt)return text+' A stronger choice was '+alt.m.san+'. '+(alt.specific?'It '+alt.text.slice(alt.m.san.length+1):'Try that move to explore the difference.');
 }
 if(c.isCheck()&&!text.includes('check'))return text+' The king is in check, so '+other+' must answer it.';
 if(!m.captured&&!c.isCheck()){
  const centre=['d4','e4','d5','e5'].filter(s=>c.attackers(s,color).includes(m.to));
  if(centre.length)return text+' From '+m.to+' the '+piece+' controls '+centre.join(' and ')+'.';
 }
 return text;
}
