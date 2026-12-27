// Short facts about a position, worked out from the board and the saved engine
// lines. Pure calculation: no page, no storage, no engine calls.
// Squares are written [e5] so the screen can make them tappable.
import {Chess} from './chess.js';

export const MAX_LINE=110;
const NAME={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const VALUE={p:1,n:3,b:3,r:5,q:9,k:100};
const other=c=>c==='w'?'b':'w';
const cap=s=>s[0].toUpperCase()+s.slice(1);
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const uciOf=m=>typeof m==='string'?m:m.from+m.to+(m.promotion||'');
const play=(c,u)=>c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
const asChess=x=>typeof x==='string'?new Chess(x):x;
const asFen=x=>typeof x==='string'?x:x.fen();

/* ---------- a small board, so exchanges can be tried without move generation ---------- */
const at=s=>s.charCodeAt(0)-97+(s.charCodeAt(1)-49)*8;
const name=i=>'abcdefgh'[i&7]+((i>>3)+1);
const ref=i=>'['+(typeof i==='number'?name(i):i)+']';
const DIAG=[[1,1],[1,-1],[-1,1],[-1,-1]],LINE=[[1,0],[-1,0],[0,1],[0,-1]],JUMP=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
const step=(i,[x,y])=>{const f=(i&7)+x,r=(i>>3)+y;return f<0||f>7||r<0||r>7?-1:f+r*8};
function grid(fen){const g=Array(64).fill(null);let i=56;for(const ch of fen.split(' ')[0]){if(ch==='/')i-=16;else if(ch<'9')i+=+ch;else{const t=ch.toLowerCase();g[i++]={type:t,color:t===ch?'b':'w'}}}return g}
const rays=t=>t==='b'?DIAG:t==='r'?LINE:DIAG.concat(LINE);
/** Squares a piece attacks, stopping at the first piece in the way. */
function reach(g,i){const p=g[i],out=[];if(!p)return out;
 if(p.type==='p'){for(const x of [-1,1]){const j=step(i,[x,p.color==='w'?1:-1]);if(j>=0)out.push(j)}return out}
 if(p.type==='n'||p.type==='k'){for(const d of p.type==='n'?JUMP:rays('q')){const j=step(i,d);if(j>=0)out.push(j)}return out}
 for(const d of rays(p.type))for(let j=step(i,d);j>=0;j=step(j,d)){out.push(j);if(g[j])break}
 return out}
const hitting=(g,sq,color)=>{const out=[];for(let i=0;i<64;i++)if(g[i]?.color===color&&i!==sq&&reach(g,i).includes(sq))out.push(i);return out};
const kingAt=(g,color)=>g.findIndex(p=>p?.type==='k'&&p.color===color);
function moved(g,from,to,promotion){const h=g.slice();h[to]=promotion?{type:promotion,color:g[from].color}:g[from];h[from]=null;return h}
const crowns=(g,from,to)=>g[from].type==='p'&&(to>>3===0||to>>3===7)?'q':undefined;
/** Pieces that can legally capture on a square, cheapest first. A piece pinned to
 *  its king is left out unless it stays on the pin; a king can't take a guarded piece. */
function capturers(g,sq,by){return hitting(g,sq,by).filter(i=>{const h=moved(g,i,sq,crowns(g,i,sq)),k=kingAt(h,by);return k<0||!hitting(h,k,other(by)).length}).sort((a,b)=>VALUE[g[a].type]-VALUE[g[b].type])}
/** Static exchange: what `by` gains by starting captures on sq, both sides free to stop. */
function exchange(g,sq,by){const from=g[sq]?capturers(g,sq,by)[0]:undefined;return from===undefined?0:Math.max(0,captureGain(g,from,sq))}
function captureGain(g,from,sq){const crown=crowns(g,from,sq),h=moved(g,from,sq,crown);return VALUE[g[sq].type]+(crown?8:0)-exchange(h,sq,other(g[from].color))}
const units=(g,color)=>{const out=[];for(let i=0;i<64;i++)if(g[i]?.color===color&&g[i].type!=='k')out.push(i);return out.sort((a,b)=>VALUE[g[b].type]-VALUE[g[a].type])};
const points=(g,color)=>g.reduce((n,p)=>n+(p&&p.type!=='k'?(p.color===color?1:-1)*VALUE[p.type]:0),0);
const bestExchange=(g,by)=>Math.max(0,...units(g,other(by)).map(i=>exchange(g,i,by)));

/* ---------- wording ---------- */
/** Who is who. side is the learner's colour, or null when it isn't their game. */
function voice(side){const mine=c=>c===side,who=c=>c==='w'?'White':'Black';
 return {
  Sub:c=>!side?who(c):mine(c)?'You':'They',
  sub:c=>!side?who(c):mine(c)?'you':'they',
  obj:c=>!side?who(c):mine(c)?'you':'them',
  own:c=>!side?who(c)+'’s':mine(c)?'your':'their',
  verb:v=>side?v:v==='have'?'has':/(ch|ss|x)$/.test(v)?v+'es':v+'s',
  are:side?'are':'is',were:side?'were':'was'}}
const the=(g,i,V)=>`${V.own(g[i].color)} ${NAME[g[i].type]} on ${ref(i)}`;
const a=t=>'a '+NAME[t];
/** "a rook and two pawns" */
const things=l=>list([...new Set(l)].map(t=>{const n=l.filter(x=>x===t).length;return n>1?`${['two','three','four'][n-2]||n} ${NAME[t]}s`:a(t)}));
/** First wording that fits the coach bubble. */
const fit=(...options)=>{const all=options.flat().filter(Boolean);return all.find(t=>t.length<=MAX_LINE)||all.sort((x,y)=>x.length-y.length)[0]?.slice(0,MAX_LINE)||''};

/* ---------- loose pieces ---------- */
/** Every piece of one colour that is attacked and under-protected, or not protected at all. */
export function loosePieces(position,color){
 const g=grid(asFen(position)),opp=other(color),hanging=[],unprotected=[];
 for(const i of units(g,color)){const p=g[i],takers=capturers(g,i,opp),gain=takers.length?exchange(g,i,opp):0,guards=hitting(g,i,color);
  const row={square:name(i),type:p.type,color,gain,attackers:takers.map(name),defenders:guards.map(name)};
  if(gain>0)hanging.push(row);
  else if(!guards.length&&!takers.length)unprotected.push({...row,home:p.type==='r'&&['a1','h1','a8','h8'].includes(row.square)})}
 return {hanging:hanging.sort((x,y)=>y.gain-x.gain),unprotected}}

/* ---------- what a side could do with a free move ---------- */
/** The same position with `who` to move. Null when that would be illegal, which is
 *  exactly when the side to move is in check. En passant rights don't survive a pass. */
export function withMove(position,who){const c=asChess(position);if(c.turn()===who)return c;if(c.isCheck())return null;
 const f=c.fen().split(' ');f[1]=who;f[3]='-';try{return new Chess(f.join(' '))}catch{return null}}
/** Mates in one, winning captures, safe promotions and forks, strongest first.
 *  Give a square to look at one piece only. */
export function chances(position,who,square){
 const c=withMove(position,who);if(!c||c.isGameOver())return [];
 const g=grid(c.fen()),opp=other(who),out=[];
 for(const m of c.moves({verbose:true,...(square?{square}:{})})){const from=at(m.from),to=at(m.to),base={san:m.san,from:m.from,to:m.to,piece:m.piece};
  if(m.san.endsWith('#')){out.push({...base,kind:'mate',gain:1000});continue}
  if(m.promotion&&m.promotion!=='q')continue;
  const h=grid(m.after),back=exchange(h,to,opp),taken=m.captured?VALUE[m.captured]:0,gain=taken+(m.promotion?8:0)-back;
  if(gain>0&&(taken||m.promotion)){const square=m.isEnPassant?.()?name(to+(who==='w'?-8:8)):m.to;out.push({...base,kind:m.captured?'capture':'promotion',gain,target:m.captured||null,square,free:!capturers(h,to,opp).length});continue}
  if(back||m.captured)continue;
  const hits=reach(h,to).filter(i=>h[i]?.color===opp&&(h[i].type==='k'||captureGain(h,to,i)>=2&&capturers(h,i,who).includes(to)));
  if(hits.length>1&&hits.some(i=>h[i].type!=='k'))out.push({...base,kind:'fork',gain:Math.min(...hits.map(i=>h[i].type==='k'?9:captureGain(h,to,i)))-.5,targets:hits.map(i=>({square:name(i),type:h[i].type})).sort((x,y)=>VALUE[y.type]-VALUE[x.type])});
 }
 return out.sort((x,y)=>y.gain-x.gain||VALUE[x.piece]-VALUE[y.piece])}
/** Keep one capture per victim: three ways to take the same knight is one fact. */
const distinct=l=>{const seen=new Set();return l.filter(x=>{const k=x.kind==='mate'?'mate':x.square||x.san;return seen.has(k)?false:seen.add(k)})};

function askLoose(c,side,V){const {hanging,unprotected}=loosePieces(c,side),bare=unprotected.filter(p=>p.type!=='p'&&!p.home);
 const marks=(hanging.length?hanging:bare).slice(0,4).map(p=>p.square),arrows=hanging.slice(0,3).map(p=>({from:p.attackers[0],to:p.square}));let text;
 if(hanging.length){const p=hanging[0],n=hanging.length-1,g=grid(c.fen()),by=NAME[g[at(p.attackers[0])].type];
  text=fit(`Your ${NAME[p.type]} on ${ref(p.square)} is in trouble: ${p.defenders.length?`the ${by} on ${ref(p.attackers[0])} can take it and come out ahead`:`the ${by} on ${ref(p.attackers[0])} attacks it and nothing protects it`}.${n?` ${n} more too.`:''}`,`Your ${NAME[p.type]} on ${ref(p.square)} can be won by the ${by} on ${ref(p.attackers[0])}.`)}
 else if(bare.length)text=fit(`Nothing can be won right now, but nothing protects your ${list(bare.slice(0,2).map(p=>`${NAME[p.type]} on ${ref(p.square)}`))}.`,`Nothing can be won right now, but ${bare.length} of your pieces have no protection.`);
 else text='No loose pieces: nothing of yours can be won by a simple capture.';
 return {text,marks,arrows,items:hanging,unprotected,source:'board'}}
function sayChance(x,V,who){const vic=other(who);
 if(x.kind==='mate')return `${x.san} is checkmate`;
 if(x.kind==='capture')return `${x.san} wins ${V.own(vic)} ${NAME[x.target]} on ${ref(x.square)}`+(x.free?'':', even if it’s taken back');
 if(x.kind==='promotion')return `${x.san} makes a new queen`;
 return `${x.san} hits ${V.own(vic)} ${list(x.targets.slice(0,2).map(t=>t.type==='k'?'king':NAME[t.type]+' on '+ref(t.square)))} at once`}
function askChances(c,who,side,V){
 const threat=who!==side;
 if(c.isGameOver())return {text:c.isCheckmate()?'The game is over: checkmate.':'The game is over: a draw.',marks:[],arrows:[],items:[],source:'board'};
 if(!withMove(c,who)){const k=kingAt(grid(c.fen()),c.turn()),from=c.attackers(name(k),who);
  return {text:threat?`You’re in check from ${ref(from[0])}. Deal with that before anything else.`:`They’re in check from ${ref(from[0])} and must answer that first.`,marks:[name(k)],arrows:from.map(f=>({from:f,to:name(k)})),items:[],source:'board'}}
 const items=distinct(chances(c,who)),x=items[0],free=c.turn()!==who,rest=items.length-1;
 if(!x)return {text:threat?'No quick threat: no mate next move, and nothing of yours can simply be won.':'Nothing to win right now: no mate next move, and nothing of theirs is loose.',marks:[],arrows:[],items,source:'board'};
 const said=sayChance(x,V,who),more=x.kind!=='mate'&&rest?` ${rest} more to watch.`:'';
 return {text:threat?fit(`${free?'If you ignore it, ':''}${said}.${more}`,`${free?'If you ignore it, ':''}${said}.`,`${said}.`):fit(`${free?'Next move, ':''}${said}.${rest&&x.kind!=='mate'?` ${rest} more to look at.`:''}`,`${said}.`),marks:[x.square||x.to],arrows:[{from:x.from,to:x.to}],items,source:'board'}}

/* ---------- king safety ---------- */
export function kingSafety(position,color,side=color){
 const c=asChess(position),g=grid(c.fen()),V=voice(side),opp=other(color),k=kingAt(g,color),My=cap(V.own(color)),file=k&7,rank=color==='w'?k>>3:7-(k>>3),rights=c.getCastlingRights(color);
 const near=rays('q').map(d=>step(k,d)).filter(i=>i>=0),raiders=[...new Set(near.flatMap(i=>hitting(g,i,opp)))].filter(i=>!'pk'.includes(g[i].type)),heavy=units(g,opp).filter(i=>g[i].type!=='p'),queen=heavy.some(i=>g[i].type==='q');
 const base={square:name(k),raiders:raiders.map(name),source:'board'},out=(level,text,extra=[])=>({...base,level,text,marks:[name(k),...extra],arrows:[]});
 if(c.turn()===color&&c.isCheck())return out('danger',c.isCheckmate()?`${My} king has been checkmated.`:`${My} king is in check on ${ref(k)}.`);
 if(!queen&&heavy.reduce((n,i)=>n+VALUE[g[i].type],0)<=13)return out('safe',`The queens are off and few attackers are left, so ${V.own(color)} king can come out and help.`);
 const front=[-1,0,1].filter(x=>file+x>=0&&file+x<8),cover=front.filter(x=>[1,2].some(y=>{const i=step(k,[x,color==='w'?y:-y]);return i>=0&&g[i]?.type==='p'&&g[i].color===color}));
 const open=front.map(x=>file+x).filter(f=>![0,1,2,3,4,5,6,7].some(r=>g[f+r*8]?.type==='p'&&g[f+r*8].color===color)).map(f=>[f,heavy.find(i=>'rq'.includes(g[i].type)&&(i&7)===f)]).find(x=>x[1]!==undefined);
 if(raiders.length>=3)return out('danger',`${raiders.length} enemy pieces aim at squares next to ${V.own(color)} king on ${ref(k)}.`,raiders.slice(0,3).map(name));
 if(open&&rank<=1)return out('watch',`None of ${V.own(color)} pawns guard the ${'abcdefgh'[open[0]]}-file by ${V.own(color)} king, and ${the(g,open[1],V)} is on it.`,[name(open[1])]);
 if(rank===0&&(file===3||file===4)&&(rights.k||rights.q))return out('watch',`${My} king is still in the middle on ${ref(k)}. Castling is still possible.`);
 if(rank<=1&&file>1&&file<5)return out('watch',`${My} king is in the middle on ${ref(k)} and can’t castle any more.`);
 if(rank>1)return out(queen?'danger':'watch',`${My} king is out on ${ref(k)}, away from its pawns.`);
 return cover.length>=2?out('safe',`${My} king on ${ref(k)} has ${cover.length} pawns in front of it${raiders.length?`, with ${raiders.length===1?'one piece':'two pieces'} looking that way`:''}.`):out('watch',`${My} king on ${ref(k)} has ${cover.length?'only one pawn':'no pawns'} in front of it.`)}

/* ---------- what a move does ---------- */
const home=(p,i)=>'nb'.includes(p.type)&&i>>3===(p.color==='w'?0:7);
function shielded(g,i,j){// the piece standing alone between i and j on a line, if any
 const dx=Math.sign((j&7)-(i&7)),dy=Math.sign((j>>3)-(i>>3));if((j&7)-(i&7)&&(j>>3)-(i>>3)&&Math.abs((j&7)-(i&7))!==Math.abs((j>>3)-(i>>3)))return -1;
 let found=-1;for(let k=step(i,[dx,dy]);k>=0&&k!==j;k=step(k,[dx,dy]))if(g[k]){if(found>=0)return -1;found=k}return found}
const passed=(g,i)=>{const p=g[i],d=p.color==='w'?1:-1;for(let r=(i>>3)+d;r>=0&&r<8;r+=d)for(const x of [-1,0,1]){const f=(i&7)+x;if(f>=0&&f<8){const q=g[f+r*8];if(q?.type==='p'&&q.color!==p.color)return false}}return true};
/** Facts about one legal move, most useful first. Each has a clause that follows
 *  "it" or a piece name, a full sentence, and whether it forces matters. `line` is the
 *  engine line starting with this move; `previous` is the move before it, if known. */
export function moveFacts(before,move,side=null,line=[],previous=null){
 const c=new Chess(asFen(before)),fen=c.fen(),root=new Chess(fen),m=play(c,uciOf(move)),V=voice(side),M=m.color,P=other(M),g=grid(fen),h=grid(m.after),from=at(m.from),to=at(m.to),out=[];
 const p=h[to],me=NAME[m.piece],My=cap(V.own(M))+' '+me,own=V.own(M),their=V.own(P),S=V.Sub(M),v=V.verb;
 const add=(kind,strong,clause,sentence,squares=[])=>out.push({kind,strong,clause,brief:clause.replace(/, (which nothing protects|protected by .*)$/,''),text:sentence||`${My} ${clause}.`,squares:squares.map(i=>typeof i==='number'?name(i):i)});
 if(c.isCheckmate()){add('mate',true,'is checkmate',m.piece==='p'||m.san.startsWith('O')?`Checkmate. ${cap(their)} king is attacked and has no way out.`:`Checkmate from the ${NAME[p.type]} on ${ref(to)}. ${cap(their)} king has no way out.`,[to]);return out}
 if(c.isStalemate()){add('stalemate',true,'is stalemate',`Stalemate: ${V.sub(P)} ${v('have')} no legal move but ${V.are} not in check, so it’s a draw.`,[kingAt(h,P)]);return out}
 if(c.isInsufficientMaterial()){add('draw',true,'leaves a drawn game','A draw: neither side has enough pieces left to checkmate.');return out}
 const reach1=reach(h,to),back=capturers(h,to,P),lost=exchange(h,to,P),check=c.isCheck(),kP=kingAt(h,P);
 const prey=i=>h[i]?.color===P&&h[i].type!=='k'&&capturers(h,i,M).includes(to)&&captureGain(h,to,i)>0;
 const targets=lost?[]:reach1.filter(prey).sort((x,y)=>VALUE[h[y].type]-VALUE[h[x].type]);
 const bare=i=>!hitting(h,i,P).length;
 // forcing facts
 if(m.promotion)add('promote',true,`makes a new ${NAME[m.promotion]}`,`${S} ${v('make')} a new ${NAME[m.promotion]} on ${ref(to)}${back.length?', though it can be taken':''}.`,[to]);
 if(m.captured){const sq=m.isEnPassant()?ref(to+(M==='w'?-8:8)):ref(to),what=NAME[m.captured],up=VALUE[m.captured]-lost,tail=check?' with check':'';
  if(previous?.captured&&previous.to===m.to)add('recapture',false,`takes back on ${sq}`,VALUE[previous.captured]===VALUE[m.captured]?`${S} ${v('take')} back on ${sq}, so it’s an even trade.`:`${S} ${v('take')} back the ${what} on ${sq}.`,[to]);
  else if(!back.length)add('capture',true,`takes the ${what} on ${sq}${tail}, and nothing can take back`,`${S} ${v('take')} the ${what} on ${sq}${tail}, and nothing can take back.`,[to]);
  else if(line[1]?.slice(2,4)===m.to&&VALUE[m.captured]===VALUE[m.piece])add('trade',false,m.captured===m.piece?`trades ${what}s on ${sq}`:`trades a ${me} for a ${what} on ${sq}`,m.captured===m.piece?`${S} ${v('trade')} ${what}s on ${sq}.`:`${S} ${v('trade')} ${own} ${me} for the ${what} on ${sq}.`,[to]);
  else if(up>0)add('capture',true,`takes the ${what} on ${sq}${tail} and comes out ahead`,VALUE[m.captured]>VALUE[m.piece]?`${S} ${v('take')} the ${what} on ${sq} with a ${me}. That’s a gain even if it’s taken back.`:`${S} ${v('take')} the ${what} on ${sq}${tail}, and taking back would cost ${V.obj(P)}.`,[to]);
  else if(up===0)add('capture',true,`takes the ${what} on ${sq}${tail}`,`${S} ${v('take')} the ${what} on ${sq}${tail}. The ${NAME[h[back[0]].type]} on ${ref(back[0])} can take back.`,[to]);
  else add('capture',true,`takes the ${what} on ${sq}${tail}`,`${S} ${v('take')} the ${what} on ${sq}${tail}. The ${me} can be taken there.`,[to])}
 if(check){const direct=reach1.includes(kP),src=direct?to:hitting(h,kP,M)[0],replies=c.moves({verbose:true}),kingOnly=replies.every(r=>r.piece==='k'),castle=kingOnly&&!replies.some(r=>r.captured)&&Object.values(c.getCastlingRights(P)).some(Boolean);
  const from1=direct?`Check from the ${NAME[p.type]} on ${ref(to)}`:`Moving the ${me} uncovers check from the ${NAME[h[src].type]} on ${ref(src)}`;
  if(targets.length)add('fork',true,`gives check and hits ${the(h,targets[0],V)}`,`Check, and ${own} ${NAME[p.type]} also hits ${the(h,targets[0],V)}.`,[kP,targets[0]]);
  else if(!m.captured)add('check',true,'gives check',replies.length===1?`${from1}. There’s only one legal reply.`:castle?`${from1}. ${cap(their)} king has to move, so it can’t castle later.`:kingOnly?`${from1}. ${cap(their)} king has to move.`:`${from1}.`,[kP,src])}
 else{// mate threats, made and stopped
  const next=withMove(c,M)?.moves({verbose:true}).find(x=>x.san.endsWith('#'));
  if(next)add('threat-mate',true,`threatens ${next.san}, checkmate`,`${S} now ${v('threaten')} ${next.san}, checkmate.`,[next.from,next.to])}
 const passedOn=root.isCheck()?null:withMove(root,P),was=passedOn?.moves({verbose:true}).find(x=>x.san.endsWith('#'));
 if(was&&!c.moves().some(x=>x.endsWith('#')))add('stop-mate',true,`stops ${was.san}, which was checkmate`,`This stops ${was.san}, which would have been checkmate.`,[was.from,was.to]);
 if(root.isCheck()&&!m.captured){const k=kingAt(g,M),src=hitting(g,k,P)[0];add('answer-check',root.moves().length===1,'gets out of check',root.moves().length===1?`${S} ${V.were} in check from ${ref(src)}, and this was the only legal move.`:m.piece==='k'?`${cap(own)} king steps out of check from the ${NAME[g[src].type]} on ${ref(src)}.`:`${My} blocks the check from the ${NAME[g[src].type]} on ${ref(src)}.`,[src,to])}
 else if(root.moves().length===1)add('only-move',true,'was the only legal move','This was the only legal move.');
 if(m.san.startsWith('O-O'))add('castle',false,`tucks the king away and brings the rook out`,`${S} ${v('castle')}: the king is tucked away and the rook reaches ${ref(m.to[0]==='g'?'f'+m.to[1]:'d'+m.to[1])}.`,[to]);
 if(lost>=2&&!m.captured&&back.length)add('offer',true,`offers the ${me} on ${ref(to)}`,`${My} on ${ref(to)} can be taken by the ${NAME[h[back[0]].type]} on ${ref(back[0])}.`,[to,back[0]]);
 // threats against pieces
 if(!check&&targets.length>1&&targets.filter(i=>captureGain(h,to,i)>=2).length>1)add('fork',true,`hits ${list(targets.slice(0,2).map(i=>the(h,i,V)))}`,`One move, two targets: ${list(targets.slice(0,2).map(i=>the(h,i,V)))}.`,targets.slice(0,2));
 if(!check&&!lost&&m.piece!=='p'&&m.piece!=='k'){const next=chances(c,M,m.to).find(x=>x.kind==='fork'&&x.gain>=2);if(next)add('threat-fork',true,`threatens ${next.san}, hitting ${list(next.targets.slice(0,2).map(t=>t.type==='k'?'the king':`the ${NAME[t.type]} on ${ref(t.square)}`))}`,null,[to,next.to,...next.targets.map(t=>t.square)])}
 const inDanger=lost?[]:units(g,M).filter(i=>exchange(g,i,P)>0),attackerOf=i=>capturers(g,i,P)[0];
 if(inDanger.includes(from)&&!m.captured&&VALUE[m.piece]>=3){const by=attackerOf(from);add('save',false,`gets the ${me} away from the ${NAME[g[by].type]} on ${ref(by)}`,`${My} gets away from the ${NAME[g[by].type]} on ${ref(by)}.`,[to,by])}
 if(!check&&targets.length){const i=targets[0],fresh=!reach(g,from).includes(i);if(fresh)add('attack',VALUE[h[i].type]>=3,`attacks ${the(h,i,V)}`+(bare(i)&&VALUE[h[i].type]<=VALUE[p.type]?', which nothing protects':''),null,[i])}
 for(const i of inDanger){if(i===from||!h[i]||exchange(h,i,P)>0)continue;const by=attackerOf(i);if(m.captured&&by===to)continue;const it=`the ${NAME[g[i].type]} on ${ref(i)}`;
  if(reach1.includes(i))add('guard',VALUE[g[i].type]>=3,`protects ${it} from the ${NAME[g[by].type]} on ${ref(by)}`,null,[i,by]);
  else if(shielded(h,by,i)===to)add('guard',VALUE[g[i].type]>=3,`blocks the ${NAME[g[by].type]} on ${ref(by)} from ${it}`,null,[i,by])}
 for(let i=0;i<64;i++){const q=h[i];if(i===to||q?.color!==M||!'brq'.includes(q.type)||!same(g[i],q))continue;const old=reach(g,i),fresh=reach(h,i).filter(j=>!old.includes(j));
  const hit=fresh.find(j=>h[j]?.color===P&&h[j].type!=='k'&&capturers(h,j,M).includes(i)&&captureGain(h,i,j)>0);
  if(hit!==undefined&&!check)add('discover',VALUE[h[hit].type]>=3,`lets ${own} ${NAME[q.type]} on ${ref(i)} attack ${the(h,hit,V)}`,`Moving this ${me} lets ${own} ${NAME[q.type]} on ${ref(i)} attack ${the(h,hit,V)}.`,[i,hit])}
 if('brq'.includes(p.type)&&!lost){for(const big of [kP,...units(h,P).filter(i=>h[i].type==='q'&&p.type!=='q')]){if(!lineUp(h,to,big))continue;const mid=shielded(h,to,big);if(mid<0||h[mid].color!==P||h[mid].type==='p'&&h[big].type!=='k'||h[mid].type==='q')continue;if(shielded(g,from,big)===mid&&lineUp(g,from,big))continue;
   add('pin',h[mid].type!=='p',`pins ${the(h,mid,V)} to the ${NAME[h[big].type]}`,null,[mid,big]);break}}
 // quieter points
 const early=+fen.split(' ')[5]<=12,men=h.filter(Boolean).length,weak=reach1.find(i=>h[i]?.type==='p'&&h[i].color===P&&!reach(g,from).includes(i)&&hitting(h,i,P).every(j=>h[j].type==='k')&&hitting(h,i,P).length);
 if(weak!==undefined&&!lost)add('aim',false,`aims at ${ref(weak)}, which only ${their} king protects`,null,[weak]);
 if(m.piece==='p'&&passed(h,to)&&!lost){const n=M==='w'?7-(to>>3):to>>3;if(n&&n<=4)add('passed',n<=2,`is ${n===1?'one square':n+' squares'} from becoming a queen`,`${My} on ${ref(to)} is ${n===1?'one square':n+' squares'} from becoming a queen.`,[to])}
 if(m.piece==='p'){const lines=[];for(let i=0;i<64;i++){const q=h[i];if(q?.color===M&&'bqr'.includes(q.type)&&same(g[i],q)&&reach(h,i).filter(j=>h[j]?.color!==M).length-reach(g,i).filter(j=>g[j]?.color!==M).length>=2)lines.push(i)}
  const centre=['d4','e4','d5','e5'].includes(m.to),open=lines.map(i=>`${NAME[h[i].type]} on ${ref(i)}`);
  if(centre&&early)add('centre',false,open.length?`takes space in the centre and opens a line for the ${NAME[h[lines[0]].type]} on ${ref(lines[0])}`:'takes space in the centre',null,[to,...lines]);
  else if(open.length)add('open',false,`opens a line for ${own} ${list(open.slice(0,2))}`,null,lines);
  const kM=kingAt(h,M),luft=rays('q').map(d=>step(kM,d)).filter(i=>i>=0);if((kM>>3)===(M==='w'?0:7)&&luft.includes(from)&&!luft.some(i=>i>>3!==kM>>3&&!g[i])&&!hitting(h,from,P).length)add('escape',false,`gives the king an escape square on ${ref(from)}`,`This gives ${own} king an escape square on ${ref(from)}.`,[from]);
  if(passedOn){const stop=reach1.filter(i=>!h[i]&&!reach(g,from).includes(i)),can=passedOn.moves({verbose:true}).find(x=>'nbq'.includes(x.piece)&&!x.captured&&stop.includes(at(x.to))&&(M==='w'?at(x.to)>>3<=4:at(x.to)>>3>=3)&&!exchange(moved(g,at(x.from),at(x.to)),at(x.to),M));
   if(can)add('keep-out',false,`keeps ${their} ${NAME[can.piece]} out of ${ref(can.to)}`,null,[can.to])}}
 if(m.piece==='r'&&(from&7)!==(to&7)){const f=to&7,pawns=[0,1,2,3,4,5,6,7].map(r=>h[f+r*8]).filter(q=>q?.type==='p');if(!pawns.length)add('file',false,`takes the open ${'abcdefgh'[f]}-file`,null,[to]);else if(pawns.every(q=>q.color===P))add('file',false,`takes the ${'abcdefgh'[f]}-file, with none of ${own} pawns in the way`,null,[to])}
 const newGuard=reach1.filter(i=>h[i]?.color===M&&h[i].type!=='k'&&!reach(g,from).includes(i)&&!(h[i].type==='r'&&['a1','h1','a8','h8'].includes(name(i))&&!hitting(h,i,P).length)),aid=newGuard.find(i=>hitting(h,i,P).length)??newGuard.find(i=>hitting(h,i,M).length===1&&h[i].type!=='p')??newGuard.find(i=>hitting(h,i,M).length===1);
 const poke=reach1.filter(i=>h[i]?.color===P&&h[i].type!=='k'&&!reach(g,from).includes(i)).sort((x,y)=>VALUE[h[y].type]-VALUE[h[x].type])[0];
 if(poke!==undefined&&!lost&&!check){const d=capturers(h,poke,P).length?null:hitting(h,poke,P)[0],by=d??hitting(h,poke,P)[0];if(by!==undefined)add('press',false,`attacks ${the(h,poke,V)}, protected by the ${NAME[h[by].type]} on ${ref(by)}`,`${My} attacks ${the(h,poke,V)}. The ${NAME[h[by].type]} on ${ref(by)} protects it.`,[poke,by])}
 const rank=M==='w'?0:7,twins=x=>{const r=[0,1,2,3,4,5,6,7].map(f=>f+rank*8).filter(i=>x[i]?.type==='r'&&x[i].color===M);return r.length===2&&reach(x,r[0]).includes(r[1])};
 if(twins(h)&&!twins(g))add('connect',false,`connects ${own} rooks, so they protect each other`,null,[to]);
 if(aid!==undefined&&!lost)add('support',false,hitting(h,aid,M).length===1?`protects the ${NAME[h[aid].type]} on ${ref(aid)}`:`adds protection to the ${NAME[h[aid].type]} on ${ref(aid)}`,null,[aid]);
 // always something: the squares the piece now covers, or where the king is heading
 const useful=i=>!(h[i]?.color===M)&&!reach(g,from).includes(i),worth=i=>(['d4','e4','d5','e5'].includes(name(i))?3:0)+(rays('q').some(d=>step(kP,d)===i)?2:0)+((M==='w'?i>>3:7-(i>>3))>=4?1:0);
 const cover=reach1.filter(i=>useful(i)&&i!==from).sort((x,y)=>worth(y)-worth(x)).slice(0,2);
 if('nb'.includes(p.type)&&to>>3===rank&&from>>3!==rank)add('retreat',false,`goes back to ${own} first rank`,null,[to]);
 else if(home(g[from],from)&&!m.captured)add('develop',false,cover.length?`joins the game and covers ${list(cover.map(ref))}`:'joins the game',null,cover);
 else if(m.piece==='k'){const goal=units(h,P).concat(units(h,M)).filter(i=>h[i].type==='p').map(i=>[i,dist(to,i),dist(from,i)]).filter(x=>x[1]<x[2]).sort((x,y)=>x[1]-y[1])[0],mid=i=>Math.max(Math.abs((i&7)-3.5),Math.abs((i>>3)-3.5));
  if(men<=16&&goal)add('king-walk',false,`moves closer to ${h[goal[0]].color===M?own:their} pawn on ${ref(goal[0])}`,null,[goal[0]]);
  else if(men<=16&&mid(to)<mid(from))add('king-walk',false,'moves closer to the centre',null,[to]);
  else if(Object.values(root.getCastlingRights(M)).some(Boolean))add('king-step',false,'moves, so it can’t castle any more',null,[to]);
  else add('king-step',false,['a1','h1','a8','h8'].includes(m.to)?`steps into the corner on ${ref(to)}`:`steps from ${ref(from)} to ${ref(to)}`,null,[to])}
 else if(newGuard.length&&!(cover.length&&worth(cover[0]))&&!lost)add('back-up',false,`backs up the ${NAME[h[newGuard[0]].type]} on ${ref(newGuard[0])}`,null,[newGuard[0]]);
 else if(cover.length)add('cover',false,`covers ${list(cover.map(ref))}`,`${My} now covers ${list(cover.map(ref))}.`,cover);
 if(!out.length)add('step',false,`moves from ${ref(from)} to ${ref(to)}`,null,[to]);
 return out}
const same=(x,y)=>!!x&&!!y&&x.type===y.type&&x.color===y.color;
const dist=(i,j)=>Math.max(Math.abs((i&7)-(j&7)),Math.abs((i>>3)-(j>>3)));
const lineUp=(g,i,j)=>{const x=Math.abs((i&7)-(j&7)),y=Math.abs((i>>3)-(j>>3)),t=g[i]?.type;return x===y&&x?'bq'.includes(t):(!x!==!y)&&'rq'.includes(t)};

/** What the last move changed, for the Ask button. */
export function lastMoveChange(before,move,side){
 const facts=moveFacts(before,move,side),g=grid(asFen(before)),c=new Chess(asFen(before)),m=play(c,uciOf(move)),h=grid(m.after),V=voice(side),M=m.color,P=other(M),items=facts.slice(0,3);
 // Pieces the move stopped looking after.
 const dropped=units(h,M).filter(i=>i!==at(m.to)&&exchange(h,i,P)>0&&!(g[i]===undefined)&&exchange(g,i,P)===0);
 const left=dropped[0]===undefined?null:{kind:'left',strong:true,clause:`leaves ${the(h,dropped[0],V)} short of protection`,text:`It also leaves ${the(h,dropped[0],V)} short of protection.`,squares:[name(dropped[0])]};
 return {text:fit(left&&`${facts[0].text} ${left.text}`,left&&`${m.san} leaves ${the(h,dropped[0],V)} short of protection.`,facts[0].text),marks:left?left.squares:facts[0].squares.slice(0,3),arrows:[{from:m.from,to:m.to}],items:left?[left,...items]:items,source:'board'}}

/** One Ask button: 'threats', 'targets', 'loose', 'king' or 'last'. */
export function ask(kind,position,side,last=null){const c=asChess(position),V=voice(side);
 return kind==='threats'?askChances(c,other(side),side,V):kind==='targets'?askChances(c,side,side,V):kind==='loose'?askLoose(c,side,V):kind==='king'?kingSafety(c,side,side):kind==='last'&&last?.move&&last.before?lastMoveChange(last.before,last.move,side):null}
/** Everything the coach's Ask buttons need. `last` is optional: {before, move}. */
export function positionFacts(position,side,last=null){return Object.fromEntries(['threats','targets','loose','king','last'].map(k=>[k,ask(k,position,side,last)]))}

/* ---------- engine lines ---------- */
function walk(fen,pv,max=10){const c=new Chess(fen),M=c.turn(),start=points(grid(fen),M),steps=[];
 for(const u of (pv||[]).slice(0,max)){try{const m=play(c,u);steps.push({m,delta:points(grid(m.after),M)-start,mate:c.isCheckmate()})}catch{break}}
 return {steps,M}}
/** Material the mover really ends up with. Only positions where the captures have
 *  stopped count, and the balance must hold until the end of the saved line. */
function settle(fen,pv){const {steps,M}=walk(fen,pv);if(!steps.length)return null;
 const loud=s=>s&&(s.m.captured||s.m.promotion),quiet=steps.map((s,i)=>({i,delta:s.delta})).filter(({i})=>!loud(steps[i+1]));
 const end=grid(steps.at(-1).m.after),turn=other(steps.at(-1).m.color),swing=steps.at(-1).mate?0:bestExchange(end,turn)*(turn===M?1:-1);
 quiet.at(-1).delta+=swing;
 const net=quiet.at(-1).delta;
 const hold=ok=>{let k=quiet.length;while(k&&ok(quiet[k-1].delta))k--;return quiet[k]};
 return {steps,M,net,quiet,hold,swing}}
/** Which pieces changed hands by step k, with even swaps cancelled. */
function ledger(steps,k,M){const lost=[],got=[],crowned=new Set();steps.slice(0,k+1).forEach(({m})=>{// a promoted piece only ever cost a pawn
  if(m.captured)(m.color===M?got:lost).push(crowned.delete(m.to)?'p':m.captured);if(m.promotion||crowned.delete(m.from))crowned.add(m.to)});
 for(const t of [...lost]){const j=got.findIndex(x=>VALUE[x]===VALUE[t]);if(j>=0){got.splice(j,1);lost.splice(lost.indexOf(t),1)}}
 const by=(x,y)=>VALUE[y]-VALUE[x];return {lost:lost.sort(by),got:got.sort(by),crown:steps.slice(0,k+1).find(({m})=>m.promotion)?.m}}
const worthOf=l=>l.reduce((n,t)=>n+VALUE[t],0);

function lossLine(fen,entry,V,best){
 const s=settle(fen,entry.actual?.pv);if(!s||s.steps.length<2)return null;const {steps,M}=s,P=other(M),bestNet=best?.net??0;
 for(const T of [2,1]){if(s.net>-T||bestNet-s.net<T)continue;const e=s.hold(d=>d<=-T);if(!e||e.i<1||e.i>6)continue;
  const {lost,got,crown}=ledger(steps,e.i,M),played=steps[0].m,reply=steps[1].m,g=grid(fen),h=grid(played.after),own=V.own(M),They=V.Sub(P),they=V.sub(P);
  if(crown&&crown.color===P)return {rank:T,piece:false,text:fit(`This lets ${V.obj(P)} make a new ${NAME[crown.promotion]} with ${crown.san}.`),squares:[crown.to]};
  if(!lost.length||worthOf(lost)-worthOf(got)<T)continue;
  const piece=lost[0]!=='p';
  const long=lost.length>2||got.length>2;
  if(long)return {rank:T,piece,text:fit(`After ${reply.san}, the captures cost ${V.obj(M)} about ${Math.round(-e.delta)} points of material.`),squares:[reply.to]};
  const k=steps.findIndex(({m},i)=>i&&i<=e.i&&m.color===P&&m.captured===lost[0]);if(k<0)continue;const key=steps[k].m,what=NAME[lost[0]],swap=got.length?` for ${things(got)}`:'',sq=ref(key.to);
  const lose=(lost.length>1?things(lost):`${own} ${what}`)+swap,taker=`${NAME[key.piece]} on ${ref(key.from)}`;
  if(k===1){const i=at(key.to),f=at(key.from),from=at(played.from);let why=[];
   if(key.to===played.to)why=[`This loses ${lose}: ${lost.length>1?`${they} can play ${key.san}`:`the ${taker} can take it on ${sq}`}.`];
   else if(!swap&&lost.length===1){const guard=reach(g,from).includes(i)&&!reach(h,at(played.to)).includes(i),hung=exchange(g,i,P)>0,lined=!reach(g,f).includes(i);
    if(lined&&!hung)why=[`Moving the ${NAME[played.piece]} opens the way for ${key.san}, which wins ${own} ${what}.`];
    else if(hung)why=[`${cap(own)} ${what} on ${sq} was already under attack, and now ${key.san} wins it.`];
    else if(guard)why=[`${cap(own)} ${NAME[played.piece]} was protecting the ${what} on ${sq}. Now ${key.san} wins it.`]}
   return {rank:T,piece,text:fit(...why,!swap&&lost.length===1&&`This loses ${own} ${what} on ${sq}: ${they} can play ${key.san}.`,`This loses ${lose}: ${they} can play ${key.san}.`,`This loses material: ${they} can play ${key.san}.`),squares:[key.to,key.from]}}
  const hits=moveFacts(played.after,uciOf(reply),V.side).find(f=>f.kind==='fork');
  return {rank:T,piece,text:fit(hits&&`${They} ${V.verb('have')} ${reply.san}, which ${hits.brief}.`,`After ${reply.san}, ${V.sub(M)} ${V.verb('lose')} ${swap||lost.length>1||lost[0]==='p'?things(lost)+swap:own+' '+what}.`),squares:[reply.to,key.to]}}
 return null}
function winLine(fen,entry,V,actual,previous){
 const s=settle(fen,entry.best?.pv);if(!s)return null;const {steps,M}=s,got0=actual?.net??0;
 for(const T of [2,1]){if(s.net<T||s.net-got0<T)continue;const e=s.hold(d=>d>=T);if(!e||e.i>6)continue;
  const {lost,got,crown}=ledger(steps,e.i,M),x=steps[0].m,S=V.Sub(M),them=V.own(other(M));
  if(crown&&crown.color===M)return {rank:T,text:fit(`${S} missed ${x.san}, which leads to a new ${NAME[crown.promotion]}.`),squares:[x.to]};
  if(!got.length||worthOf(got)-worthOf(lost)<T)continue;
  const what=lost.length>2||got.length>2?`about ${Math.round(e.delta)} points of material`:things(got)+(lost.length?` for ${things(lost)}`:''),fork=moveFacts(fen,uciOf(x),V.side).find(f=>f.kind==='fork');
  if(previous?.captured&&previous.to===x.to&&x.captured)return {rank:T,text:fit(`${S} missed the chance to take back on ${ref(x.to)} with ${x.san}.`),squares:[x.to]};
  const direct=x.captured===got[0]&&!lost.length&&got.length===1;
  return {rank:T,text:fit(fork&&!direct&&`${S} missed ${x.san}, which ${fork.brief}.`,direct&&`${S} missed ${x.san}, winning ${them} ${NAME[got[0]]} on ${ref(x.isEnPassant()?x.to[0]+x.from[1]:x.to)}.`,`${S} missed ${x.san}, which wins ${what}.`),squares:[x.to]}}
 return null}
const standing=(e,V,M)=>{const v=e.kind==='mate'?Math.sign(e.value||-1)*9999:Number(e.value)||0,s=v>0?M:other(M);return Math.abs(v)<60?'about level':Math.abs(v)<300?`better for ${V.obj(s)}`:`winning for ${V.obj(s)}`};

/** One point about a move, most important first:
 *  mate, lost piece, missed win, missed chance, then what the move does.
 *  `previous` (the move before, if any) lets it recognise a recapture. */
export function oneLine(input){return explainLine(input).text}
/** The same, with its kind and the squares it talks about: {kind, text, squares}. */
export function explainLine({before,move,entry=null,side=null,previous=null}){
 const fen=asFen(before),V={...voice(side),side},u=uciOf(move);let c,m;
 try{c=new Chess(fen);m=play(c,u)}catch{return {kind:'none',text:'',squares:[]}}
 const M=m.color,P=other(M),S=V.Sub(M),done=(kind,text,squares=[])=>({kind,text,squares});
 const best=entry?.best,actual=entry?.actual,loss=Number(entry?.expectedLoss)||0,facts=moveFacts(fen,u,side,actual?.pv?.[0]===u.slice(0,4)+(m.promotion||'')?actual.pv:[],previous);
 if(['mate','stalemate','draw'].includes(facts[0].kind)){
  if(facts[0].kind!=='mate'&&best&&(best.kind==='mate'&&best.value>0||best.kind==='cp'&&best.value>=300))return done('missed-win',fit(`${facts[0].kind==='stalemate'?`Stalemate: ${V.sub(P)} ${V.verb('have')} no legal move, so it’s a draw`:'Now it’s a draw'}. ${S} ${V.were} winning.`),facts[0].squares);
  return done(facts[0].kind,fit(facts[0].text),facts[0].squares)}
 const mate=e=>e?.kind==='mate'&&!e.terminal?e.value:0,san=(x,n=0)=>{try{const q=new Chess(fen);let r;for(let i=0;i<=n;i++)r=play(q,x.pv?.[i]||(!i&&x.best));return r}catch{return null}};
 const own=V.own(M),bestMove=best?.best&&best.best!==u?san({pv:[best.best]}):null;
 // 1. forced mates
 if(mate(actual)<0){const n=-mate(actual),r=san(actual,1),start=r?`, starting with ${r.san}`:'';
  if(mate(best)>=0)return done('allows-mate',n===1&&r?fit(`${side&&M!==side?'They let you play':side?'This lets them play':`This allows`} ${r.san}, which is checkmate.`):fit(`${side&&M!==side?'They let you force':side?'This lets them force':'This allows forced'} mate in ${n}${start}.`,`This allows mate in ${n}${start}.`),r?[r.to,r.from]:[]);
  if(n<-mate(best)-1&&bestMove)return done('allows-mate',fit(n===1&&r&&`This allows ${r.san}, checkmate. ${bestMove.san} held out longer.`,`This allows mate in ${n}${start}. ${bestMove.san} held out longer.`,`This allows mate in ${n}. ${bestMove.san} held out longer.`),r?[r.to]:[]);
  return done('losing-mate',fit(n===1&&r?`Nothing stops checkmate now: ${r.san} is next.`:`Mate in ${n} can’t be stopped now${r?`: ${r.san} comes next`:''}.`),r?[r.to]:[])}
 if(mate(best)>0&&mate(actual)<=0&&bestMove){const n=mate(best);return done('missed-mate',n===1?`${S} missed checkmate: ${bestMove.san}.`:`${S} missed mate in ${n}, starting with ${bestMove.san}.`,[bestMove.to,bestMove.from])}
 if(mate(actual)>1){const n=mate(actual)-1;return done('forces-mate',fit(n===1?`This sets up checkmate on ${own} next move, whatever ${V.sub(P)} ${V.verb('do').replace('dos','does')}.`:`This forces mate in ${n} more moves.`),[m.to])}
 const book=entry?.label==='Book',bad=loss>=.05&&!!bestMove&&!book,A=actual?.pv?.[0]===uciOf(m)?settle(fen,actual.pv):null,B=best?.pv?.length&&best.pv[0]===best.best?settle(fen,best.pv):null;
 if(book){const gift=A&&lossLine(fen,entry,V,B);if(gift?.rank===1&&gift.squares[0]===m.to&&!m.captured)return done('gambit',fit(`A known gambit: ${V.sub(M)} ${V.verb('offer')} the ${NAME[m.piece]} on ${ref(m.to)}.`),[m.to])}
 if(bad){
  // 2. lost piece, 3. missed win, then the same two for a pawn
  const drop=A&&lossLine(fen,entry,V,B),miss=B&&winLine(fen,entry,V,A,previous);
  if(drop?.rank===2)return done(drop.piece?'lost-piece':'lost-pawn',drop.text,drop.squares);
  if(miss?.rank===2)return done('missed-win',miss.text,miss.squares);
  if(drop)return done(drop.piece?'lost-piece':'lost-pawn',drop.text,drop.squares);
  if(miss)return done('missed-pawn',miss.text,miss.squares);
  // 4. a better idea, from the engine's own first choice or its reply
  const WEAK=['step','king-step','retreat','only-move','answer-check','offer'],ideas=moveFacts(fen,best.best,side,best.pv,previous).filter(f=>!WEAK.includes(f.kind)),idea=ideas[0]?.kind==='check'&&ideas[1]?{...ideas[1],strong:false,brief:`gives check and ${ideas[1].brief}`}:ideas[0];
  const reply=san(actual,1),answers=reply?moveFacts(m.after,uciOf(reply),side,actual.pv.slice(1),m).filter(f=>!WEAK.includes(f.kind)&&f.kind!=='check'):[],answer=answers.find(f=>f.strong)||(!idea?answers[0]:null);
  const swung=best.kind==='cp'&&actual.kind==='cp'&&best.value>=200&&actual.value<100,X=bestMove.san;
  if(answer&&(side&&M!==side||!idea?.strong))return done('missed-chance',fit(`This lets ${V.obj(P)} play ${reply.san}, which ${answer.brief}.`),[reply.to,...answer.squares]);
  if(idea)return done('missed-chance',fit(swung&&`${S} ${V.were} well ahead, and ${X} kept it that way. It ${idea.brief}.`,`${X} was better: it ${idea.brief}.`),[bestMove.to,...idea.squares]);
  return done('missed-chance',fit(`${X} was better. The position is now ${standing(actual,V,M)}.`),[bestMove.to])}
 // A piece can still be thrown away when the game is already decided.
 else if(!book&&bestMove&&loss>=.02&&A&&B){const drop=lossLine(fen,entry,V,B);if(drop?.rank===2&&drop.piece)return done('lost-piece',drop.text,drop.squares)}
 // 5. what the move does
 const f=facts.find(x=>x.kind!=='offer'||entry)||facts[0];
 if(f.kind==='offer')return done('offer',fit(loss<.02&&actual?`${f.text.slice(0,-1)}, but the engine still likes the move.`:f.text,f.text),f.squares);
 if(f.kind==='capture'&&f.text.endsWith('can be taken there.')&&actual&&loss<.02)return done('capture',fit(f.text.replace('there.','there, but the engine still likes it.'),f.text),f.squares);
 if(entry?.label==='Great'&&Number(entry.alternativeGap)>=.1)return done(f.kind,fit(`${f.text} Every other move was clearly worse.`,f.text),f.squares);
 return done(f.kind,fit(f.text),f.squares)}
