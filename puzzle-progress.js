// Append-only puzzle activity: merge independent devices without overwriting
// a rating with an empty device's initial 800 or double-counting retries.
import {recordPuzzle,puzzlePosition} from './training.js';
export const emptyStats=()=>({attempts:0,solved:0,streak:0,done:{},seen:{}});
const number=n=>Number.isFinite(n)?n:0;
export function legacyRecord(stats,rating,progress){
 const base={stats:{...emptyStats(),...stats,done:{...stats?.done},seen:{...stats?.seen}},rating:Number.isFinite(rating)?rating:800,progress:{...progress}};
 return base.stats.attempts||base.stats.solved||Object.keys(base.progress).length||Object.keys(base.stats.seen).length||base.rating!==800?{base}:null;
}
const baseRank=b=>[number(b?.stats?.attempts),number(b?.stats?.solved),Object.keys(b?.progress||{}).length,number(b?.rating)];
function preferBase(a,b){if(!a)return b;if(!b)return a;const x=baseRank(a),y=baseRank(b);for(let i=0;i<x.length;i++){if(x[i]!==y[i])return x[i]>y[i]?a:b}return a}
export function mergeTrainingRecord(a={},b={}){
 if(a.base||b.base)return {base:preferBase(a.base,b.base)};
 return {events:{...a.events,...b.events}};
}
export function mergeTraining(a={},b={}){const out={...a};for(const [key,data] of Object.entries(b))out[key]=mergeTrainingRecord(out[key],data);return out}
export function applyTrainingEvent(state,e){
 const {stats,progress}=state;
 if(e.shown){stats.seen??={};stats.seen[e.puzzle]=true;if(e.position)stats.seen[e.position]=true}
 if(e.attempt)stats.attempts++;
 if(e.solved){stats.solved++;stats.done[e.puzzle]=true}
 if(e.reset)stats.streak=0;
 if(e.grade===true||e.grade===false){
  if(e.grade)stats.streak=e.hints?0:stats.streak+1;
  const result=recordPuzzle(progress,{id:e.puzzle,rating:e.difficulty},state.rating,e.grade,e.time,e.hints);
  state.rating=result.rating;progress[e.puzzle]=result.entry;
 }
 return state;
}
export function trainingState(records){
 const base=records.legacy?.base;
 const state={rating:base?.rating??800,stats:{...emptyStats(),...base?.stats,done:{...base?.stats?.done},seen:{...base?.stats?.seen}},progress:{...base?.progress}};
 const events=Object.values(records).flatMap(x=>Object.entries(x.events||{})).sort(([a,x],[b,y])=>x.time-y.time||a.localeCompare(b));
 for(const [,e] of events)applyTrainingEvent(state,e);
 return state;
}
export function createTrainingEvent(puzzle,{attempt=false,solved=false,reset=false,grade=null,shown=false,hints=0}={},time=Date.now()){
 return {time,puzzle:puzzle.id||puzzle.fen,difficulty:puzzle.rating||800,attempt,solved,reset,grade,...(hints?{hints}:{}),...(shown?{shown:true,position:puzzlePosition(puzzle)}:{})};
}
export function trainingBucket(time){return 'day:'+new Date(time).toISOString().slice(0,10)}
