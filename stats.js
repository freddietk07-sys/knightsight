// Numbers for the Stats page, the Games list and the Home suggestion.
// Pure calculation: no page, no storage. Results, accuracy and predicted Elo all
// come from the app's own functions, so this page can't disagree with the others.
import {Chess} from './chess.js';
import {gameId,belongsTo,gameTime,plyCount,fullyReviewed} from './autosync.js';
import {gameDay,dateBounds,rangeLabel} from './date-range.js';
import {accuracy,performanceSummary,GRADES} from './grading.js';
import {gameStats} from './training.js';

export const BANDS=[[1,8],[9,16],[17,24],[25,32],[33,Infinity]];
export const BIG_MISTAKE=.1; // the same expected-score loss that makes a personal puzzle
const HOUR=36e5,DAY=864e5,WORD={W:'Won',L:'Lost',D:'Drew'};
const mean=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:null;
const typeOf=x=>x.type||'unknown';

/* ---------- one row per game, worked out once ---------- */
const HEADERS=/^(?:\s*\[[^\n]*\]\s*(?:\n|$))*/;
const TOKEN=/(?:^|[\s.])(?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=?[QRBN])?)[+#]?(?=[\s!?$]|$)/g;
/** Moves in a PGN without replaying it. Anything unusual (variations, odd notation)
 *  goes to the app's own plyCount(), which replays the game. */
export function fastPlies(g){
 if(Number.isInteger(g.plyCount)&&g.plyCount>=0)return g.plyCount;
 const text=(g.pgn||'').replace(HEADERS,'').replace(/\{[^}]*\}/g,' ');
 if(!text.trim()||/[(){};%]|0-0/.test(text))return plyCount(g);
 const n=text.match(TOKEN)?.length||0,words=text.split(/\s+/).filter(w=>w&&!/^(?:\d+\.+|\d*\.*$|\$\d+|[!?]+|1-0|0-1|1\/2-1\/2|\*)$/.test(w)).length;
 return n&&n===words?n:plyCount(g)}
/** "Sicilian-Defense-Open-2...d6" becomes "Sicilian Defence". */
export function openingName(g){
 const slug=(g.eco||g.pgn?.match(/\[ECOUrl "([^"]+)"\]/)?.[1]||'').split('/').at(-1).replace(/-?\d+\..*$/,'').replace(/-/g,' ').trim();
 if(!slug||/^[A-E]\d\d$/.test(slug)||/^Undefined$/i.test(slug))return 'Unknown opening';
 const m=slug.match(/^.*?\b(?:Defense|Defence|Game|Opening|Gambit|System|Attack|Counterattack|Countergambit)\b/);
 return (m?m[0]:slug.split(' ').slice(0,3).join(' ')).replace(/Defense/g,'Defence').replace(/\b(Queen|King|Bishop)s\b/g,'$1’s').replace('Caro Kann','Caro-Kann').replace('Nimzo Indian','Nimzo-Indian').replace('Van t Kruijs','Van ’t Kruijs')}
function clocks(g){return [...(g.pgn||'').matchAll(/\[%clk (\d+):(\d+):([\d.]+)\]/g)].map(m=>+m[1]*3600+ +m[2]*60+ +m[3])}

const memo=new WeakMap();
// A review is filled in place while the engine works, so its identity is not enough.
function stamp(r){let n=0,s=0;if(r)for(const k in r){const e=r[k];n++;if(e)s+=(e.expectedLoss||0)+(e.depth||0)*7+(e.gradeVersion||0)*1009+(e.label?e.label.charCodeAt(0)*3+e.label.length:0)}return n*1e6+s}
function makeRow(g,r,me){
 const key=gameId(g),hasReview=!!r&&Object.keys(r).length>0,n=hasReview?fastPlies(g):0;
 // Same functions as the rest of the app, given the headers and the move count
 // instead of the full PGN, so nothing here replays a game.
 const slim={...g,plyCount:n,pgn:(g.pgn||'').match(HEADERS)?.[0]||''};
 const s=gameStats([slim],{[key]:hasReview?r:{}},me),line=s.timeline[0],white=String(g.white||'').toLowerCase()===me;
 const row={key,gameKey:key,white:g.white,black:g.black,mine:belongsTo(g,me),counted:!!line,time:gameTime(g),day:gameDay(g),type:g.type,url:g.url||null,
  opponent:white?g.black:g.white,opponentRating:Number(white?g.br:g.wr)>0?Number(white?g.br:g.wr):null,side:white?'White':'Black',result:null,rating:Number(white?g.wr:g.br)>0?Number(white?g.wr:g.br):null,
  accuracy:null,performance:null,date:g.date,...line,opening:openingName(g),openingFull:s.openings[0]?.[0]||null,reviewed:hasReview&&fullyReviewed(slim,r),moves:n||null,blunders:s.blunders||0,band:null,labels:null,errors:[],clock:null};
 row.resultWord=WORD[row.result]||'Unfinished';
 if(!row.mine){row.side=null;row.opponent=null}
 if(!row.reviewed||!row.counted)return row;
 const startsBlack=/\[FEN "[^"]+ b [^"]+"\]/.test(slim.pgn),parity=(white?1:0)^(startsBlack?1:0),ck=clocks(g),timed=ck.length===n;
 row.band=BANDS.map(()=>[0,0]);row.labels={};if(timed)row.clock={low:[0,0],rest:[0,0]};
 for(let i=parity?1:2;i<=n;i+=2){const e=r[i],bad=e.expectedLoss>=BIG_MISTAKE?1:0,b=row.band[BANDS.findIndex(([,to])=>Math.ceil(i/2)<=to)];
  b[0]++;b[1]+=bad;row.labels[e.label]=(row.labels[e.label]||0)+1;if(bad)row.errors.push({ply:i,loss:e.expectedLoss,label:e.label});
  if(timed){const c=ck[i-1]<60?row.clock.low:row.clock.rest;c[0]++;c[1]+=bad}}
 return row}
function rowFor(g,r,me){const hit=memo.get(g),mark=stamp(r);if(hit&&hit.r===r&&hit.mark===mark&&hit.me===me)return hit.row;const row=makeRow(g,r,me);memo.set(g,{r,mark,me,row});return row}
/** One game for a list: result, side, opponent, ratings, opening, accuracy, date.
 *  For somebody else's game, side and opponent are null and white/black are set. */
export const gameSummary=(g,review,username)=>rowFor(g,review,String(username||'').trim().toLowerCase());

/* ---------- the library ---------- */
let last=null;
/** Every game of this player as rows. Cheap to call again: unchanged games are
 *  remembered. Pass a `revision` that changes whenever games or reviews change to
 *  skip even the check for changes. */
export function library({games,reviews,username,revision=null}){
 const me=String(username||'').trim().toLowerCase();
 if(last&&revision!==null&&last.revision===revision&&last.games===games&&last.reviews===reviews&&last.me===me)return last;
 const rows=[],byKey=new Map();for(const g of games){if(!belongsTo(g,me))continue;const row=rowFor(g,reviews[gameId(g)],me);rows.push(row);byKey.set(row.key,g)}
 if(last&&last.me===me&&last.rows.length===rows.length&&rows.every((r,i)=>r===last.rows[i])){Object.assign(last,{games,reviews,revision,byKey});return last}
 const before=new Map();let p=null;for(const r of rows.filter(r=>r.counted&&r.time>0&&r.type!=='daily').sort((a,b)=>a.time-b.time)){if(p)before.set(r.key,{result:p.result,gap:r.time-p.time});p=r}
 return last={games,reviews,username,me,revision,rows,byKey,before,cache:new Map()}}

/** Work out rows a little at a time, so a first visit with thousands of reviewed
 *  games doesn't freeze the screen. Resolves false if `cancelled()` says to stop. */
export async function warm({games,reviews,username},{slice=10,cancelled=()=>false}={}){
 const me=String(username||'').trim().toLowerCase();let t=performance.now();
 for(const g of [...games]){if(belongsTo(g,me))rowFor(g,reviews[gameId(g)],me);if(performance.now()-t>slice){await new Promise(ok=>setTimeout(ok));if(cancelled())return false;t=performance.now()}}
 return true}

const tally=l=>{const w=l.filter(r=>r.result==='W').length,d=l.filter(r=>r.result==='D').length,n=l.length;return {n,w,d,l:n-w-d,score:n?(w+d/2)/n*100:null}};
const roll=(l,k,w)=>l.map((r,i)=>({t:r.time,v:mean(l.slice(Math.max(0,i-w+1),i+1).map(x=>x[k])),key:r.key}));
const pointsOf=(l,k)=>l.map(r=>({t:r.time,v:r[k],key:r.key}));

/** Everything on the Stats page for one time control and period.
 *  type: 'all' or a time control. range: as in date-range.js, {kind:'all'|'7'|'30'|'90'|'365'|'custom',from,to}. */
export function statsFor(lib,{type='all',range={kind:'all'},now=new Date()}={}){
 const {from,to}=dateBounds(range,now),id=[type,from,to].join('|'),hit=lib.cache.get(id);if(hit)return hit;
 // The period first and the time control second, in the order gameStats() puts games.
 let rows=lib.rows.filter(r=>r.counted&&(!from&&!to||!!r.day&&(!from||r.day>=from)&&(!to||r.day<=to)));
 rows=rows.every(r=>r.time>0)?rows.sort((a,b)=>a.time-b.time):rows.reverse();
 const types=Object.entries(rows.reduce((m,r)=>(m[typeOf(r)]=(m[typeOf(r)]||0)+1,m),{})).sort((a,b)=>b[1]-a[1]).map(([name,n])=>({type:name,n}));
 const perf=performanceSummary(rows,type);if(type!=='all')rows=rows.filter(r=>typeOf(r)===type);
 const rated=rows.filter(r=>r.rating),full=rows.filter(r=>r.reviewed),acc=full.filter(r=>r.accuracy!==null),est=perf.estimates,recent=est.slice(-20);
 const peak=rated.reduce((a,r)=>!a||r.rating>a.rating?r:a,null),both=rows.filter(r=>r.rating&&r.opponentRating),gap=r=>r.opponentRating-r.rating;
 const groups=new Map();for(const r of rows){const k=r.side+'|'+r.opening;groups.has(k)?groups.get(k).push(r):groups.set(k,[r])}
 const out={
  filter:{type,range,from,to,label:rangeLabel(range,now)},types,rows,
  totals:{...tally(rows),reviewed:full.length,accuracy:mean(acc.map(r=>r.accuracy)),blundersPerGame:full.length?full.reduce((n,r)=>n+r.blunders,0)/full.length:null},
  rating:{now:perf.actual?.rating??null,peak:peak?{rating:peak.rating,t:peak.time,key:peak.key}:null,change:rated.length?rated.at(-1).rating-rated[0].rating:null,series:pointsOf(rated,'rating')},
  predicted:{recent:recent.length?Math.round(mean(recent.map(r=>r.performance))):null,recentGames:recent.length,mean:perf.mean,games:perf.count,series:pointsOf(est,'performance'),rolling:roll(est,'performance',20)},
  results:{overall:tally(rows),white:tally(rows.filter(r=>r.side==='White')),black:tally(rows.filter(r=>r.side==='Black')),lower:tally(both.filter(r=>gap(r)<-40)),equal:tally(both.filter(r=>Math.abs(gap(r))<=40)),higher:tally(both.filter(r=>gap(r)>40))},
  accuracy:{mean:mean(acc.map(r=>r.accuracy)),games:acc.length,series:pointsOf(acc,'accuracy'),rolling:roll(acc,'accuracy',10)},
  openings:[...groups].map(([k,l])=>{const a=l.filter(r=>r.accuracy!==null);return {id:k,opening:l[0].opening,side:l[0].side,...tally(l),accuracy:mean(a.map(r=>r.accuracy)),accuracyGames:a.length}}).sort((a,b)=>b.n-a.n||a.opening.localeCompare(b.opening)),
  bands:BANDS.map(([a,b],i)=>{const moves=full.reduce((n,r)=>n+r.band[i][0],0),errors=full.reduce((n,r)=>n+r.band[i][1],0);return {label:b===Infinity?a+'+':a+'–'+b,from:a,to:b,moves,errors,per100:moves?errors/moves*100:null}}),
  quality:Object.keys(GRADES).map(label=>({label,count:full.reduce((n,r)=>n+(r.labels[label]||0),0)})).filter(x=>x.count),
  ...findings(rows,lib.before)};
 if(lib.cache.size>30)lib.cache.clear();lib.cache.set(id,out);return out}
/** Shortcut when nothing needs to be kept between calls. */
export const stats=({games,reviews,username,revision,...filter})=>statsFor(library({games,reviews,username,revision}),filter);
/** The time control with most rated games, to open the page on. */
export function mainType(lib){const c={};for(const r of lib.rows)if(r.counted&&r.rating)c[typeOf(r)]=(c[typeOf(r)]||0)+1;return Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]||'all'}
/** Games list, newest first. */
export function gameList(lib,{query='',result='',type=''}={}){const q=query.trim().toLowerCase();
 return lib.rows.map((r,i)=>[r,i]).filter(([r])=>(!result||r.result===result)&&(!type||typeOf(r)===type)&&(!q||(r.opponent+' '+r.opening).toLowerCase().includes(q))).sort(([a,i],[b,j])=>b.time-a.time||(lib.byKey.get(a.key)?._order??0)-(lib.byKey.get(b.key)?._order??0)||i-j).map(([r])=>r)}

/* ---------- what stands out ---------- */
export const METHOD='Each pattern compares one group of games with the rest. It is shown only if the group is big enough (15 games or more), the gap is at least 8 points of score, 3 of accuracy or 1.4 times the mistakes, and the gap is unlikely to be luck (two-sided test, with a 10% false discovery limit across every pattern checked).';
const LIMIT=.1,SCORE={W:1,D:.5,L:0};
// Normal tail, Abramowitz and Stegun 7.1.26.
function twoSided(z){const x=Math.abs(z)/Math.SQRT2,t=1/(1+.3275911*x);return ((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x)}
/** Difference in means, with the spread taken from both groups together. */
function compare(A,B){const all=A.concat(B),m=mean(all),v=all.reduce((n,x)=>n+(x-m)**2,0)/Math.max(1,all.length-1);if(!v)return null;const d=mean(A)-mean(B);return {a:mean(A),b:mean(B),d,p:twoSided(d/Math.sqrt(v*(1/A.length+1/B.length)))}}
/** Difference in mistakes per move. Moves in one game aren't independent, so the
 *  spread is measured between games. pick gives [[moves,mistakes],[moves,mistakes]]. */
function compareRates(rows,pick){const x=rows.map(pick),sum=(i,j)=>x.reduce((n,r)=>n+r[i][j],0),nA=sum(0,0),nB=sum(1,0),eA=sum(0,1),eB=sum(1,1);if(!nA||!nB||!eB)return null;const a=eA/nA,b=eB/nB,v=x.reduce((n,[p,q])=>n+((p[1]-a*p[0])/nA-(q[1]-b*q[0])/nB)**2,0);return v?{a,b,ratio:a/b,errors:eA,moves:nA,p:twoSided((a-b)/Math.sqrt(v))}:null}
function findings(rows,before){
 const tests=[],s=l=>l.map(r=>SCORE[r.result]),pc=x=>Math.round(x*100)+'%',add=(t,o)=>{if(t)tests.push({...o,p:t.p})};
 const W=rows.filter(r=>r.side==='White'),B=rows.filter(r=>r.side==='Black');
 const soon=x=>rows.filter(r=>{const p=before.get(r.key);return p&&p.gap<HOUR&&p.result===x}),L1=soon('L'),W1=soon('W');
 if(L1.length>=15&&W1.length>=15){const t=compare(s(L1),s(W1));add(t,{id:'after-loss',size:-t?.d*100,min:8,n:L1.length,title:'Stop after a loss',text:t&&`When you play again within an hour of losing, you score ${pc(t.a)}. After a win it’s ${pc(t.b)}.`})}
 if(W.length>=20&&B.length>=20){const t=compare(s(W),s(B));if(t){const up=t.d>0;add(t,{id:'colour',size:Math.abs(t.d)*100,min:8,n:rows.length,title:`Stronger with ${up?'White':'Black'}`,text:`You score ${pc(t.a)} as White and ${pc(t.b)} as Black.`})}}
 for(const [side,l] of [['White',W],['Black',B]]){const by={};l.forEach(r=>(by[r.opening]??=[]).push(r));
  for(const [name,mine] of Object.entries(by)){const rest=l.filter(r=>r.opening!==name);if(name==='Unknown opening'||mine.length<15||rest.length<15)continue;const t=compare(s(mine),s(rest));if(!t)continue;const good=t.d>0;
   add(t,{id:'opening',side,opening:name,good,size:Math.abs(t.d)*100*(good?.8:1),min:good?6.4:8,n:mine.length,title:good?`${name} suits you`:`${name} is costing you`,text:`You score ${pc(t.a)} in it as ${side}, against ${pc(t.b)} in your other games as ${side}.`})}}
 const full=rows.filter(r=>r.reviewed);
 if(full.length>=15){
  const timed=full.filter(r=>r.clock),t=timed.filter(r=>r.clock.low[0]).length>=15?compareRates(timed,r=>[r.clock.low,r.clock.rest]):null;
  if(t&&t.errors>=15)add(t,{id:'clock',size:30*(t.ratio-1),min:12,n:timed.length,title:'The clock is hurting you',text:`With under a minute left you make ${t.ratio.toFixed(1)} times as many big mistakes per move.`});
  BANDS.forEach(([a,b],i)=>{if(full.filter(r=>r.band[i][0]).length<15)return;const t=compareRates(full,r=>[r.band[i],r.band.reduce((n,x,j)=>j===i?n:[n[0]+x[0],n[1]+x[1]],[0,0])]);if(!t||t.errors<15)return;const when=b===Infinity?`after move ${a-1}`:a===1?`in the first ${b} moves`:`on moves ${a} to ${b}`;
   add(t,{id:'phase',size:30*(t.ratio-1),min:12,n:full.length,title:`Watch out ${when}`,text:`You make ${(t.a*100).toFixed(1)} big mistakes per 100 moves there, against ${(t.b*100).toFixed(1)} in the rest of the game.`})})}
 const acc=full.filter(r=>r.accuracy!==null),now=acc.slice(-25),then=acc.slice(-50,-25);
 if(then.length>=15){const t=compare(now.map(r=>r.accuracy),then.map(r=>r.accuracy));if(t){const up=t.d>0;add(t,{id:'trend',size:Math.abs(t.d)*2,min:6,n:now.length+then.length,title:up?'Your accuracy is rising':'Your accuracy has dipped',text:`Your last ${now.length} reviewed games average ${t.a.toFixed(0)}%, against ${t.b.toFixed(0)}% in the ${then.length} before.`})}}
 // Benjamini-Hochberg over everything tested, including what is too small to show.
 const order=[...tests].sort((a,b)=>a.p-b.p);let k=-1;order.forEach((x,i)=>{if(x.p<=LIMIT*(i+1)/order.length)k=i});const real=new Set(order.slice(0,k+1)),seen=new Set();
 const shown=tests.filter(x=>real.has(x)&&x.size>=x.min).sort((a,b)=>b.size-a.size).filter(x=>{const g=x.id==='opening'?x.id+x.good:x.id;return !seen.has(g)&&seen.add(g)}).slice(0,3).map(({min,...x})=>x);
 return {findings:shown,findingsInfo:{tested:tests.length,method:METHOD}}}

/* ---------- Home ---------- */
/** The same id gameStats() gives a personal puzzle, so attempts can be matched. */
export const mistakeId=(key,ply)=>'personal-'+key+'-'+ply;
const has=(set,id)=>set instanceof Set?set.has(id):typeof set==='function'?!!set(id):!!set?.[id];
/** The position before one move, by replaying that single game. */
export function momentOf(g,ply){try{const c=new Chess();c.loadPgn(g.pgn,{strict:false});const m=c.history({verbose:true})[ply-1];return m?{san:m.san,from:m.from,to:m.to,fen:m.before,move:Math.ceil(ply/2)}:null}catch{return null}}
/** What to do next, best first.
 *  attempted: ids of personal puzzles already tried (Set, object or function).
 *  duePuzzles: how many are due. lesson: {name,step,total} if one is unfinished.
 *  bookmarks: the app's reviewBookmarks. */
export function nextActions(lib,{attempted={},duePuzzles=0,lesson=null,bookmarks={},now=Date.now()}={}){
 const out=[],mine=gameList(lib).filter(r=>r.counted||r.moves),newest=mine[0],recent=mine.slice(0,12);
 const add=(kind,rank,title,text,label,more={})=>out.push({kind,rank,title,text,label,...more});
 const open=mine.slice(0,30).find(r=>{const b=bookmarks[r.key];return b&&b.ply>0&&!b.finished&&now-(b.updated||0)<3*DAY});
 if(open)add('resume',10,`Carry on against ${open.opponent}`,`You stopped at move ${Math.ceil(bookmarks[open.key].ply/2)}.`,'Continue review',{key:open.key,ply:bookmarks[open.key].ply});
 const slip=r=>{const e=r.errors.filter(e=>!has(attempted,mistakeId(r.key,e.ply))&&lib.reviews[r.key]?.[e.ply]?.best?.best).sort((a,b)=>b.loss-a.loss)[0];return e&&{r,e}};
 let found=null;for(const r of recent)if(found=slip(r))break;if(!found)for(const r of mine.slice(12,60))if(found=slip(r))break;
 if(found){const {r,e}=found,g=lib.byKey.get(r.key),m=momentOf(g,e.ply),fresh=recent.includes(r)&&now-r.time<7*DAY;
  if(m)add('mistake',fresh?20:50,`Fix one move from your game against ${r.opponent}`,`${m.san} on move ${m.move} ${r.errors.some(x=>x.loss>e.loss)?'was a costly one':'cost you the most'}. Can you find something better?`,'Find a better move',{key:r.key,ply:e.ply,puzzleId:mistakeId(r.key,e.ply),best:lib.reviews[r.key][e.ply].best.best,loss:e.loss,...m,side:r.side})}
 if(lesson)add('lesson',30,`Finish ${lesson.name}`,lesson.total?`You’re on step ${lesson.step} of ${lesson.total}.`:'You’ve started this lesson.','Continue lesson',{lesson});
 if(duePuzzles>0)add('puzzles',40,duePuzzles===1?'One puzzle is due':`${duePuzzles} puzzles are due`,'You’ve seen these before. Check that they stuck.','Practise',{count:duePuzzles});
 if(newest&&!newest.reviewed)add('review',now-newest.time<2*DAY?25:60,`Review your ${{W:'win',L:'loss',D:'draw'}[newest.result]||'game'} against ${newest.opponent}`,newest.opening==='Unknown opening'?'It hasn’t been fully analysed yet.':`${newest.opening}, as ${newest.side}. It hasn’t been fully analysed yet.`,'Review this game',{key:newest.key,ply:0});
 if(!out.length)add('new-puzzles',90,'Try some puzzles','Nothing is waiting for you, so pick up something new.','Start puzzles');
 return out.sort((a,b)=>a.rank-b.rank)}
export const nextAction=(lib,inputs)=>nextActions(lib,inputs)[0];
