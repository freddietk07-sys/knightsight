import {Chess} from './chess.js';
export const GRADES={
 Brilliant:{symbol:'!!',color:'#6bd8cf',desc:'Sound piece sacrifice'},
 Great:{symbol:'!',color:'#86adf5',desc:'Critical move'},
 Best:{symbol:'✓',color:'#c8ee88',desc:'Engine’s preferred move'},
 Excellent:{symbol:'+',color:'#abd37e',desc:'Almost no expected-score loss'},
 Good:{symbol:'·',color:'#a0bd95',desc:'Small expected-score loss'},
 Book:{symbol:'▤',color:'#d0b49a',desc:'Recognised opening line'},
 Tricky:{symbol:'◇',color:'#bf9de8',desc:'Practical tactical threat'},
 Inaccuracy:{symbol:'!?',color:'#e3cc77',desc:'Missed improvement'},
 Mistake:{symbol:'?',color:'#eeaa67',desc:'Significant expected-score loss'},
 Miss:{symbol:'↗',color:'#e795bf',desc:'Missed winning opportunity'},
 Blunder:{symbol:'??',color:'#f18b80',desc:'Major expected-score loss'}
};
const U=m=>m.from+m.to+(m.promotion||'');
const moveU=(c,u)=>c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
// Transparent local expected-score model. Lower-rated games have more uncertainty.
export function expected(e,rating=1200){
 if(!e)return .5;
 if(e.terminal==='mate')return 0;
 if(e.kind==='mate')return e.value>0?1:0;
 const r=Number(rating)||1200,scale=Math.max(225,Math.min(425,400-(r-500)*.075));
 return 1/(1+Math.exp(-(Number(e.value)||0)/scale));
}
export function baseGrade(best,actual,rating,played){
 const loss=Math.max(0,expected(best,rating)-expected(actual,rating));
 const label=best.best===played||loss<.002?'Best':loss<.02?'Excellent':loss<.05?'Good':loss<.10?'Inaccuracy':loss<.20?'Mistake':'Blunder';
 return {label,expectedLoss:loss};
}
const materialValue={p:1,n:3,b:3.2,r:5,q:9,k:0};
function material(c,color){return c.board().flat().reduce((n,p)=>n+(p?(p.color===color?1:-1)*materialValue[p.type]:0),0)}
export function sacrifice(fen,played,pv){
 if(!pv||pv[0]!==played||pv.length<2)return false;
 try{const c=new Chess(fen),mover=c.turn(),start=material(c,mover);const m=moveU(c,played),reply=moveU(c,pv[1]);if(reply.to!==m.to||!['n','b','r','q'].includes(reply.captured))return false;
 const after=material(c,mover);if(after>start-1.8)return false;
 // An ordinary exchange or immediate recapture is not a sacrifice.
 if(pv[2])moveU(c,pv[2]);return material(c,mover)<=start-1.5;
 }catch{return false}
}
function forkThreat(fen,u){try{const c=new Chess(fen),m=moveU(c,u);if(m.captured)return false;const targets=c.board().flat().filter(p=>p&&p.color!==m.color&&['k','q','r'].includes(p.type)&&c.attackers(p.square,m.color).includes(m.to));return targets.length>=2}catch{return false}}
export function gradeMove({fen,move,best,actual,alternative,rating=1200,previous,book=false}){
 const played=U(move),base=baseGrade(best,actual,rating,played),a=expected(actual,rating),b=expected(best,rating),alt=alternative?expected(alternative,rating):null,
 gap=alt==null?0:Math.max(0,b-alt),near=base.expectedLoss<=.02,lowerRating=(Number(rating)||1200)<1100;
 let label=base.label,reason='';
 if(book){label='Book';reason='Found in the built-in opening repertoire.'}
 else if(near&&alt!==null&&a>=.44&&alt<.88&&sacrifice(fen,played,actual.pv)){
  label='Brilliant';reason='The engine line gives up a piece without immediately recovering its full material value, yet preserves a competitive or better position.';
 }else if(near&&alt!==null&&a>=.43&&alt<.84&&gap>=(lowerRating?.095:.13)){
  label='Great';reason='The strongest alternative is substantially worse; you found a critical move.';
 }else if(base.expectedLoss>=.10&&b>=.72&&a<.62&&previous&&previous.expectedLoss>=.075){
  label='Miss';reason='The opponent gave you a winning opportunity, but your move failed to retain it.';
 }else if(['Good','Inaccuracy'].includes(base.label)&&a>=.34&&best.best!==played&&forkThreat(fen,played)&&!forkThreat(fen,best.best)){
  label='Tricky';reason='Your move creates a practical fork threat, even though the engine prefers another move.';
 }
 return {...base,label,reason,expectedBefore:b,expectedAfter:a,alternativeGap:gap};
}
export function accuracy(entries){const list=entries.filter(e=>e.label!=='Book'&&Number.isFinite(e.expectedLoss));if(!list.length)return null;return Math.round(1000*list.reduce((n,e)=>n+Math.exp(-3.5*e.expectedLoss),0)/list.length)/10;}
export function openingBook(lines){const book=new Map();for(const line of lines){let c=new Chess();for(const san of line){try{const fen=c.fen().split(' ').slice(0,4).join(' '),m=c.move(san),set=book.get(fen)||new Set();set.add(U(m));book.set(fen,set)}catch{break}}}return (fen,u)=>book.get(fen.split(' ').slice(0,4).join(' '))?.has(u)||false}

// The same transparent, opponent-adjusted heuristic used in individual reports.
// These are illustrative performance estimates, not calibrated Elo predictions.
export function performanceRating(acc,opponent){
 const rating=Number(opponent);
 if(!Number.isFinite(acc)||acc<0||acc>100||!Number.isFinite(rating)||rating<=0)return null;
 return Math.round(Math.max(100,Math.min(3000,rating+(acc-75)*12))/50)*50;
}
export function performanceSummary(timeline,format='all'){
 const games=timeline.filter(x=>format==='all'||(x.type||'unknown')===format);
 const estimates=games.filter(x=>Number.isFinite(x.performance));
 const actual=games.filter(x=>Number.isFinite(x.rating)).at(-1)||null;
 return {total:games.length,count:estimates.length,mean:estimates.length?estimates.reduce((sum,x)=>sum+x.performance,0)/estimates.length:null,actual,estimates};
}

export function rankedEstimates(points,sort='highest'){
 const list=[...points];
 if(sort==='recent')return list.reverse();
 return list.sort((a,b)=>(sort==='lowest'?a.performance-b.performance:b.performance-a.performance)||b.time-a.time);
}
export function nearestEstimate(points,px,py,x,y){
 let best=null,distance=Infinity;
 points.forEach((point,i)=>{const d=(x(i)-px)**2+(y(point.performance)-py)**2;if(d<distance){best=point;distance=d}});
 return best;
}
