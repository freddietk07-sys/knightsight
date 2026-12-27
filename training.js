import {Chess} from './chess.js';
import {fullyReviewed,gameTime,plyCount} from './autosync.js';
import {accuracy,performanceRating} from './grading.js';
const key=g=>g.url||g.id;
const U=m=>m.from+m.to+(m.promotion||'');
const piece={p:1,n:3,b:3,r:5,q:9,k:0};
const themes={fork:'Forks',pin:'Pins',hangingPiece:'Undefended pieces',mate:'Checkmates',backRankMate:'Back-rank mates',sacrifice:'Sacrifices',endgame:'Endgames',opening:'Opening tactics',skewer:'Skewers',discoveredAttack:'Discovered attacks',deflection:'Deflection',promotion:'Promotion',distraction:'Deflection',trappedPiece:'Trapped pieces',defensiveMove:'Defence'};
export const themeNames=themes;
export function featureForMove(fen,actual,best,moveIndex){
 try{const c=new Chess(fen),player=c.turn(),move=actual?.pv?.[0],reply=actual?.pv?.[1];if(actual?.kind==='mate'&&actual.value<0)return 'King safety';if(moveIndex<=12)return 'Opening development';if(move&&reply){const m=c.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]||'q'});const n=c.move({from:reply.slice(0,2),to:reply.slice(2,4),promotion:reply[4]||'q'});if(n.captured&&piece[n.captured]>=3)return 'Undefended pieces';if(n.san.includes('+'))return 'King safety';const victims=c.board().flat().filter(p=>p&&p.color===player&&['k','q','r'].includes(p.type)&&c.attackers(p.square,n.color).includes(n.to));if(victims.length>=2)return 'Fork awareness'}const count=c.board().flat().filter(Boolean).length;return count<=12?'Endgame technique':best?.pv?.length?'Tactical opportunities':'Position evaluation'}catch{return 'Tactical opportunities'}
}
const mistakeCache=new WeakMap();
export function gameStats(games,reviews,username,lessonNames=[]){
 const me=String(username||'').toLowerCase();let total=0,wins=0,losses=0,draws=0,reviewed=0,acc=[],bad=0,colors={White:{n:0,w:0},Black:{n:0,w:0}},openings={},weak={},timeline=[],mistakes=[];
 for(const g of games){let side=g.white?.toLowerCase()===me?'w':g.black?.toLowerCase()===me?'b':null;if(!side)continue;const score=String(g.result||'').replace(/[–—−]/g,'-');let result=score==='1-0'?(side==='w'?'W':'L'):score==='0-1'?(side==='b'?'W':'L'):['½-½','1/2-1/2'].includes(score)?'D':null;if(!result)continue;
 total++;if(result==='W')wins++;else if(result==='L')losses++;else draws++;const sideName=side==='w'?'White':'Black';colors[sideName].n++;if(result==='W')colors[sideName].w++;
 const rating=side==='w'?g.wr:g.br,opening=(g.eco||'').split('/').at(-1)?.replace(/-/g,' ')||'Unknown opening'; const o=openings[opening]||{n:0,w:0};o.n++;if(result==='W')o.w++;openings[opening]=o;
 const r=reviews[key(g)]||{},n=plyCount(g),startsBlack=/\[FEN "[^"]+ b [^"]+"\]/.test(g.pgn||''),parity=(side==='w'?1:0)^(startsBlack?1:0),entries=Object.entries(r).filter(([i,e])=>Number(i)>=1&&Number(i)<=n&&Number(i)%2===parity&&e&&Number.isFinite(e.expectedLoss));const complete=fullyReviewed(g,r);let a=complete?accuracy(entries.map(([,e])=>e)):null;
 if(complete){reviewed++;if(a!==null)acc.push(a);bad+=entries.filter(([,e])=>e.label==='Blunder').length;}
 timeline.push({gameKey:key(g),opponent:side==='w'?g.black:g.white,side:sideName,date:g.date,time:gameTime(g),type:g.type,rating:Number(rating)>0?Number(rating):null,accuracy:a,performance:complete?performanceRating(a,side==='w'?g.br:g.wr):null,result});
 if(complete&&entries.some(([,e])=>e.expectedLoss>=.1)){
 const count=entries.length,first=entries[0]?.[1],last=entries.at(-1)?.[1];let cached=mistakeCache.get(g);
 if(!cached||cached.r!==r||cached.count!==count||cached.first!==first||cached.last!==last||cached.side!==side){
  const local=[];try{const c=new Chess();c.loadPgn(g.pgn,{strict:false});const hist=c.history({verbose:true});for(const [i,e] of entries){if(e.expectedLoss<.1||!hist[+i-1]||!e.best?.best)continue;const m=hist[+i-1],theme=featureForMove(m.before,e.actual,e.best,+i);local.push({theme,puzzle:{id:'personal-'+key(g)+'-'+i,title:theme+' · '+Math.ceil(+i/2),fen:m.before,line:[e.best.best],rating:Math.max(650,Math.min(2000,Number(rating||900)+200)),themes:['personal'],hint:'Find a stronger move in your own game.',why:e.comment||'This was the strongest engine move.',source:'your game',severity:e.expectedLoss}})}}catch{}
  cached={r,count,first,last,side,local};mistakeCache.set(g,cached)
 }
 for(const {theme,puzzle} of cached.local){weak[theme]=(weak[theme]||0)+1;mistakes.push(puzzle)}
 }
 }
 return {total,wins,losses,draws,reviewed,avg:acc.length?acc.reduce((a,b)=>a+b,0)/acc.length:null,blunders:reviewed?bad/reviewed:null,colors,openings:Object.entries(openings).sort((a,b)=>b[1].n-a[1].n),weak:Object.entries(weak).sort((a,b)=>b[1]-a[1]),timeline:timeline.every(x=>x.time>0)?timeline.sort((a,b)=>a.time-b.time):timeline.reverse(),mistakes:mistakes.sort((a,b)=>b.severity-a.severity)};
}
export function puzzleTheme(p){return (p.themes||[]).map(x=>themes[x]).find(Boolean)||'Tactical awareness'}
// Ignore move counters: the same board, turn, castling and en-passant rights
// represent the same tactical position even when imported from another source.
export const puzzlePosition=p=>String(p.fen||'').trim().split(/\s+/).slice(0,4).join(' ');
export function nextPuzzleIndex(list,current,rating,progress,filter='all',now=Date.now(),history={}){
 let best=-1,cost=Infinity;
 const key=p=>p.id||p.fen,seen=history.seen||{},done=history.done||{};
 const playedPositions=new Set();
 for(const p of list){const id=key(p),pos=puzzlePosition(p);if(progress[id]||done[id]||seen[id]||seen[pos])playedPositions.add(pos)}
 if(current>=0&&list[current])playedPositions.add(puzzlePosition(list[current]));
 for(let i=0;i<list.length;i++){
  if(i===current)continue;
  const p=list[i],id=key(p),state=progress[id],due=state&&state.due<=now;
  const ok=filter==='all'||filter==='personal'&&(p.source==='your game'||p.title.startsWith('Your game'))||filter==='due'&&due||p.themes?.includes(filter);
  if(!ok)continue;
  // Repetition is explicit and opt-in. Adaptive, timed and theme sessions
  // never recycle a previously presented/attempted position.
  if(filter==='due'){if(!due)continue}
  else if(playedPositions.has(puzzlePosition(p)))continue;
  const delta=Math.abs((p.rating||800)-rating),score=delta+((i*7919+Math.floor(now/1000))%151);
  if(score<cost){cost=score;best=i}
 }
 return best
}
export function puzzleRatingAfter(rating, difficulty, success, hints=0) {
 const expected=1/(1+Math.pow(10,(difficulty-rating)/400));
 const weight=success?(3-hints)/3:1;
 const change=24*((success?1:0)-expected)*weight;
 return Math.round(Math.max(200,Math.min(3000,rating+change)));
}

export function recordPuzzle(progress,p,rating,success,now=Date.now(),hints=0){
 const id=p.id||p.fen,old=progress[id]||{attempts:0,correct:0,streak:0};
 const newRating=puzzleRatingAfter(rating,p.rating||800,success,hints);
 const streak=success&&!hints?old.streak+1:0;
 const days=[1,3,7,14,30][Math.max(0,Math.min(streak-1,4))];
 return {rating:newRating,entry:{attempts:old.attempts+1,correct:old.correct+(success?1:0),streak,due:now+(success?days*86400000:15*60000)}}
}
