// Shared helpers for chronological archive matching and complete review coverage.
import {Chess} from './chess.js';
export const gameId=g=>g.url||g.id;
export function belongsTo(g,name){const me=String(name||'').trim().toLowerCase();return !!me&&[g.white,g.black].some(x=>String(x||'').toLowerCase()===me)}
const times=new WeakMap();
export function gameTime(g){if(times.has(g))return times.get(g);const value=computeTime(g);times.set(g,value);return value}
function computeTime(g){if(Number(g.endTime)>0)return Number(g.endTime)*1000;const day=g.pgn?.match(/\[(?:UTCDate|Date) "(\d{4})\.(\d{2})\.(\d{2})"\]/),time=g.pgn?.match(/\[UTCTime "(\d{2}):(\d{2}):(\d{2})"\]/);if(day){const ts=Date.UTC(+day[1],+day[2]-1,+day[3],+(time?.[1]||0),+(time?.[2]||0),+(time?.[3]||0));if(Number.isFinite(ts))return ts}return 0}
export function newestFirst(list){return [...list].sort((a,b)=>gameTime(b)-gameTime(a)||(a._order??0)-(b._order??0))}
const monthIndex=t=>{const d=new Date(t);return d.getUTCFullYear()*12+d.getUTCMonth()};
export function recentArchives(archives,existing,checkpoint=0){const latest=Math.max(0,...existing.map(gameTime));const anchor=checkpoint>0?checkpoint:latest;const sorted=[...archives].sort();if(!anchor)return sorted.reverse();const lower=monthIndex(anchor)-1;return sorted.filter(url=>{const m=String(url).match(/\/(\d{4})\/(\d{2})\/?$/);return !m||(+m[1]*12+(+m[2]-1))>=lower}).reverse()}
const counts=new WeakMap();
export function plyCount(g){if(Number.isInteger(g.plyCount)&&g.plyCount>=0)return g.plyCount;if(counts.has(g))return counts.get(g);let count=-1;try{const c=new Chess();c.loadPgn(g.pgn,{strict:false});count=c.history().length}catch{}counts.set(g,count);return count}
export function fullyReviewed(g,review){if(!review||!Object.keys(review).length)return false;const n=plyCount(g);if(n<=0)return false;for(let i=1;i<=n;i++){const e=review[i];if(!e?.best||!e?.actual||!Number.isFinite(e.expectedLoss))return false}return true}
export function pendingReviews(games,reviews,username){return newestFirst(games.filter(g=>belongsTo(g,username)&&g.pgn&&!fullyReviewed(g,reviews[gameId(g)])))}

// Recent games can appear before the archive index refreshes. Always check the
// current UTC month directly; consult the full index for initial/catch-up syncs.
export function archiveMonth(username,at=Date.now(),offset=0){const d=new Date(at),m=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+offset,1));return 'https://api.chess.com/pub/player/'+encodeURIComponent(username.toLowerCase())+'/games/'+m.getUTCFullYear()+'/'+String(m.getUTCMonth()+1).padStart(2,'0')}
export function refreshArchives(username,archives,existing,checkpoint=0,at=Date.now()){
 const current=archiveMonth(username,at),previous=archiveMonth(username,at,-1),hasCheckpoint=checkpoint>0&&existing.length>0;
 const list=hasCheckpoint?recentArchives(archives,existing,Math.min(checkpoint,at)):([...archives].sort().reverse());
 return [...new Set([current,...list,...(new Date(at).getUTCDate()<=2?[previous]:[])])];
}
export function needsArchiveIndex(checkpoint,existing,at=Date.now()){return !checkpoint||!existing.length||at-checkpoint>=24*60*60*1000}
