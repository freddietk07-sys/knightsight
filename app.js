import {account,normalized,validName} from './accounts.js';
import {mountCoach} from './pawn-coach.js';
import {describeMove,explainMove,explainPosition,compareVariation,whiteScore} from './coach.js';
import {legacyRecord,mergeTrainingRecord,mergeTraining,trainingState,applyTrainingEvent,createTrainingEvent,trainingBucket} from './puzzle-progress.js';
import {Chess} from './chess.js';
import {createCloudSync,mergedReview,fingerprint} from './cloud-sync.js';
import {rangeOptions,localDay,validDay,dateBounds,gamesForRange,rangeLabel} from './date-range.js';
import {belongsTo,gameTime,newestFirst,recentArchives,archiveMonth,refreshArchives,needsArchiveIndex,plyCount,fullyReviewed,pendingReviews} from './autosync.js';
import extraPuzzles from './extra-puzzles.js';
import bank from './puzzle-bank.js';
import {priorPlayerRecords,initializeStorage,writeGames,writeReview,restoreDatabase,clearDatabase,readTrainingRecords,writeTrainingRecord} from './storage.js';
import {puzzleRatingAfter,gameStats,featureForMove,puzzleTheme,themeNames,nextPuzzleIndex,puzzlePosition} from './training.js';
import {motionSnapshot,applyMotion,rejectedMotion} from './motion.js';
import {retainBoard,updateBoard} from './board.js';
import {LESSONS} from './lessons.js';
import {mountLesson} from './lesson-player.js';
import {library,warm,statsFor,mainType,gameList,gameSummary,nextAction,momentOf,fastPlies} from './stats.js';
import {ask as askPosition,oneLine} from './position-facts.js';
import {lookPicker,lookNote,appearancePicker} from './looks.js';
import {esc,ic,MARK,PAWN,gradeIcon,strip,rich,btn,top,coach,finish,task,row,toggle,fold,wdl,picture,when,spark,chart} from './ui.js';
import {GRADES,expected,baseGrade,gradeMove,accuracy,openingBook,performanceRating,performanceSummary,rankedEstimates,nearestEstimate} from './grading.js';
const $=s=>document.querySelector(s);
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(account.localKey(k)))??d}catch{return d}}, save=(k,v)=>{try{localStorage.setItem(account.localKey(k),JSON.stringify(v))}catch(e){console.warn('Storage full',e)}};
const sample=`[Event "Training game"]\n[White "White"]\n[Black "Black"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1`;
const labels={dashboard:'Home',games:'Games',puzzles:'Puzzles',lessons:'Learn',stats:'Stats',settings:'Settings'};
// Replies to particular wrong moves in the guided line, by lesson and move number.
const guidedReplies=[{"3":{"d6":"A pawn on d6 would defend e5. Black can also defend that pawn by bringing a knight into play. Try moving the knight from b8 to c6."}},{},{},{},{},{}];
const lessons=LESSONS.map((l,i)=>({...l,steps:l.steps.map((s,n)=>[s[0],s[1],guidedReplies[i]?.[n]])}));



let games=read('games',[]), username=read('username',account.scope), reviews=read('reviews',{}), stats=read('stats',{solved:0,attempts:0,streak:0,done:{}}), depth=read('depth',11), page='games', current=null, positions=[], moves=[], ply=0, flip=false, tab='user', importStatus='', loading=false, batch=false, stop=false, selected=null, puzzleIdx=0,puzzleStep=0,puzzleFeedback='',puzzleBad=false,puzzleDone=false,puzzleRevealed=false,puzzleGame=null,lessonIdx=-1,lessonStep=0,lessonGame=null,lessonFeedback='',reviewStatus='',busy=false,live=null, searchTerm='', mode='all',motionEnabled=read('motionEnabled',true),lastRenderedPage=null,autoReviewEnabled=read('autoReviewEnabled',true),queuedAutoGame=null,storageReady=false,storageNotice='',puzzleRating=read('puzzleRating',800),puzzleProgress=read('puzzleProgress',{}),puzzleFilter='all',puzzleFailed=false,puzzleMode='adaptive',puzzleTimer=null,challengeEnd=0,challengeSolved=0,challengeActive=false,lessonMode='guided',openingThinking=false,openingFeedback='',practiceGame=null,practiceReply='',practiceStartPly=0,soundEnabled=read('soundEnabled',false),hapticEnabled=read('hapticEnabled',false),batchResume=read('batchResume',false),lastReviewPaint=0,profileCache=null,gameLimit=60,resultFilter='all',renderedKey=null;
let autoSyncEnabled=read('autoSyncEnabled',true),autoStatsEnabled=read('autoStatsEnabled',true),syncHistory=read('syncHistory',{}),autoSyncing=false,autoRunning=false,autoPaused=false,autoFailed=false,autoTimer=null,syncRequested=false,autoMessage='',syncMessage='',autoCurrent=null,autoRemaining=0,autoSkipped=new Set(),ready=false;

const isBook=openingBook([...lessons.map(l=>l.steps.map(s=>s[0])),...['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O','e4 e5 Nf3 Nc6 d4 exd4 Nxd4','e4 e5 Nc3 Nf6','e4 e5 f4 exf4','e4 e6 d4 d5 Nc3 Nf6','e4 e6 d4 d5 e5 c5','e4 c5 Nf3 Nc6 d4 cxd4 Nxd4','e4 c5 Nf3 e6 d4 cxd4 Nxd4','e4 d5 exd5 Qxd5 Nc3','e4 d6 d4 Nf6 Nc3 g6','d4 Nf6 c4 e6 Nc3 Bb4','d4 Nf6 c4 g6 Nc3 d5','d4 d5 c4 dxc4 Nf3','d4 d5 c4 c6 Nf3 Nf6','d4 Nf6 Nf3 d5','c4 e5 Nc3 Nf6','Nf3 d5 g3 Nf6','e4 e5 Nf3 Nf6 Nxe5 d6'].map(s=>s.split(' '))]);
const puzzles=[{title:'Back rank mate',hint:'The king has no escape squares behind its pawns.',fen:'6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',line:['d1d8'],why:'Rd8# attacks the king along the back rank. Its own pawns block every escape.'},{title:'Queen and king coordination',hint:'Use the queen next to the enemy king, protected by your king.',fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1',line:['g6g7'],why:'Qg7# is defended by the king on f6, and controls h8, h7 and g8.'},{title:'Hanging queen',hint:'The opposing queen is undefended.',fen:'4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1',line:['c3d5'],why:'Nxd5 wins the unprotected queen immediately.'},{title:'Win the rook',hint:'Look for a free capture on the d-file.',fen:'3k4/8/3r4/8/3Q4/8/8/4K3 w - - 0 1',line:['d4d6'],why:'Qxd6+ wins the rook with check.'},{title:'Rook and king',hint:'Cut off the enemy king’s last rank.',fen:'7k/8/6K1/8/8/8/8/R7 w - - 0 1',line:['a1a8'],why:'Ra8# checks along the rank; your king controls the escape squares.'},{title:'Black to mate',hint:'Use the open back rank.',fen:'3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',line:['d8d1'],why:'Rd1# mates the trapped white king.'},{title:'Smother the king',hint:'The knight can check through the pieces.',fen:'6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1',line:['h6f7'],why:'Nf7# delivers mate; the surrounding black pieces trap the king.'},{title:'Win the queen',hint:'A knight jumps over every other piece.',fen:'4k3/8/5q2/8/4N3/8/8/4K3 w - - 0 1',line:['e4f6'],why:'Nxf6+ takes the queen and checks the king.'}];
puzzles.push(...extraPuzzles,...read('mistakePuzzles',[]),...bank.map(([id,fen,line,rating,themes])=>({id:'lichess-'+id,fen,line,rating,themes,source:'Lichess CC0',title:puzzleTheme({themes}),hint:'Look for '+puzzleTheme({themes}).toLowerCase()+'.',why:'Follow the validated tactical continuation.'})));
const reviewCache=new Map();
async function persistGames(list){cloudSchedule();if(storageReady)try{await writeGames(list);return}catch(e){storageNotice='Database write failed: '+e.message;console.warn(e)}save('games',games)}
async function persistReview(id,data){cloud.invalidate(data);cloudSchedule();profileCache=null;if(storageReady)try{await writeReview(id,data);return}catch(e){storageNotice='Database write failed: '+e.message;console.warn(e)}save('reviews',reviews)}
// Cloud records are account-scoped on the server. Local writes never depend on the network.
let cloudMessage='Cloud library will sync on open',cloudBusy=false,cloudTimer=null,cloudInterval=null,cloudReady=false;
// Keep a single migrated baseline, then sync immutable activity buckets.
let trainingRecords=read('trainingRecords',null);
if(!trainingRecords){const legacy=legacyRecord(stats,puzzleRating,puzzleProgress);trainingRecords=legacy?{legacy}:{}}
function refreshTraining(){const state=trainingState(trainingRecords);stats=state.stats;puzzleRating=state.rating;puzzleProgress=state.progress}
refreshTraining();
function persistTraining(id){save('trainingRecords',trainingRecords);if(id)writeTrainingRecord(id,trainingRecords[id]).catch(e=>console.warn('Puzzle storage:',e.message))}
function saveTrainingEvent(options){
 if(unratedRetry&&!options.shown)return;
 const event=createTrainingEvent(puzzles[puzzleIdx],options),id=trainingBucket(event.time),key=crypto.randomUUID();
 trainingRecords[id]={events:{...trainingRecords[id]?.events,[key]:event}};
 const state=applyTrainingEvent({stats,rating:puzzleRating,progress:puzzleProgress},event);puzzleRating=state.rating;
 persistTraining(id);cloudSchedule(0);
}
function cloudList(){const records=games.map(g=>({kind:'game',id:gameKey(g),data:g}));const ids=new Set(records.map(r=>r.id));for(const [id,data] of Object.entries(reviews))if(ids.has(id)&&Object.keys(data).length)records.push({kind:'review',id,data});for(const [id,data] of Object.entries(trainingRecords))records.push({kind:'training',id,data});if(username)records.push({kind:'profile',id:'main',data:{username,syncHistory:{...syncHistory}}});return records}
async function applyCloud(rows,known,pushed=[]){const sent=new Map(pushed.map(r=>[r.kind+':'+r.id,r.data])),gameMap=new Map(games.map(g=>[gameKey(g),g])),gameWrites=[],reviewWrites=[];let changed=false,trainingChanged=false;
 for(const r of rows){if(r.kind==='game'){const old=gameMap.get(r.id),snapshot=sent.get('game:'+r.id);const dirty=old&&(!known['game:'+r.id]||known['game:'+r.id].hash!==fingerprint(old));const keep=old&&(snapshot?fingerprint(old)!==fingerprint(snapshot):dirty);const next=keep?{...r.data,...old}:r.data;if(!old||fingerprint(next)!==fingerprint(old)){gameMap.set(r.id,next);gameWrites.push(next);changed=true}}
 else if(r.kind==='review'){const old=reviews[r.id]||{},next=mergedReview(r.data,old);if(fingerprint(old)!==fingerprint(next)){cloud.invalidate(old);Object.assign(old,next);reviews[r.id]=old;reviewWrites.push([r.id,old]);changed=true}}
 else if(r.kind==='training'){const next=mergeTrainingRecord(r.data,trainingRecords[r.id]);if(fingerprint(next)!==fingerprint(trainingRecords[r.id]||{})){trainingRecords[r.id]=next;persistTraining(r.id);trainingChanged=true}}
 else if(r.kind==='profile'){if(!account.scope&&!username&&r.data.username){username=r.data.username;save('username',username)}for(const [name,time] of Object.entries(r.data.syncHistory||{}))syncHistory[name]=Math.max(syncHistory[name]||0,time);save('syncHistory',syncHistory);changed=true}}
 if(trainingChanged){refreshTraining();if(page==='puzzles'||page==='dashboard')render()}
 if(gameWrites.length){games=newestFirst([...gameMap.values()]);if(storageReady)await writeGames(gameWrites);else save('games',games)}
 if(reviewWrites.length){if(storageReady)for(const [id,r] of reviewWrites)await writeReview(id,r);else save('reviews',reviews)}
 if(changed){profileCache=null;if(!ready&&username&&page==='review'&&current?.id==='sample'){page='dashboard';render()}if(!ready&&page==='dashboard')paintStats();if(ready){if(page==='dashboard'||page==='games')paintStats();else if(page==='review'&&!busy&&current?.id!=='sample')render()}}
}
function cloudStatus(message,busy){cloudMessage=message;cloudBusy=busy;document.querySelectorAll('[data-cloud-status]').forEach(e=>e.textContent=message);document.querySelectorAll('[data-cloud-sync]').forEach(e=>e.disabled=busy)}
// Game and training records are replaced on edit. Mutable review records invalidate their cached hash.
const cloud=createCloudSync({cacheLocalHashes:true,list:cloudList,apply:applyCloud,onStatus:cloudStatus,readIndex:()=>read('cloudIndex',{}),saveIndex:v=>save('cloudIndex',v)});
function cloudSchedule(delay=4500){if(!cloudReady||document.hidden)return;if(cloudTimer){if(delay!==0)return;clearTimeout(cloudTimer)}cloudTimer=setTimeout(async()=>{cloudTimer=null;const ok=await cloud.sync();if(ok&&cloud.hasPending('training'))cloudSchedule(0)},delay)}
async function cloudNow(){clearTimeout(cloudTimer);cloudTimer=null;const ok=await cloud.sync();if(ok&&ready){autoRemaining=pendingReviews(games,reviews,username).length;if(!lastChessAttempt)requestAutoSync()}return ok}

function personalData(){return profileCache??(profileCache=gameStats(games,reviews,username))}
function importPersonalPuzzles(){const known=new Set(puzzles.map(p=>p.id||p.fen));for(const p of personalData().mistakes.slice(0,300))if(!known.has(p.id)){puzzles.push(p);known.add(p.id)}}


// Each puzzle also accepts any legal checkmate when the intended move is mate.
function U(m){return m.from+m.to+(m.promotion||'')}; function moveU(ch,m){return ch.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]||'q'})} const gameKey=g=>g.url||g.id; function currentReview(){const data=reviews[gameKey(current)]||{};for(const [i,e] of Object.entries(data)){const m=moves[+i-1];if(m&&e.best&&e.actual&&!e.gradeVersion){cloud.invalidate(data);Object.assign(e,gradeMove({fen:m.before,move:m,best:e.best,actual:e.actual,rating:m.color==='w'?current.wr:current.br,previous:data[+i-1],book:isBook(m.before,U(m))}),{gradeVersion:1});e.comment=coach(e,m,m.before)}}return data};function needsReview(g,count){const r=reviews[gameKey(g)]||{};for(let i=1;i<=count;i++){if(r[i]?.gradeVersion!==2||(r[i]?.depth||0)<depth)return true}return false}
let returnBatch=new Set();
const reviewBookmarks=read('reviewBookmarks',{}); // Local reading position, independent of engine coverage.
function bookmarkReview(finished=false){
 if(!current)return;
 const key=gameKey(current);
 reviewBookmarks[key]={ply,finished:finished||!!reviewBookmarks[key]?.finished,updated:Date.now()};
 save('reviewBookmarks',reviewBookmarks);
}
function practiceMoment(g){
 const own=gamePerspective(g).side;
 return Number(Object.entries(reviews[gameKey(g)]||{}).filter(([n,e])=>
  Number(n)>0&&e?.best?.best&&(!own||(Number(n)%2?'White':'Black')===own))
  .sort((a,b)=>(b[1].expectedLoss||0)-(a[1].expectedLoss||0))[0]?.[0]||0);
}
function chessLink(value){
 try{
  const u=new URL(value);
  if(!['http:','https:'].includes(u.protocol)||!/(^|\.)chess\.com$/i.test(u.hostname))return '';
  const match=u.pathname.match(/\/(live|daily)\/(\d+)(?:\/|$)/i);
  return match?'https://www.chess.com/game/'+match[1].toLowerCase()+'/'+match[2]:'';
 }catch{return ''}
}
function loadGame(g){stopPawnVoice();variation=null;answer=null;current=g;practiceGame=null;practiceReply='';const c=new Chess();try{c.loadPgn(g.pgn,{strict:false});}catch(e){throw Error('Invalid PGN: '+e.message)}moves=c.history({verbose:true});positions=moves.length?[moves[0].before,...moves.map(m=>m.after)]:[c.fen()];ply=Math.min(moves.length,Math.max(0,Number(reviewBookmarks[gameKey(g)]?.ply)||0));live=null;selected=null;reviewStatus='';reviewDetailsOpen=!ply||ply>=moves.length;flip=!!username&&g.black?.toLowerCase()===username.toLowerCase();page='review';render();if(g.id!=='sample'){if(busy&&(!batch||autoRunning)){stop=true;queuedAutoGame=null;}if(autoReviewEnabled&&needsReview(g,moves.length)){if(busy){queuedAutoGame=g;reviewStatus=batch?'Queued · waiting for batch review':'Queued · finishing previous move';updateStatus()}else queueMicrotask(()=>{if(current===g&&autoReviewEnabled&&!busy&&needsReview(g,moves.length))runReview()})}}}
function pgnGame(pgn){
 const c=new Chess();c.loadPgn(pgn,{strict:false});if(!c.history().length)throw Error('Paste the PGN with the moves included.');
 const h=c.getHeaders(),url=chessLink(h.Link)||chessLink(h.Site);
 const existing=games.find(g=>url?chessLink(g.url)===url:g.pgn.trim()===pgn.trim());
 return existing||{id:url||crypto.randomUUID(),url:url||undefined,pgn,white:h.White||'White',black:h.Black||'Black',result:h.Result||'*',date:h.Date||'',type:'Imported PGN'};
}
async function openPastedGame(dialog){
 const input=dialog.querySelector('textarea'),value=input.value.trim(),message=dialog.querySelector('[role=status]');
 const submit=dialog.querySelector('[type=submit]'),name=dialog.querySelector('input').value.trim()||username;
 if(submit.disabled)return;
 submit.disabled=true;message.textContent='Opening game…';
 const ticket=dialog.dataset.session;
 const active=()=>dialog.open&&dialog.dataset.session===ticket;
 try{
  let game;
  if(/^https?:\/\//i.test(value)){
   const url=chessLink(value);if(!url)throw Error('Paste a Chess.com live or daily game link, or paste its PGN.');
   game=games.find(g=>chessLink(g.url)===url);
   if(!game){
    if(!/^[\w-]{1,40}$/.test(name))throw Error('Enter either player’s Chess.com username to find the link, or paste the PGN.');
    const base='https://api.chess.com/pub/player/'+name.toLowerCase()+'/games/';
    const months=new Set([archiveMonth(name.toLowerCase(),Date.now())]);
    async function lookup(month){
     let data;try{data=await requestJson(month,true)}catch(e){if(e.status===404)return;throw e}
     const raw=data.games?.find(g=>chessLink(g.url)===url&&g.pgn&&g.rules==='chess');
     if(raw)game=fromApi(raw);
    }
    await lookup([...months][0]);
    if(!game&&active()){
     const archives=(await requestJson(base+'archives')).archives||[];
     for(const month of archives.slice().reverse()){
      if(game||!active())break;
      if(!months.has(month)){message.textContent='Checking '+month.slice(-7)+' · Paste a PGN for immediate review.';await lookup(month)}
     }
    }
    if(!game)throw Error('This game isn’t in the published archive yet, or belongs to another player. Paste its PGN to review it now.');
   }
  }else game=pgnGame(value);
  if(!active())return;
  await mergeGames([game]);
  if(active()){dialog.close();loadGame(game);scrollPageTop()}
 }catch(e){if(active())message.textContent=e.message||'Could not open this game.'}
 finally{if(dialog.dataset.session===ticket)submit.disabled=false}
}
function showPasteGame(){
 const dialog=$('#pasteGameDialog');dialog.dataset.session=String(Number(dialog.dataset.session||0)+1);
 dialog.querySelector('[type=submit]').disabled=false;dialog.querySelector('[role=status]').textContent='';
 dialog.querySelector('input').value=username;dialog.querySelector('textarea').value='';
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();openPastedGame(dialog)};
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 dialog.showModal();dialog.querySelector('textarea').focus();
}

function fromApi(g){return {id:g.uuid||g.url,url:g.url,pgn:g.pgn,white:g.white.username,black:g.black.username,wr:g.white.rating,br:g.black.rating,endTime:g.end_time,date:new Date(g.end_time*1000).toLocaleDateString(),result:g.white.result==='win'?'1-0':g.black.result==='win'?'0-1':'½–½',type:g.time_class,eco:g.eco||''}}
async function mergeGames(list){const map=new Map(games.map(g=>[gameKey(g),g]));let next=Math.max(-1,...games.map((g,i)=>g._order??i))+1;list.forEach(g=>{let old=map.get(gameKey(g));map.set(gameKey(g),{...old,...g,_order:old?._order??next++})});games=newestFirst([...map.values()]);profileCache=null;await persistGames(list.map(g=>map.get(gameKey(g))))}
async function requestJson(url,fresh=false){async function read(target,timeout){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const r=await fetch(target,{cache:fresh?'no-store':'default',signal:controller.signal});if(!r.ok){const e=Error(r.status===404?'User or archive not found.':'Chess.com returned '+r.status+'. Try again later.');e.status=r.status;throw e}return await r.json()}finally{clearTimeout(timer)}}try{return await read(url,12000)}catch(e){if(e.status||!url.startsWith('https://api.chess.com/pub/player/'))throw e;return read('/api/chess/'+url.split('/pub/player/')[1],15000)}}
async function syncUser(name,all=true,match=null){if(!/^[\w-]{1,40}$/.test(name))throw Error('Enter a valid Chess.com username.');const {archives}=await requestJson('https://api.chess.com/pub/player/'+encodeURIComponent(name.toLowerCase())+'/games/archives');if(!archives?.length)throw Error('No public game archives found.');const urls=[...archives].reverse();let count=0;for(let i=0;i<urls.length&&!stop;i++){importStatus=`Importing month ${i+1} of ${urls.length} · ${count} games`;updateStatus();const data=await requestJson(urls[i]);let found=(data.games||[]).filter(g=>g.rules==='chess'&&g.pgn).map(fromApi).reverse();if(match){const f=found.find(match);if(f){await mergeGames([f]);return f}}else{await mergeGames(found);count+=found.length}if(!all)break;}return count}
let chessTimer=null,lastChessAttempt=0,syncState='idle';
function shortSync(){return autoSyncing?'Checking Chess.com…':syncMessage||(autoSyncEnabled?'Ready to check for games':'Auto-sync off')}
function autoStatus(){document.querySelectorAll('[data-chess-status],#syncStatus').forEach(el=>el.textContent=shortSync());document.querySelectorAll('[data-chess-sync],#syncNow').forEach(el=>{el.disabled=autoSyncing||loading;el.classList.toggle('is-syncing',autoSyncing)});const ar=$('#autoStatsStatus');if(ar)ar.textContent=autoMessage||'Waiting for analysis';const b=$('#autoStatsToggle');if(b)b.innerHTML='<span>'+(autoPaused||autoFailed?'Resume':'Pause')+'</span>';document.querySelectorAll('[data-auto-count]').forEach(el=>el.textContent=autoRemaining+' pending')}
function paintStats(){if(['dashboard','games','stats'].includes(page)&&!document.querySelector('dialog[open]')&&!document.activeElement?.matches?.('input,textarea,select'))render();else autoStatus()}
function scheduleAuto(delay=300){clearTimeout(autoTimer);if(!ready||document.hidden)return;autoTimer=setTimeout(autoTick,delay)}
function scheduleChess(delay=0){clearTimeout(chessTimer);chessTimer=null;if(!ready||!username||document.hidden)return;chessTimer=setTimeout(runChessRefresh,delay)}
function requestAutoSync(force=false){if(!force&&!autoSyncEnabled)return;if(!username)return;if(!force&&Date.now()-lastChessAttempt<8000){if(!autoSyncing)scheduleChess(8000-(Date.now()-lastChessAttempt));return}syncRequested=true;if(!autoSyncing)scheduleChess(0);autoStatus()}
async function runChessRefresh(){chessTimer=null;if(!ready||document.hidden||!username)return;if(!syncRequested&&!autoSyncEnabled)return;if(loading||autoSyncing){scheduleChess(1500);return}syncRequested=false;lastChessAttempt=Date.now();await syncRecent();if(document.hidden)return;if(syncRequested)scheduleChess(250);else if(autoSyncEnabled)scheduleChess(syncState==='error'?60000:90000);scheduleAuto()}
async function syncRecent(){if(autoSyncing||loading||!username)return;const name=username,me=name.toLowerCase();if(!/^[\w-]{1,40}$/.test(name))return;autoSyncing=true;syncState='checking';syncMessage='Checking Chess.com for new games…';autoStatus();const started=Date.now(),incoming=new Set();let added=0;
 try{const own=games.filter(g=>belongsTo(g,name)),checkpoint=syncHistory[me]||0,current=archiveMonth(me,started);let urls=[current];const currentMonth404=new Set([current,archiveMonth(me,started,-1)]);const existing=new Map(games.map(g=>[gameKey(g),g]));
 // Retrieve the current month immediately, even if cloud sync or the archive index is slow.
 async function loadArchive(url){if(username!==name||document.hidden){syncRequested=true;return false}let data;try{data=await requestJson(url,true)}catch(e){if(e.status===404&&currentMonth404.has(url))return true;throw e}if(!Array.isArray(data.games))throw Error('Incomplete archive response');if(username!==name||document.hidden){syncRequested=true;return false}const found=[];for(const raw of data.games){if(raw.rules!=='chess'||!raw.pgn||!raw.end_time||!raw.url||!raw.white||!raw.black)continue;const game=fromApi(raw);if(!belongsTo(game,name))continue;const old=existing.get(gameKey(game));if(!old){added++;incoming.add(gameKey(game));returnBatch=incoming;found.push(game);existing.set(gameKey(game),game)}else if(!old.endTime||old.pgn!==game.pgn||old.wr!==game.wr||old.br!==game.br||old.result!==game.result){found.push(game);existing.set(gameKey(game),game)}}if(found.length){await mergeGames(found);paintStats()}return true}
 if(!await loadArchive(current))return;
 if(needsArchiveIndex(checkpoint,own,started)){const {archives}=await requestJson('https://api.chess.com/pub/player/'+encodeURIComponent(me)+'/games/archives',true);if(!Array.isArray(archives))throw Error('No public archives returned');urls=refreshArchives(me,archives,own,checkpoint,started)}else if(new Date(started).getUTCDate()<=2)urls.push(archiveMonth(me,started,-1));
 for(const url of urls.filter(u=>u!==current))if(!await loadArchive(url))return;
 syncHistory[me]=started;save('syncHistory',syncHistory);cloudSchedule();syncState='ok';const time=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});syncMessage=added?added+' new game'+(added===1?'':'s')+' added · '+time:'Checked '+time+' · no new published games';
 }catch(e){syncState='error';syncMessage=(added?added+' game(s) added · ':'')+'Chess.com unavailable · '+(autoSyncEnabled?'retrying':'tap Sync to retry');console.warn('Chess.com sync',e.message)}finally{autoSyncing=false;if(syncState==='checking'){syncState='idle';syncMessage='Check paused · resumes on open'}autoRemaining=pendingReviews(games,reviews,username).length;profileCache=null;paintStats();autoStatus()}}
async function autoTick(){if(!ready||document.hidden||!username||loading||autoSyncing)return;if(cloud.running){scheduleAuto(1500);return}if(!autoStatsEnabled||autoPaused||autoFailed||busy||!['dashboard','games','puzzles'].includes(page))return;
 const list=pendingReviews(games,reviews,username);autoRemaining=list.length;autoCurrent=list.find(g=>!autoSkipped.has(gameKey(g)));if(!autoCurrent){autoMessage=list.length?'Some games could not be analysed. Resume to retry.':'All games analysed';autoStatus();return}let g=autoCurrent;autoRunning=true;busy=true;stop=false;autoMessage='Analysing '+g.white+' vs '+g.black;reviewStatus=autoMessage;autoStatus();
 try{await analyzeGame(g,true);if(!stop&&!fullyReviewed(g,reviews[gameKey(g)])){autoSkipped.add(gameKey(g));autoMessage='Game has no reviewable moves · skipped'}else if(!stop){autoMessage='Game analysed · statistics updated'}}
 catch(e){if(e.message?.includes('Invalid PGN')||e.message?.includes('Invalid move')){autoSkipped.add(gameKey(g));autoMessage='A game was skipped because its PGN is invalid'}else{autoFailed=true;autoMessage='Analysis interrupted · tap Resume to retry';console.warn(e)}}
 finally{busy=false;autoRunning=false;autoCurrent=null;autoRemaining=pendingReviews(games,reviews,username).length;profileCache=null;if(stop&&!autoPaused)autoMessage='Analysis will resume when the app is ready';if(autoPaused)autoMessage='Automatic analysis paused';paintStats();finishQueuedReview();if(!autoPaused&&!autoFailed)scheduleAuto(800)}}

function updateStatus(){const el=$('#importStatus');if(el)el.textContent=importStatus;const el2=$('#reviewStatus');if(el2)el2.textContent=reviewStatus;document.querySelectorAll('[data-live-review-status]').forEach(el=>el.textContent=reviewStatus);if(autoRunning){autoMessage=reviewStatus;autoStatus()}}
async function doImport(){const requested=$('#importValue')?.value.trim();if(tab==='user'&&requested&&normalized(requested)!==normalized(username)){showAccounts(requested,true);return}if(loading||autoSyncing)return;if(autoRunning){autoPaused=true;stop=true;autoMessage='Pausing analysis for import…';autoStatus();while(autoRunning)await new Promise(r=>setTimeout(r,100))}if(busy)return;const value=$('#importValue')?.value?.trim()||'';const linkedUser=$('#linkUser')?.value?.trim()||username;loading=true;stop=false;importStatus='Connecting…';render();if($('#importValue'))$('#importValue').value=value;updateStatus();try{if(tab==='pgn'){let g=pgnGame(value);await mergeGames([g]);loadGame(g);importStatus='PGN imported.'}else if(tab==='user'){if(!/^[\w-]{1,40}$/.test(value))throw Error('Enter a valid Chess.com username.');username=value;profileCache=null;save('username',username);let n;if(syncHistory[value.toLowerCase()]&&games.some(g=>belongsTo(g,value))){n=games.filter(g=>belongsTo(g,value)).length;syncRequested=true;scheduleChess(0)}else{n=await syncUser(value);if(!stop){syncHistory[username.toLowerCase()]=Date.now();save('syncHistory',syncHistory)}}cloudSchedule();autoPaused=false;autoFailed=false;autoRemaining=pendingReviews(games,reviews,username).length;importStatus=`${n} games imported${stop?' (stopped)':''}.`;page='games'}else{let id;try{let u=new URL(value);if(!/(^|\.)chess\.com$/.test(u.hostname))throw 0;id=u.pathname.match(/\/(?:live|daily)\/(\d+)/)?.[1]||u.searchParams.get('gameId');if(!id)throw 0}catch{throw Error('Paste a completed Chess.com game URL containing /live/ or /daily/.')}let match=g=>g.url?.match(/\/(?:live|daily)\/(\d+)/)?.[1]===id;let g=games.find(match);if(!g){if(!linkedUser)throw Error('Enter either player’s username to search public archives.');g=await syncUser(linkedUser,true,match)}if(!g||typeof g==='number')throw Error('Game not found in that player’s public history. Paste the game PGN instead.');loadGame(g);importStatus='Game imported.'}}catch(e){importStatus=e.message||'Import failed.'}finally{loading=false;render();requestAutoSync();scheduleAuto()}}
// A single Stockfish worker, using bounded search time for phone battery and memory.
let worker=null, pending=null, engineReady=null;function engine(){if(engineReady)return engineReady;engineReady=new Promise((resolve,reject)=>{try{worker=new Worker('stockfish-19-lite-single.js');let timer=setTimeout(()=>{engineReady=null;reject(Error('Stockfish did not start. Reload while online.'))},20000);worker.onmessage=e=>{for(const line of String(e.data).split('\n')){if(line==='uciok'){worker.postMessage('setoption name Hash value 16');worker.postMessage('isready')}if(line==='readyok'){clearTimeout(timer);resolve()}if(pending){let score=line.match(/\bscore (cp|mate) (-?\d+)/),pv=line.match(/\bpv (.+)$/),d=line.match(/\bdepth (\d+)/);if(score&&pv&&!/\b(?:upperbound|lowerbound)\b/.test(line)){pending.last={kind:score[1],value:+score[2],pv:pv[1].trim().split(/\s+/),depth:+(d?.[1]||0)};pending.byMove.set(pending.last.pv[0],pending.last)}if(line.startsWith('bestmove')){const p=pending;pending=null;clearTimeout(p.timer);const best=line.split(' ')[1],evaluation=p.byMove.get(best);if(evaluation)p.resolve({...evaluation,best});else p.reject(Error('No completed evaluation for this move. Try analysing again.'))}}}};worker.onerror=e=>{clearTimeout(timer);engineReady=null;reject(Error('Engine unavailable: '+e.message));if(pending){clearTimeout(pending.timer);pending.reject(Error('Engine stopped'));pending=null}};worker.postMessage('uci')}catch(e){engineReady=null;reject(e)}});return engineReady}
// Deep searches are opt-in for one game or one position.
function searchTimeMs(target){
 if(target>=24)return 10000;
 if(target>=20)return 5000;
 return target>=15?1300:target>=12?650:240;
}
async function evalFen(fen,forceMove=null,requestedDepth=depth){const c=new Chess(fen);if(c.isGameOver())return {kind:c.isCheckmate()?'mate':'cp',value:0,depth:0,pv:[],best:null,terminal:c.isCheckmate()?'mate':'draw'};const key=fen+'|'+(forceMove||'')+'|'+requestedDepth;if(reviewCache.has(key))return reviewCache.get(key);await engine();const result=await new Promise((resolve,reject)=>{if(pending)return reject(Error('Engine busy'));const timer=setTimeout(()=>{pending=null;worker.terminate();worker=null;engineReady=null;reject(Error('Engine timed out'))},30000);pending={resolve,reject,timer,byMove:new Map(),last:{kind:'cp',value:0,pv:[],depth:0}};worker.postMessage('position fen '+fen);worker.postMessage('go depth '+requestedDepth+' movetime '+searchTimeMs(requestedDepth)+(forceMove?' searchmoves '+forceMove:''))});if(reviewCache.size>600)reviewCache.delete(reviewCache.keys().next().value);reviewCache.set(key,result);return result}
function signed(e){if(e.terminal==='mate')return -10000;if(e.kind==='mate')return Math.sign(e.value||-1)*(10000-50*Math.abs(e.value));return e.value||0}
function scoreText(e){if(!e)return '—';if(e.terminal==='mate')return 'Checkmate';if(e.kind==='mate')return (e.value<0?'-':'')+'M'+Math.abs(e.value);return (e.value>=0?'+':'')+(e.value/100).toFixed(2)}
function lineSan(fen,pv,max=6){let c=new Chess(fen),out=[];for(let m of (pv||[]).slice(0,max)){try{out.push(moveU(c,m).san)}catch{break}}return out.join(' ')}

function describe(fen,u,pv){return describeMove(fen,u,pv)}

async function analyzeGame(g,quiet=false,target=depth){
 const c=new Chess();c.loadPgn(g.pgn,{strict:false});const ms=c.history({verbose:true});const key=gameKey(g);let data=reviews[key]||{};
 for(let i=0;i<ms.length&&!stop;i++){
  if(data[i+1]?.depth>=target&&data[i+1]?.gradeVersion===2)continue;
  const m=ms[i],rating=m.color==='w'?g.wr:g.br;
  reviewStatus=(target>=20?'Deep review · ':'Reviewing ')+g.white+' vs '+g.black+' · move '+(i+1)+'/'+ms.length;updateStatus();
  const old=data[i+1],reuse=old?.best&&old?.actual&&old.depth>=target;
  let best=reuse?old.best:await evalFen(m.before,null,target), actual=reuse?old.actual:best.best===U(m)?best:await evalFen(m.before,U(m),target);
  if(!reuse&&!isBook(m.before,U(m))&&(target>=20||target>=11&&target<=13)&&best.best!==U(m)&&baseGrade(best,actual,rating,U(m)).expectedLoss>=.08){const deeper=target>=20?24:Math.min(15,target+2);best=await evalFen(m.before,null,deeper);actual=best.best===U(m)?best:await evalFen(m.before,U(m),deeper)}
  let loss=Math.max(0,signed(best)-signed(actual)),book=isBook(m.before,U(m)),alt=null;
  if(!book&&baseGrade(best,actual,rating,U(m)).expectedLoss<=.02&&expected(actual,rating)>=.43){
    const options=new Chess(m.before).moves({verbose:true}).map(U).filter(u=>u!==U(m));
    if(options.length&&!stop)alt=await evalFen(m.before,options.join(' '),target);
  }
  const grade=gradeMove({fen:m.before,move:m,best,actual,alternative:alt,rating,previous:data[i],book});
  const entry={best,actual,alternative:alt,loss,depth:target,gradeVersion:2,...grade};entry.comment=coach(entry,m,m.before);
  data[i+1]=entry;reviews[key]=data;await persistReview(key,data);if(!quiet&&current===g&&page==='review'&&(Date.now()-lastReviewPaint>400||i===ms.length-1)){lastReviewPaint=Date.now();render();await new Promise(r=>setTimeout(r,0))}
 }return data
}
async function runReview(all=false,target=depth){if(variation&&page==='review')return;if(autoRunning){autoPaused=true;stop=true;while(autoRunning)await new Promise(r=>setTimeout(r,100))}if(busy||variation&&page==='review')return;busy=true;stop=false;batch=all;if(all){batchResume=true;save('batchResume',true)}render();try{let list=all?games:[current];for(let g of list){if(stop)break;await analyzeGame(g,all,target)}reviewStatus=stop?'Review paused. Completed moves are saved.':'Review complete.';if(all&&!stop){batchResume=false;save('batchResume',false)}}catch(e){reviewStatus=e.message}finally{busy=false;batch=false;render();finishQueuedReview()}}
function finishQueuedReview(){if(variation&&page==='review')return;const next=queuedAutoGame;queuedAutoGame=null;if(next&&current===next&&autoReviewEnabled&&needsReview(next,moves.length))queueMicrotask(()=>{if(current===next&&!busy)runReview()});else scheduleAuto()}
async function analyzePosition(target=depth){if(busy)return;busy=true;live=null;const g=current,at=ply,fen=positions[at];render();try{let e=await evalFen(fen,null,target);if(current===g&&ply===at&&!variation){live={ply:at,e};reviewStatus='Position analysed.'}}catch(e){reviewStatus=e.message}finally{busy=false;render();finishQueuedReview()}}
const pieceName={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};

let showArrows=read('showArrows',true);
function boardArrows(flipped,paths){if(!paths.length)return '';const xy=sq=>{let f='abcdefgh'.indexOf(sq[0]),r=Number(sq[1])-1;return flipped?[7-f,r]:[f,7-r]};return `<div class="board-arrows" aria-hidden="true">${paths.filter(p=>p.u?.length>=4).map(({u,kind})=>{const [x,y]=xy(u.slice(0,2)),[a,b]=xy(u.slice(2,4)),dx=(a-x)*12.5,dy=(b-y)*12.5;return `<i class="chess-arrow ${kind}" style="left:${(x+.5)*12.5}%;top:${(y+.5)*12.5}%;width:${Math.max(0,Math.hypot(dx,dy)-3)}%;transform:translateY(-50%) rotate(${Math.atan2(dy,dx)}rad)"></i>`}).join('')}</div>`}
function reviewArrows(){if(!showArrows||practiceGame)return [];if(variation){const e=variation.evals.get(variation.game.fen());if(!e?.best)return [];try{moveU(new Chess(variation.game.fen()),e.best);return [{u:e.best,kind:'best'}]}catch{return []}}const e=live?.ply===ply?live.e:currentReview()[ply+1]?.best;const u=e?.best||currentReview()[ply]?.actual?.pv?.[1];if(!u)return [];try{const c=new Chess(positions[ply]);moveU(c,u);return [{u,kind:'best'}]}catch{return []}}
let boardView=null;





function showAccounts(prefill='', submit=false){
 const dialog=$('#accountDialog'), form=dialog.querySelector('form'), field=form.elements.username;
 const list=dialog.querySelector('[data-accounts]'), status=dialog.querySelector('[role=status]');
 const add=form.querySelector('button'), session=Symbol();
 dialog.accountSession=session;
 const open=()=>dialog.open&&dialog.accountSession===session;
 if(username)account.remember(username,account.scope);
 function switchTo(row){
  if(username&&row.scope===account.scope){dialog.close();return}
  account.activate(row);
  location.reload();
 }
 function draw(){
  list.replaceChildren();
  for(const row of account.list()){
   const button=document.createElement('button');
   const active=!!username&&row.scope===account.scope;
   button.type='button';button.className='account-row';
   button.textContent=row.name;
   if(active){
    button.setAttribute('aria-current','true');
    const mark=document.createElement('small');mark.textContent='Current';button.append(mark);
   }
   button.onclick=()=>switchTo(row);list.append(button);
  }
 }
 field.value=prefill;status.textContent='';add.disabled=false;
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 dialog.showModal();draw();
 const directory=fetch('/api/cloud/accounts',{cache:'no-store',signal:AbortSignal.timeout(10000)})
  .then(async response=>{
   if(!response.ok)throw Error();
   for(const row of (await response.json()).accounts)account.remember(row.name,row.scope);
   if(open())draw();
   return true;
  }).catch(()=>false);
 form.onsubmit=async event=>{
  event.preventDefault();
  const name=field.value.trim(),key=normalized(name);
  if(!validName(name)){status.textContent='Enter a Chess.com username using letters, numbers, hyphens or underscores.';return}
  if(add.disabled)return;
  add.disabled=true;status.textContent='Checking account…';
  try{
   let row=account.list().find(entry=>normalized(entry.name)===key);
   if(!row){
    const online=await directory;if(!open())return;
    row=account.list().find(entry=>normalized(entry.name)===key);
    if(!row){
     if(!online&&navigator.onLine===false)throw Error('Connect to the internet to add a new account.');
     const profile=await requestJson('https://api.chess.com/pub/player/'+encodeURIComponent(key)+'/games/archives',true);
     if(!Array.isArray(profile.archives))throw Error('Unable to verify this Chess.com account. Try again.');
     row={name,scope:key};
    }
   }
   if(open())switchTo(row);
  }catch(e){if(open())status.textContent=e.status===404?'No Chess.com account found with that username.':(e.message||'Unable to add this account. Try again.')}
  finally{if(open())add.disabled=false}
 };
 if(submit)form.requestSubmit();
}






function localPerformance(acc,opponent){const n=performanceRating(acc,opponent);return n===null?'—':'~'+n}



let coachDetailsOpen=false,reviewDetailsOpen=false,variation=null,variationJob=false;
function startVariation(previous=false){
 const anchor=previous||new Chess(positions[ply]).isGameOver()?Math.max(0,ply-1):ply,seed=currentReview()[anchor+1]?.best;
 variation={anchor,returnPly:ply,game:new Chess(positions[anchor]),redo:[],evals:new Map(),error:''};
 if(seed?.best)variation.evals.set(variation.game.fen(),seed);
 practiceGame=null;live=null;selected=null;reviewDetailsOpen=false;render();requestVariation();
}
function exitVariation(){if(!variation)return;const at=variation.returnPly;variation=null;jumpMove(at);finishQueuedReview()}
function requestVariation(force=false){
 const v=variation;if(!v||page!=='review'||variationJob)return;
 const fen=v.game.fen();if(v.evals.has(fen)&&!force)return;
 variationJob=true;v.error='';render();
 (async()=>{
  let ownsEngine=false;
  try{
   // The single engine is shared with saved-game analysis. Let its current
   // position finish, then prioritise the interactive study.
   if(busy){stop=true;while(busy&&variation===v&&page==='review')await new Promise(r=>setTimeout(r,80))}
   if(variation!==v||page!=='review')return;
   busy=true;ownsEngine=true;
   const result=await evalFen(fen,null,Math.max(11,Math.min(depth,13)));
   if(variation===v)v.evals.set(fen,result);
  }catch(e){if(variation===v)v.error=e.message||'Engine unavailable.'}
  finally{
   if(ownsEngine)busy=false;
   variationJob=false;
   if(variation&&page==='review'){
    render();
    const now=variation.game.fen();
    if((variation!==v||now!==fen)&&!variation.evals.has(now))requestVariation();
   }else finishQueuedReview();
  }
 })();
}
function variationChanged(clearRedo=false){if(!variation)return;variation.promotion=null;if(clearRedo)variation.redo=[];variation.error='';selected=null;render();requestVariation()}
function variationBack(){if(!variation)return;const m=variation.game.undo();if(m)variation.redo.unshift(U(m));variationChanged()}
function variationForward(all=false){if(!variation)return;do{const u=variation.redo.shift();if(!u)break;try{moveU(variation.game,u)}catch{variation.redo=[];break}}while(all&&variation.redo.length);variationChanged()}
function variationReset(){if(!variation)return;const later=variation.game.history({verbose:true}).map(U);variation.redo=[...later,...variation.redo];variation.game=new Chess(positions[variation.anchor]);variationChanged()}
function variationPromote(piece){const v=variation,p=v?.promotion;if(!p)return;try{v.game.move({...p,promotion:piece});variationChanged(true)}catch{v.promotion=null;render()}}
function variationPlayBest(){if(!variation)return;const e=variation.evals.get(variation.game.fen());if(!e?.best)return;try{moveU(variation.game,e.best);variationChanged(true)}catch{variation.error='No legal engine suggestion.';render()}}
function variationComment(v){const fen=v.game.fen(),e=v.evals.get(fen),last=v.game.history({verbose:true}).at(-1);if(v.error&&!e)return v.error+' Tap Re-analyse to try again.';if(v.game.isGameOver())return explainPosition(fen,e);if(!e)return 'Calculating the best move for '+(v.game.turn()==='w'?'White':'Black')+'…';const compare=last?compareVariation(last.before,v.evals.get(last.before),fen,e,last):'';return [compare,explainPosition(fen,e)].filter(Boolean).join(' ')}


let voiceCoachEnabled=read('voiceCoachEnabled',true);
let coachUtterance=null;
function stopPawnVoice(){
 if(!coachUtterance)return;
 coachUtterance=null;
 globalThis.speechSynthesis?.cancel();
}
function speakReviewNote(){
 stopPawnVoice();
 const synth=globalThis.speechSynthesis;
 if(!voiceCoachEnabled||!synth||!globalThis.SpeechSynthesisUtterance||document.hidden)return;
 const copy=$('.coach-brief-copy')?.textContent.trim();
 if(!copy)return;
 const pieces={K:'king',Q:'queen',R:'rook',B:'bishop',N:'knight'};
 const text=copy.replace(/O-O-O/g,'castles queenside').replace(/O-O/g,'castles kingside')
  .replace(/\b([KQRBN])([a-h1-8]?)(x?)([a-h][1-8])([+#]?)/g,(_,p,origin,takes,square,check)=>
   pieces[p]+(origin?' on '+origin:'')+(takes?' takes on ':' to ')+square+(check==='#'?', checkmate':check?', check':''))
  .replace(/\b([a-h])([1-8])\b/gi,(_,file,rank)=>file.toUpperCase()+' '+rank);
 const utterance=new SpeechSynthesisUtterance(text);
 const voices=synth.getVoices().filter(v=>/^en(?:-|_)/i.test(v.lang));
 const siriTwo=voices.find(v=>/siri/i.test(v.name+' '+v.voiceURI)&&/voice[ _-]*2\b/i.test(v.name+' '+v.voiceURI));
 const chosen=siriTwo||voices.find(v=>v.default);
 if(chosen)utterance.voice=chosen;
 utterance.lang=chosen?.lang||'en-GB';
 coachUtterance=utterance;
 utterance.onend=utterance.onerror=()=>{if(coachUtterance===utterance)coachUtterance=null};
 synth.speak(utterance);
}

function jumpMove(i){const previous=ply;variation=null;reviewDetailsOpen=false;answer=null;practiceGame=null;practiceReply='';selected=null;ply=Math.max(0,Math.min(moves.length,i));bookmarkReview(ply>0&&ply===moves.length);live=null;render();if(previous!==ply)speakReviewNote()}
function jumpGraded(dir,good=false){const keys=Object.entries(currentReview()).filter(([i,e])=>good?['Great','Brilliant'].includes(e.label):e.expectedLoss>=.05).map(([i])=>+i).sort((a,b)=>a-b);if(!keys.length)return;const found=dir>0?keys.find(i=>i>ply):[...keys].reverse().find(i=>i<ply);jumpMove(found??(dir>0?keys[0]:keys.at(-1)))}
function retryCurrent(){pendingPromotion=null;variation=null;const e=currentReview()[ply];if(!e?.best?.best)return;reviewDetailsOpen=false;practiceGame=new Chess(positions[ply-1]);practiceStartPly=ply;practiceFinished=false;practiceReply='There’s a better move here. Can you find it?';selected=null;render()}
function gamePerspective(g,name=username){
 const me=String(name||'').trim().toLowerCase(),white=String(g.white||''),black=String(g.black||''),asWhite=!!me&&white.toLowerCase()===me,asBlack=!!me&&black.toLowerCase()===me;
 const side=asWhite?'White':asBlack?'Black':'',first=asBlack?black:white,second=asBlack?white:black;
 const score=String(g.result||'').trim().replace(/[–—−]/g,'-').replace(/\s/g,'');
 const win=score==='1-0'?'White':score==='0-1'?'Black':null;
 const draw=['½-½','1/2-1/2','0.5-0.5','½:½'].includes(score);
 const label=!side?'Unknown':draw?'Draw':win?(win===side?'Win':'Loss'):'Unknown';
 return {first,second,side,label,letter:label==='Win'?'W':label==='Loss'?'L':label==='Draw'?'D':'—',cls:label.toLowerCase()}
}

let dashboardFormat=read('dashboardFormat',''),performanceFormat=read('performanceFormat','all');
let selectedPerformanceKey=null,performanceBrowse=false,performanceSort='highest',performanceLimit=20,performancePlot=null;




let dashboardRange=read('dashboardRange',{kind:'all',from:'',to:''}),rangeDraftFrom=dashboardRange.from||'',rangeDraftTo=dashboardRange.to||'',rangeCustomOpen=dashboardRange.kind==='custom',rangeError='';
if(!rangeOptions.some(([k])=>k===dashboardRange.kind))dashboardRange={kind:'all',from:'',to:''};

function setDashboardRange(kind){performanceLimit=20;pickedGame=null;rangeError='';if(kind==='custom'){if(dashboardRange.kind!=='custom'){const b=dateBounds(dashboardRange);rangeDraftFrom=b.from||'';rangeDraftTo=b.to||localDay()}rangeCustomOpen=true;render();return}rangeCustomOpen=false;dashboardRange={kind,from:'',to:''};save('dashboardRange',dashboardRange);render()}
function applyDashboardRange(){const from=rangeDraftFrom,to=rangeDraftTo;if((from&&!validDay(from))||(to&&!validDay(to))||(!from&&!to)||from&&to&&from>to){rangeError=!from&&!to?'Choose a start or end date.':'Choose a valid range with the start on or before the end.';render();return}dashboardRange={kind:'custom',from,to};performanceLimit=20;pickedGame=null;rangeError='';save('dashboardRange',dashboardRange);render()}













let puzzleWaiting=false,practiceFinished=false,trainingHydrated=false;
let replayStep=null,unratedRetry=false;
let ratingBefore=0,puzzleHints=0,moveHintLevel=0,pendingPromotion=null;
const promotionNames={q:'Queen',r:'Rook',b:'Bishop',n:'Knight'};

function puzzleHint(){
 if(!puzzleGame||puzzleDone||puzzleWaiting||moveHintLevel===3)return;
 const puzzle=puzzles[puzzleIdx],move=puzzle.line[puzzleStep];
 const from=move.slice(0,2),to=move.slice(2,4);
 moveHintLevel++;
 puzzleHints=Math.min(3,puzzleHints+1);
 if(moveHintLevel===1)puzzleFeedback=puzzleStep===0?puzzle.hint:'Look for checks, captures and threats in this position.';
 else if(moveHintLevel===2){
  selected=from;
  puzzleFeedback='Look at the '+pieceName[puzzleGame.get(from).type]+' on ['+from+'].';
 }else{
  selected=from;
  puzzleFeedback='Play ['+from+'] to ['+to+']'+(move[4]?' and promote to a '+pieceName[move[4]]:'')+'.';
 }
 puzzleBad=false;render();
}

function puzzleHintArrow(){
 if(moveHintLevel<3||puzzleWaiting||puzzleDone)return null;
 const move=puzzles[puzzleIdx].line[puzzleStep];
 return {from:move.slice(0,2),to:move.slice(2,4)};
}

function puzzlePoints(){
 const ratingAfter=puzzleRatingAfter(puzzleRating,puzzles[puzzleIdx].rating||800,true,puzzleHints);
 return puzzleFailed?0:ratingAfter-puzzleRating;
}



function choosePracticePromotion(piece){
 const board=page==='puzzles'?puzzleGame:page==='review'&&!variation?practiceGame:null;
 if(!Object.hasOwn(promotionNames,piece)||!board||pendingPromotion?.board!==board||pendingPromotion.fen!==board.fen())return;
 const {from,to}=pendingPromotion;
 pendingPromotion=null;selected=from;squareTap(to,piece);
}


function puzzleReplay(p,index){
 const board=new Chess(p.fen),limit=Math.min(index,p.line.length);
 let note='Start from this position. Step forward to see the first move.';
 for(let i=0;i<limit;i++){
  const before=board.fen();moveU(board,p.line[i]);
  note=describeMove(before,p.line[i],[]);
 }
 return {board,note};
}
function startPuzzle(i,retry=false){puzzleLobby=false;unratedRetry=retry;replayStep=null;if(i<0||i>=puzzles.length)return;puzzleIdx=i;ratingBefore=puzzleRating;puzzleHints=0;moveHintLevel=0;pendingPromotion=null;puzzleGame=new Chess(puzzles[i].fen);puzzleStep=0;puzzleDone=false;puzzleFailed=false;puzzleWaiting=false;puzzleRevealed=false;puzzleFeedback='';puzzleBad=false;selected=null;page='puzzles';const p=puzzles[i];if(!stats.seen?.[p.id||p.fen]&&!stats.seen?.[puzzlePosition(p)])saveTrainingEvent({shown:true});render()}
function choosePuzzle(filter=puzzleFilter){puzzleLobby=false;puzzleFilter=filter;page='puzzles';if(!trainingHydrated){puzzleGame=null;puzzleFeedback='Checking saved puzzle history…';render();return}importPersonalPuzzles();let i=nextPuzzleIndex(puzzles,puzzleGame?puzzleIdx:-1,puzzleRating,puzzleProgress,filter,Date.now(),stats);if(i<0){puzzleGame=null;puzzleWaiting=false;selected=null;if(challengeActive){clearInterval(puzzleTimer);puzzleTimer=null;challengeActive=false;puzzleMode='adaptive'}puzzleFeedback=filter==='due'?'No puzzles are due for spaced repetition.':'No unseen puzzles remain in this category. Choose another theme or spaced repetition.';render();return}startPuzzle(i)}

function timerLabel(){let n=Math.max(0,Math.ceil((challengeEnd-Date.now())/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function stopChallenge(){challengeActive=false;clearInterval(puzzleTimer);puzzleTimer=null;puzzleMode='adaptive';puzzleFeedback='Timed session complete: '+challengeSolved+' solved.';if(page==='puzzles')render()}
function startChallenge(){clearInterval(puzzleTimer);challengeActive=true;puzzleMode='timed';challengeEnd=Date.now()+180000;challengeSolved=0;choosePuzzle('all');if(!challengeActive)return;puzzleTimer=setInterval(()=>{if(Date.now()>=challengeEnd){stopChallenge();return}const t=$('#challengeTimer');if(t)t.textContent=timerLabel()},1000)}

let lessonRedo=[];

let recallSlips=0,guidedMessage='',hintLevel=0,checkAnswer=null,recalling=false;
function recallReplyDue(){
 return recalling && lessonIdx>=0 && lessonStep<lessons[lessonIdx].steps.length &&
  lessonGame.turn()!==(lessons[lessonIdx].side==='White'?'w':'b');
}
function scheduleRecallReply(){
 if(!recallReplyDue())return;
 const game=lessonGame,index=lessonIdx,step=lessonStep;
 const reply=()=>{
  if(lessonGame!==game||lessonIdx!==index||lessonStep!==step||!recallReplyDue())return;
  const [san,why]=lessons[index].steps[step];
  game.move(san);lessonStep++;selected=null;
  lessonFeedback+=' '+why;
  if(lessonStep===lessons[index].steps.length)finishRecall();
  if(page==='lessons')render();
 };
 // Give the first piece time to land before rendering the opponent's move.
 if(motionEnabled&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)setTimeout(reply,340);
 else reply();
}
function startRecall(){
 startLesson(lessonIdx);
 recalling=true;
 const first=lessons[lessonIdx];
 lessonFeedback='Play '+first.side+'’s moves from memory. I’ll answer for the other side.';
 render();scheduleRecallReply();
}
const completedLessons=read('openingChecks',{});


function openingHint(){
 const lesson=lessons[lessonIdx],history=lessonGame.history();
 const onLine=history.every((san,i)=>san===lesson.steps[i]?.[0]);
 const step=onLine&&lesson.steps[history.length];
 let message;
 if(!step)message=lessonGame.isGameOver()?'This game has ended. Review the last move or restart the opening.':onLine?'You have reached the end of this line. Try the plan check or practise against the engine.':'You have left the taught line. Check for threats against your king and undefended pieces before choosing your move.';
 else{
  const move=lessonGame.moves({verbose:true}).find(m=>m.san===step[0]);
  hintLevel++;
  if(recalling)recallSlips++;message=hintLevel===1?(lesson.nudges?.[history.length]||step[1]):hintLevel===2?'Look at the '+pieceName[move.piece]+' on ['+move.from+'].':'Play the '+pieceName[move.piece]+' from ['+move.from+'] to ['+move.to+'].';
 }
 if(lessonMode==='engine')openingFeedback=message;
 else{lessonFeedback=message;if(!recalling)guidedMessage=message}
 render();
}
















const lessonPath=read('lessonPath',{});
function rememberLesson(){
 if(lessonMode!=='guided'||recalling||lessonIdx<0)return;
 lessonPath.last=lessons[lessonIdx].name;
 lessonPath[lessonPath.last]=lessonStep;
 save('lessonPath',lessonPath);
}
function continueCourse(i){
 const saved=Number(lessonPath[lessons[i].name])||0;
 startLesson(i);
 const limit=Math.min(Math.max(0,saved),lessons[i].steps.length);
 for(const [san] of lessons[i].steps.slice(0,limit))lessonGame.move(san);
 lessonStep=lessonGame.history().length;
 rememberLesson();
 render();
}

function startLesson(i){recallSlips=0;guidedMessage='';recalling=false;hintLevel=0;checkAnswer=null;lessonRedo=[];lessonIdx=i;lessonStep=0;lessonGame=new Chess();lessonMode='guided';lessonFeedback='';openingFeedback='';selected=null;page='lessons';render()}
function openingStart(fromPosition=false){recalling=false;hintLevel=0;lessonRedo=[];lessonMode='engine';if(!fromPosition)lessonGame=new Chess();lessonStep=0;selected=null;openingFeedback='Play the opening as '+lessons[lessonIdx].side+'.';render();openingReply()}
async function openingReply(){if(autoRunning){stop=true;while(autoRunning)await new Promise(r=>setTimeout(r,100))}const c=lessonGame,l=lessons[lessonIdx];if(lessonMode!=='engine'||!l||c.isGameOver()||c.turn()===(l.side==='White'?'w':'b'))return;if(busy){openingFeedback='Engine is reviewing another game. Stop the review, then tap Engine reply.';render();return}busy=true;openingThinking=true;render();try{let hist=c.history(),book=l.steps[hist.length];if(book&&hist.every((m,i)=>m===l.steps[i]?.[0])){c.move(book[0]);openingFeedback=book[1]}else{let e=await evalFen(c.fen(),null,9);if(e.best&&lessonGame===c&&lessonMode==='engine'){let m=moveU(c,e.best);openingFeedback='Engine played '+m.san+'. '+(c.isCheckmate()?'Checkmate.':'Look for your next developing move.')}}}catch(e){openingFeedback=e.message}finally{openingThinking=false;busy=false;if(lessonGame===c&&page==='lessons')render();finishQueuedReview()}}
function taughtMove(){
 if(lessonMode!=='guided'||recalling)return null;
 const step=lessons[lessonIdx].steps[lessonStep];
 return step?lessonGame.moves({verbose:true}).find(move=>move.san===step[0]):null;
}
function moveInstruction(move){
 const colour=move.color==='w'?'White':'Black';
 return (colour===lessons[lessonIdx].side?'Play the '+pieceName[move.piece]+' from ['+move.from+'] to ['+move.to+']. ':'')+lessons[lessonIdx].steps[lessonStep][1];
}





function on(sel,fn){document.querySelectorAll(sel).forEach(el=>el.onclick=fn)}
function listen(sel,type,fn){const el=$(sel);if(el)el['on'+type]=fn}
const expandedFolds=new Set();
function bind(){
 on('[data-practice-promotion]',e=>choosePracticePromotion(e.currentTarget.dataset.practicePromotion));
 on('[data-cancel-promotion]',()=>{pendingPromotion=null;if(variation)variation.promotion=null;render()});
 bindScreens();
 on('[data-account-menu]',()=>showAccounts());
 on('[data-paste-game]',showPasteGame);
 on('[data-practise-game]',e=>{const g=games.find(g=>gameKey(g)===e.currentTarget.dataset.practiseGame);if(!g)return;const n=practiceMoment(g);loadGame(g);if(n&&n<=moves.length){ply=n;retryCurrent()}scrollPageTop()});
 on('#pawnVoice',()=>{voiceCoachEnabled=!voiceCoachEnabled;save('voiceCoachEnabled',voiceCoachEnabled);render();if(voiceCoachEnabled)speakReviewNote();else stopPawnVoice()});
 on('[data-retry-here]',retryCurrent);
 on('#finishReview',()=>{bookmarkReview(true);reviewDetailsOpen=true;render();scrollPageTop()});
 listen('#periodSelect','change',e=>setDashboardRange(e.target.value));
 on('#enterTactics',()=>{puzzleLobby=false;if(puzzleGame&&!puzzleDone)render();else choosePuzzle('all')});
 on('#lobbyDue',()=>choosePuzzle('due'));on('#lobbyPersonal',()=>choosePuzzle('personal'));on('#lobbyTimed',startChallenge);


 on('#retrySolution',()=>startPuzzle(puzzleIdx,true));
 on('#walkSolution',()=>{replayStep=0;render()});
 on('#walkBack',()=>{replayStep=Math.max(0,replayStep-1);render()});
 on('#walkNext',()=>{replayStep=Math.min(puzzles[puzzleIdx].line.length,replayStep+1);render()});


 on('[data-answer]',e=>{checkAnswer=Number(e.currentTarget.dataset.answer);if(checkAnswer===lessons[lessonIdx].check.correct){completedLessons[lessons[lessonIdx].name]=true;save('openingChecks',completedLessons)}render()});
 listen('#performanceSort','change',e=>{performanceSort=e.target.value;performanceLimit=20;render()});on('#morePerformance',()=>{performanceLimit+=20;render()});
on('[data-cloud-sync]',cloudNow);on('[data-nav]',e=>{page=e.currentTarget.dataset.nav;variation=null;reviewDetailsOpen=false;selected=null;if(page!=='puzzles'&&challengeActive)stopChallenge();if(page==='puzzles'&&challengeActive)stopChallenge();if(page==='puzzles')puzzleLobby=true;render();scrollPageTop();scheduleAuto()});on('[data-tab]',e=>{tab=e.currentTarget.dataset.tab;render()});on('#importBtn',doImport);on('#syncNow,[data-chess-sync]',()=>requestAutoSync(true));on('#autoStatsToggle',()=>{if(autoPaused||autoFailed){autoPaused=false;autoFailed=false;autoSkipped.clear();autoMessage='Resuming analysis…';scheduleAuto()}else{autoPaused=true;if(autoRunning)stop=true;autoMessage='Automatic analysis paused'}autoStatus()});listen('#autoSyncSetting','change',e=>{autoSyncEnabled=e.target.checked;save('autoSyncEnabled',autoSyncEnabled);if(autoSyncEnabled)requestAutoSync();else{syncRequested=false;clearTimeout(chessTimer);chessTimer=null;autoStatus()}});listen('#autoStatsSetting','change',e=>{autoStatsEnabled=e.target.checked;save('autoStatsEnabled',autoStatsEnabled);if(autoStatsEnabled){autoPaused=false;autoFailed=false;scheduleAuto()}else{if(autoRunning)stop=true;autoMessage='Automatic analysis disabled'}});const stopReview=()=>{queuedAutoGame=null;if(autoRunning)autoPaused=true;stop=true;reviewStatus='Stopping after current move…';updateStatus()};on('#stopBtn',stopReview);on('[data-stop-review]',stopReview);on('[data-ply]',e=>{jumpMove(+e.currentTarget.dataset.ply)});on('#exploreBoard,#explorePosition',()=>startVariation());on('#exploreInstead,#variationInstead',()=>startVariation(true));on('#exitVariation,#exitVariationTop',exitVariation);on('#varReset',variationReset);on('#varBack',variationBack);on('#varForward',()=>variationForward());on('#varEnd',()=>variationForward(true));on('#variationBest',variationPlayBest);on('[data-var-promotion]',e=>variationPromote(e.currentTarget.dataset.varPromotion));on('#variationRefresh',()=>requestVariation(true));on('#openReviewDetails',()=>{reviewDetailsOpen=true;render();scrollPageTop()});on('#closeReviewDetails',()=>{reviewDetailsOpen=false;render();scrollPageTop()});on('#flip',()=>{flip=!flip;render()});on('#reviewBtn',()=>runReview());on('[data-start-review]',()=>runReview());on('#posBtn',()=>{reviewDetailsOpen=false;analyzePosition(24)});on('[data-deep-review]',()=>runReview(false,20));on('#batchBtn',()=>runReview(true));on('[data-game]',openGame);listen('#search','input',e=>{searchTerm=e.target.value;gameLimit=60;const at=e.target.selectionStart;render();const box=$('#search');box?.focus();box?.setSelectionRange(at,at)});listen('#mode','change',e=>{mode=e.target.value;gameLimit=60;render()});on('[data-puzzle]',e=>startPuzzle(+e.currentTarget.dataset.puzzle));on('#nextPuzzle',()=>choosePuzzle());on('#hint',puzzleHint);on('#solution',()=>{let p=puzzles[puzzleIdx];if(!puzzleDone){try{for(let m of p.line.slice(puzzleStep))moveU(puzzleGame,m)}catch{}saveTrainingEvent({reset:true,grade:puzzleFailed?null:false});puzzleFailed=true;puzzleDone=true;puzzleRevealed=true;puzzleFeedback=revealedLine(p);puzzleBad=false}render()});on('#backLessons',()=>{lessonIdx=-1;render()});on('#lessonReset',()=>lessonMode==='engine'?openingStart():recalling?startRecall():startLesson(lessonIdx));on('#lessonHint',openingHint);on('#lessonPrev',lessonBack);on('#lessonNext',lessonForward);on('#retryMove',retryCurrent);on('#exitRetry',()=>jumpMove(practiceStartPly));on('#revealRetry',()=>{if(practiceFinished)return;let e=currentReview()[practiceStartPly];moveU(practiceGame,e.best.best);practiceFinished=true;practiceReply=describe(positions[practiceStartPly-1],e.best.best,e.best.pv);render()});on('#prevError',()=>jumpGraded(-1));on('#nextError',()=>jumpGraded(1));on('#nextGreat',()=>jumpGraded(1,true));listen('#sheet #toggleArrows','change',setArrows);listen('#app #toggleArrows','change',setArrows);on('#momentumSeek',e=>{let rect=e.currentTarget.getBoundingClientRect();jumpMove(Math.max(1,Math.round((e.clientX-rect.left)/rect.width*moves.length)))});on('#personalTrain,#quickPersonalTrain',()=>choosePuzzle('personal'));on('#profilePuzzles',()=>choosePuzzle('all'));on('[data-range]',e=>setDashboardRange(e.currentTarget.dataset.range));listen('#rangeFrom','change',e=>{rangeDraftFrom=e.target.value});listen('#rangeTo','change',e=>{rangeDraftTo=e.target.value});on('#applyRange',()=>{rangeDraftFrom=$('#rangeFrom')?.value??rangeDraftFrom;rangeDraftTo=$('#rangeTo')?.value??rangeDraftTo;applyDashboardRange()});on('#moreGames',()=>{gameLimit+=60;render()});on('#adaptiveMode',()=>{if(challengeActive)stopChallenge();choosePuzzle('all')});on('#timedMode',()=>challengeActive?stopChallenge():startChallenge());on('#resumeGuided',()=>continueCourse(lessonIdx));on('#engineReply',()=>{lessonRedo=[];openingReply()});listen('#soundToggle','change',e=>{soundEnabled=e.target.checked;save('soundEnabled',soundEnabled);feedbackMotion()});listen('#hapticToggle','change',e=>{hapticEnabled=e.target.checked;save('hapticEnabled',hapticEnabled);feedbackMotion()});on('#practiceMistake',()=>{let entry=currentReview()[ply];if(!entry?.best?.best)return;puzzles.push({source:'your game',themes:['personal'],title:'Your game · move '+Math.ceil(ply/2),fen:positions[ply-1],line:[entry.best.best],hint:'Consider the engine’s best alternative.',why:describe(positions[ply-1],entry.best.best,entry.best.pv)});save('mistakePuzzles',puzzles.filter(p=>p.title.startsWith('Your game')));startPuzzle(puzzles.length-1)});listen('#autoReviewToggle','change',e=>{autoReviewEnabled=e.target.checked;if(!autoReviewEnabled)queuedAutoGame=null;save('autoReviewEnabled',autoReviewEnabled)});listen('#motionToggle','change',e=>{motionEnabled=e.target.checked;save('motionEnabled',motionEnabled)});listen('#depth','change',e=>{depth=+e.target.value;save('depth',depth)});on('#export',()=>{const blob=new Blob([JSON.stringify({games,reviews,stats,username,depth,puzzleRating,puzzleProgress,trainingRecords,mistakePuzzles:puzzles.filter(p=>p.title.startsWith('Your game')),motionEnabled,autoReviewEnabled,soundEnabled,hapticEnabled,lessonProgress,lessonPath,openingChecks:completedLessons,reviewBookmarks})],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='knightsight-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});listen('#restore','change',async e=>{try{if(autoRunning){stop=true;while(autoRunning)await new Promise(r=>setTimeout(r,100))}if(busy||autoSyncing)throw Error('Wait for the current analysis or sync to finish.');let d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.games)||!d.reviews||!d.stats)throw Error('Invalid backup');if(d.username)username=d.username; // preview only: any backup replaces the sample library
games=d.games;reviews=d.reviews;stats=d.stats;trainingRecords={};for(const o of [lessonProgress,lessonPath,completedLessons,reviewBookmarks])for(const k in o)delete o[k];depth=d.depth||11;const restored=d.trainingRecords||(legacyRecord(d.stats,d.puzzleRating,d.puzzleProgress)?{legacy:legacyRecord(d.stats,d.puzzleRating,d.puzzleProgress)}:{});trainingRecords=mergeTraining(trainingRecords,restored);for(const id of Object.keys(trainingRecords))persistTraining(id);refreshTraining();if(Array.isArray(d.mistakePuzzles)){save('mistakePuzzles',d.mistakePuzzles);puzzles.push(...d.mistakePuzzles.filter(p=>!puzzles.some(q=>q.fen===p.fen)))}if(storageReady)await restoreDatabase(games,reviews);else{save('games',games);save('reviews',reviews)}for(let [k,v] of Object.entries({stats,username,depth,puzzleRating,puzzleProgress}))save(k,v);for(const [k,mine] of [['lessonProgress',lessonProgress],['lessonPath',lessonPath],['openingChecks',completedLessons],['reviewBookmarks',reviewBookmarks]])if(d[k]&&typeof d[k]==='object'){Object.assign(mine,{...d[k],...mine});save(k,mine)}profileCache=null;weakThemes=null;autoRemaining=pendingReviews(games,reviews,username).length;render();toast('Backup restored');cloudSchedule();requestAutoSync()}catch(e){toast(e.message)}});on('#clear',async()=>{if(confirm('Clear this device’s cache? Synced games, reviews and puzzle progress will restore next time you open KnightSight.')){if(autoRunning){stop=true;while(autoRunning)await new Promise(r=>setTimeout(r,100))}if(busy||autoSyncing){toast('Wait for the review or sync to finish');return}if(!await cloudNow()||cloud.hasPending('training')){toast('Sync first, so nothing is lost. Nothing was cleared.');return}await clearDatabase();['trainingRecords','games','reviews','stats','username','depth','puzzleRating','puzzleProgress','batchResume','syncHistory','cloudIndex'].forEach(k=>localStorage.removeItem(account.localKey(k)));location.reload()}})}
function lessonBack(){hintLevel=0;checkAnswer=null;if(!lessonGame||recallReplyDue()||openingThinking||!lessonGame.history().length||recalling&&lessons[lessonIdx].side==='Black'&&lessonStep===1)return;guidedMessage='';const m=lessonGame.undo();if(recalling&&lessonGame.history().length&&lessonGame.turn()!==(lessons[lessonIdx].side==='White'?'w':'b'))lessonGame.undo();selected=null;if(lessonMode==='engine'){lessonRedo.unshift(m.san);openingFeedback='Rewound to '+(lessonGame.history().at(-1)||'the starting position')+'. Replay next or play a different move.'}else{lessonStep=lessonGame.history().length;rememberLesson();lessonFeedback=lessonStep?lessons[lessonIdx].steps[lessonStep-1][1]:'Starting position. Play the first move when ready.'}render()}
function lessonForward(){if(openingThinking)return;if(lessonMode==='guided'){lessonAdvance();return}if(!lessonRedo.length)return;const san=lessonRedo.shift();try{lessonGame.move(san);openingFeedback='Replayed '+san+'. '+(lessonRedo.length?'Continue through the saved moves.':'You are at the latest position.')}catch{lessonRedo=[];openingFeedback='This move no longer fits the position.'}selected=null;render()}
function lessonAdvance(){
 if(recallReplyDue())return;
 hintLevel=0;checkAnswer=null;
 const l=lessons[lessonIdx],step=l.steps[lessonStep];
 if(!step)return;
 guidedMessage='';lessonGame.move(step[0]);lessonStep++;selected=null;
 lessonFeedback=step[1]+(lessonStep===l.steps.length?'':'');
 if(recalling&&lessonStep===l.steps.length)finishRecall();
 rememberLesson();render();scheduleRecallReply();
}
function squareTap(sq,promotion){if(page==='lessons'&&recallReplyDue())return;let c=page==='review'?(variation?.game||practiceGame):page==='puzzles'?puzzleGame:lessonGame;if(!c||page==='puzzles'&&(puzzleDone||puzzleWaiting)||page==='review'&&!variation&&practiceFinished||page==='lessons'&&lessonMode==='engine'&&(openingThinking||c.turn()!==(lessons[lessonIdx].side==='White'?'w':'b')))return;let p=c.get(sq);if(p&&p.color===c.turn()){pendingPromotion=null;if(page==='review'&&variation)variation.promotion=null;selected=sq;render();return}if(!selected)return;let from=selected;selected=null;if(!promotion&&(page==='review'||page==='puzzles')&&c.get(from)?.type==='p'&&/[18]$/.test(sq)&&c.moves({square:from,verbose:true}).some(m=>m.to===sq&&m.promotion)){
 if(page==='review'&&variation)variation.promotion={from,to:sq};
 else pendingPromotion={board:c,fen:c.fen(),from,to:sq};
 render();return
}
let m;try{m=c.move({from,to:sq,promotion:promotion||'q'})}catch{render();return}
if(page==='review'&&variation){variationChanged(true);return}
if(page==='review'){const e=currentReview()[practiceStartPly];if(U(m)===e?.best?.best||c.isCheckmate()){practiceFinished=true;practiceReply='Correct! '+describe(m.before,U(m),e.best.pv);feedbackMotion()}else{c.undo();practiceReply=m.san+' isn’t it. There’s something stronger.';feedbackMotion(false)}render();if(!practiceFinished)showRejectedMove(m);return}
if(page==='lessons'){if(lessonMode==='engine'){hintLevel=0;lessonRedo=[];const l=lessons[lessonIdx],history=c.history(),expected=history.slice(0,-1).every((san,i)=>san===l.steps[i]?.[0])?l.steps[history.length-1]:null;openingFeedback=expected?.[0]===m.san?expected[1]:'You tried '+m.san+'. The engine will respond.';render();if(!c.isGameOver())openingReply();return}const step=lessons[lessonIdx].steps[lessonStep];
 c.undo();
 if(!step)return;
 if(m.san===step[0])lessonAdvance();
 else{
  if(recalling){recallSlips++;lessonFeedback=m.san+' is legal. Try the move you learned here, or tap Hint for a clue.'}
  else guidedMessage=step[2]?.[m.san]||('You tried '+m.san+'. '+moveInstruction(taughtMove()));
  render();showRejectedMove(m);
 }
 return}
tick(m.captured?'take':'move');let puzzle=puzzles[puzzleIdx],event={attempt:true};if(U(m)===puzzle.line[puzzleStep]||c.isCheckmate()){puzzleStep++;if(puzzleStep>=puzzle.line.length||c.isCheckmate()){puzzleDone=true;puzzleFeedback='Correct! '+(puzzle.source==='Lichess CC0'?solvedLine(m,puzzle):puzzle.why);puzzleBad=false;event.solved=true;dailyCount(1);if(!puzzleFailed){event.grade=true;if(puzzleHints)event.hints=puzzleHints;}if(challengeActive&&!unratedRetry)challengeSolved++;feedbackMotion()}else{moveHintLevel=0;puzzleWaiting=true;puzzleFeedback='Good. Now find the next move.';puzzleBad=false;setTimeout(()=>{if(puzzleGame!==c)return;try{moveU(c,puzzle.line[puzzleStep++])}catch{}puzzleWaiting=false;if(page==='puzzles')render()},260)}}else{c.undo();puzzleFeedback=m.san+' isn’t it. Look for something stronger.';puzzleBad=true;event.reset=true;if(!puzzleFailed){puzzleFailed=true;event.grade=false}feedbackMotion(false)}saveTrainingEvent(event);render();if(event.reset)showRejectedMove(m)}
function showRejectedMove(move){rejectedMotion(globalThis.document?.querySelector?.('.board'),move,motionEnabled)}
function nav(){const active=page==='review'?'games':page;return `<nav aria-label="Main">${['dashboard','games','puzzles','lessons','stats'].map(k=>`<button data-nav="${k}" ${active===k?'aria-current="page"':''}>${ic[k]}${labels[k]}</button>`).join('')}</nav>`}
function accountButton(){const label=username||'Connect';return `<button class="acct" data-account-menu aria-haspopup="dialog" aria-label="${esc(label)}, switch Chess.com account"><span>${esc(label)}</span>${ic.down}</button>`}
const settingsButton=()=>`<button class="icon" data-nav="settings" aria-label="Settings">${ic.gear}</button>`;
const moreButton=kind=>`<button class="icon" data-sheet="${kind}" aria-haspopup="dialog" aria-label="More">${ic.more}</button>`;
function gradeBadge(label,showName=false){if(!GRADES[label])return '';return `<span class="grade-badge" data-grade="${label}" title="${esc(label)}">${gradeIcon(label)}</span>${showName?`<b>${esc(label)}</b>`:''}`}
const sideName=()=>gamePerspective(current).side,sideCode=()=>sideName()[0]?.toLowerCase()||null;

/* ---------- board ---------- */
let boardEnd=null,boardMarks=new Map();
function renderBoard(c,flipped=false,interactive=false,last=null,evaluation=null,grade=null,teachingMove=null,arrows=null){
 const mate=c.isCheckmate(),check=c.isCheck(),outcome=page==='puzzles'&&puzzleDone&&replayStep===null?(puzzleRevealed?'revealed':'solved'):page==='lessons'&&lessonIdx>=0&&lessonStep>=lessons[lessonIdx].steps.length?'lesson':'';
 const boardKey=page==='review'?'review:'+gameKey(current)+(practiceGame?':practice':variation?':variation:'+variation.anchor:''):page==='puzzles'?'puzzle:'+puzzleIdx:'lesson:'+lessonIdx;
 let targets=[];if(interactive&&selected){try{targets=c.moves({square:selected,verbose:true}).map(m=>m.to)}catch{}}
 const classes=new Map();for(const f of 'abcdefgh')for(let r=1;r<=8;r++){const sq=f+r,p=c.get(sq),king=p?.type==='k';
  classes.set(sq,['sq',(f.charCodeAt(0)-97+r)%2?'dark':'light',teachingMove?.from===sq&&'teach-from',teachingMove?.to===sq&&'teach-to',sq===selected&&'selected',last&&(last.from===sq||last.to===sq)&&'last',targets.includes(sq)&&'target',targets.includes(sq)&&p&&'capture',check&&king&&p.color===c.turn()&&'king-check',mate&&king&&p.color===c.turn()&&'king-mated',mate&&king&&p.color!==c.turn()&&'winner-king',boardMarks.get(sq)].filter(Boolean).join(' '))}
 boardView={fen:c.fen(),flipped,interactive,motion:motionEnabled,classes,badge:grade&&last?{sq:last.to,html:gradeBadge(grade)}:null,
  tap:squareTap,legal:sq=>interactive&&c.get(sq)?.color===c.turn()?c.moves({square:sq,verbose:true}).map(m=>m.to):[],
  move:(from,to)=>{squareTap(from);if(selected===from)squareTap(to)}};
 const winner=c.turn()==='w'?'Black':'White';boardEnd=mate?'Checkmate. '+winner+' wins.':c.isStalemate()?'Stalemate. It’s a draw.':c.isDraw()?'It’s a draw.':'';
 const paths=arrows||(teachingMove?[{u:U(teachingMove),kind:'best'}]:[]);
 return `<div class="boardwrap"><div class="board" data-board-key="${esc(boardKey)}" data-fen="${esc(c.fen())}" data-flipped="${flipped}" data-mate="${mate}" data-outcome="${outcome}" role="group" aria-label="Chess board">${boardArrows(flipped,paths)}</div>${promotionPicker(c)}</div>`}
function promotionPicker(board){
 const v=variation?.promotion&&variation.game===board,p=pendingPromotion&&pendingPromotion.board===board&&pendingPromotion.fen===board.fen();if(!v&&!p)return '';
 return `<div class="promo" role="dialog" aria-label="Promote your pawn to"><span>Promote to</span><div>${Object.entries(promotionNames).map(([k,name])=>`<button ${v?'data-var-promotion':'data-practice-promotion'}="${k}"><img src="pieces/${board.turn()}${k}.png" alt="">${name}</button>`).join('')}</div><button data-cancel-promotion>Cancel</button></div>`}
function evalRow(score,status=''){
 const v=Number(score)||0,mate=Math.abs(v)>=9000,moves_=Math.round((10000-Math.abs(v))/50),text=mate?(moves_<=0?'#':(v<0?'−':'')+'M'+moves_):(v>0?'+':v<0?'−':'')+(Math.abs(v)/100).toFixed(1);
 return `<div class="evalrow">${status?`<span class="mut evalnote" role="status">${esc(status)}</span>`:''}<div class="evalbar" role="img" aria-label="Evaluation ${text}, plus is good for White"><i style="transform:scaleX(${(.5+.47*Math.tanh(v/380)).toFixed(3)})"></i></div><span style="min-width:44px;text-align:right">${text}</span></div>`}

/* ---------- home ---------- */
let statsLibrary=null;
const statsLib=()=>statsLibrary=library({games,reviews,username});
const dueCount=()=>Object.values(puzzleProgress).filter(x=>x.due<=Date.now()).length;
const heroCache=new Map();
function gamePicture(key,ply){const id=key+'|'+ply;if(!heroCache.has(id)){const g=games.find(g=>gameKey(g)===key),n=ply||Math.min(24,fastPlies(g)||1);heroCache.set(id,g&&momentOf(g,n)?.fen||new Chess().fen())}return heroCache.get(id)}
const lessonLevel=name=>{const p=lessonProgress[name];return p?.recalled?3:p?.own?2:p?.learned?1:0};
function openLessonInfo(){const l=lessons.find(l=>lessonProgress[l.name]?.stage>0);return l&&{name:l.name,step:lessonProgress[l.name].stage+1,total:l.stages.length}}
const sameDay=t=>!!t&&localDay(t)===localDay();
function dailyCount(add=0){let d=read('today',null);if(d?.day!==localDay())d={day:localDay(),puzzles:0};if(add){d.puzzles+=add;save('today',d)}return d.puzzles}
function syncRow(){return username?`<div class="sync"><span role="status" data-chess-status>${esc(shortSync())}</span><button class="icon" data-chess-sync aria-label="Check Chess.com for new games" ${autoSyncing||loading?'disabled':''}>${ic.refresh}</button></div>`:''}
const homeAction=lib=>nextAction(lib,{attempted:id=>!!stats.seen?.[id],duePuzzles:dueCount(),lesson:openLessonInfo(),bookmarks:reviewBookmarks});
function heroCard(lib,a){
 let pic='',attr='id="enterTactics"',mood='think';
 if(a.kind==='mistake'){const flipped=a.side==='Black',low=[a.from,a.to].some(s=>flipped?+s[1]>5:+s[1]<4);pic=`<div class="crop${low?' low':''}">${picture(a.fen,{flipped,arrow:[a.from,a.to,'threat']})}</div>`;attr=`data-fix="${esc(a.key)}" data-fix-ply="${a.ply}"`;mood='oh'}
 else if(a.key){const g=lib.byKey.get(a.key);pic=`<div class="crop">${picture(gamePicture(a.key,a.ply||0),{flipped:gamePerspective(g).side==='Black'})}</div>`;attr=`data-game="${esc(a.key)}"`;mood='calm'}
 else if(a.kind==='lesson')attr=`data-learn="${lessons.findIndex(l=>l.name===a.lesson.name)}"`;
 else if(a.kind==='puzzles')attr='id="lobbyDue"';
 return `<section class="hero"><div class="say">${PAWN(mood)}<div><h2>${esc(a.title)}</h2><p class="mut">${esc(a.text)}</p></div></div>${pic}<div class="cta">${btn(esc(a.label),attr,'go')}</div></section>`}
function dashboardPage(){
 const head=top(MARK+'<h1>KnightSight</h1>',accountButton()+settingsButton());
 if(!username&&!games.length)return `${head}<main class="scroll"><div class="empty">${PAWN('happy')}<h2>Learn from your own games</h2><p>Add your Chess.com name and your finished games appear here, ready to review.</p>${btn('Connect Chess.com','data-account-menu','go')}${btn('Paste a game','data-paste-game')}</div><section>${task('c','wr','Puzzles','Around rating '+puzzleRating,'data-nav="puzzles"')}${task('b','bp','Openings','Six short lessons','data-nav="lessons"')}</section></main>${nav()}`;
 const lib=statsLib(),type=mainType(lib),s=statsFor(lib,{type,range:{kind:'90'}}),all=type==='all'?null:statsFor(lib,{type}),now=all?.rating.now,series=(s.rating.series||[]).map(p=>p.v),change=s.rating.change;
 const rows=gameList(lib).slice(0,4),reviewed=Object.values(reviewBookmarks).some(b=>b.finished&&sameDay(b.updated)),learned=Object.values(lessonProgress).some(p=>sameDay(p.learned)||sameDay(p.recalled)),solved=dailyCount(),next=lessons.findIndex(l=>lessonProgress[l.name]?.stage>0),course=next>=0?next:Math.max(0,lessons.findIndex(l=>lessonLevel(l.name)<3)),L=lessons[course],done=[reviewed,learned,solved>=5],end=ok=>`<span class="end ${ok?'done':''}">${ok?gradeIcon('Best'):''}</span>`,g=rows[0];
 const main=homeAction(lib),unread=gameList(lib).find(r=>{const b=reviewBookmarks[r.key];return r.key!==main.key&&b?.ply&&!b.finished});
 return `${head}<main class="scroll">${heroCard(lib,main)}${syncRow()}
 ${now?`<button class="ratecard" data-nav="stats"><span><span class="cap">${esc(cap(type))} rating</span><strong>${now}</strong>${series.length>1?`<span class="${change>=0?'up':'down'}">${change>=0?'+':'−'}${Math.abs(change)} in 90 days</span>`:''}</span><svg viewBox="0 0 160 64" preserveAspectRatio="none" aria-hidden="true"><path d="${spark(series)}" fill="none" stroke="var(--line)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></button>`:''}
 <section><div class="rowh"><h2>Today</h2><span class="mut">${done.filter(Boolean).length} of 3 done</span></div>
 ${g?task('a','bn','Review a game',`${g.resultWord||'Played'} against ${esc(g.opponent||g.black)}`,`data-game="${esc(g.key)}"`,end(reviewed)):task('a','bn','Add a game','Paste one from Chess.com','data-paste-game',end(false))}
 ${task(TILES[course][1],TILES[course][0],esc(L.name),L.side==='White'?'You play White':'You play Black',`data-learn="${course}"`,end(learned))}
 ${task('c','wr','Five puzzles',solved?`${Math.min(5,solved)} of 5 solved`:'Around rating '+puzzleRating,'data-nav="puzzles"',end(solved>=5))}</section>
 ${rows.length?`<section><div class="rowh"><h2>Latest games</h2><button class="link" data-nav="games">All games</button></div>${rows.map(gameRow).join('')}<button class="link" data-paste-game>Paste a game</button></section>`:''}${unread?`<button class="task resume" data-game="${esc(unread.key)}"><span class="tile num">${ic.next}</span><span><b>Carry on against ${esc(unread.opponent)}</b><p>You stopped at move ${Math.ceil(reviewBookmarks[unread.key].ply/2)}</p></span></button>`:''}</main>${nav()}`}
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const TILES=[['wb','a'],['wb','b'],['wq','d'],['bp','e'],['bp','c'],['bk','f']];

/* ---------- games ---------- */
function gameRow(r){const mine=!!r.side,g=statsLibrary?.byKey.get(r.key)||{};return `<button class="task game" data-game="${esc(r.key)}"><span class="res ${r.result||''}" aria-label="${esc(r.resultWord)}">${r.result||'–'}</span><span><b>${mine?`${esc(r.opponent)} <small>${r.opponentRating||''}</small>`:`${esc(r.white)} v ${esc(r.black)}`}</b><p>${esc(r.opening==='Unknown opening'?(r.type||''):r.opening)}</p></span><span class="gr"><b>${r.accuracy!=null?Math.round(r.accuracy)+'%':'–'}</b><small>${when(r.time)||esc(g.date||'')}</small></span></button>`}
function importCard(){return `<div class="ex"><div class="seg" role="group" aria-label="Import from">${[['user','Username'],['link','Game link'],['pgn','PGN']].map(([k,l])=>`<button data-tab="${k}" aria-pressed="${tab===k}">${l}</button>`).join('')}</div>
 ${tab==='pgn'?'<label class="field">PGN<textarea id="importValue" rows="5" placeholder="Paste a complete PGN" autocapitalize="none" spellcheck="false"></textarea></label>':`<label class="field">${tab==='user'?'Chess.com username':'Game link'}<input id="importValue" placeholder="${tab==='user'?'Username':'https://www.chess.com/game/live/…'}" value="${tab==='user'?esc(username):''}" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`}
 ${tab==='link'?`<label class="field">Either player’s username<input id="linkUser" value="${esc(username)}" autocapitalize="none" autocomplete="off" spellcheck="false"></label>`:''}
 <div class="rowb">${btn(loading?'Importing…':tab==='user'?'Import all games':'Import game','id="importBtn" '+(loading?'disabled':''),'go')}${loading?btn('Stop','id="stopBtn"'):''}</div><p id="importStatus" class="mut" role="status">${esc(importStatus||'Finished public games only. No Chess.com login needed.')}</p></div>`}
function cloudPanel(){return `<section class="panel job"><div><span role="status"><b>Cloud library</b><span class="mut" data-cloud-status>${esc(cloudMessage)}</span></span>${btn('Sync now','data-cloud-sync '+(cloudBusy?'disabled':''))}</div><p class="mut small">Games, reviews and puzzle progress follow your ChatGPT account. This phone keeps a copy for offline use.</p></section>`}
function autoPanel(){if(!username||!autoStatsEnabled||!autoRemaining)return '';const total=Math.max(autoRemaining,gameList(statsLib()).length);return `<section class="panel job"><div><span><b>Reviewing your games</b><span class="mut"><span id="autoStatsStatus" role="status">${esc(autoMessage||'Getting ready')}</span></span></span>${btn(autoPaused||autoFailed?'Resume':'Pause','id="autoStatsToggle"')}</div><div class="prog"><i style="transform:scaleX(${((total-autoRemaining)/total).toFixed(3)})"></i></div><p class="mut small"><span data-auto-count>${autoRemaining} pending</span>, newest first</p></section>`}
function gamePage(){
 const lib=statsLib(),own=new Set(games.filter(g=>account.scope||!username||belongsTo(g,username)||g.type==='Imported PGN'||!Object.keys(syncHistory).some(name=>belongsTo(g,name))).map(gameKey)),q=searchTerm.trim().toLowerCase();
 const allRows=gameList(lib),have=new Set(allRows.map(r=>r.key)),others=games.filter(g=>!have.has(gameKey(g))).map(g=>gameSummary(g,reviews[gameKey(g)],username)),library_=[...allRows,...others].filter(r=>own.has(r.key)).sort((a,b)=>(b.time||0)-(a.time||0));
 const list=library_.filter(r=>(mode==='all'||r.type===mode)&&(resultFilter==='all'||r.result===resultFilter)&&(!q||`${r.white} ${r.black} ${r.opening} ${r.date||''} ${r.type||''}`.toLowerCase().includes(q)));
 const formats=[...new Set(['blitz','rapid','bullet','daily',...library_.map(r=>r.type).filter(Boolean)])];
 return `${top('<h1>Games</h1>',`<button class="pill" style="min-height:44px" data-paste-game>Paste a game</button>`)}<main class="scroll">
 ${library_.length?`<div class="filters"><input id="search" type="search" placeholder="Search player, opening or date" aria-label="Search games" value="${esc(searchTerm)}"><div class="chips">${[['all','All'],['W','Won'],['L','Lost'],['D','Drawn']].map(([k,l])=>`<button data-result="${k}" aria-pressed="${resultFilter===k}">${l}</button>`).join('')}<select id="mode" aria-label="Game format"><option value="all">Any speed</option>${formats.map(f=>`<option value="${esc(f)}" ${mode===f?'selected':''}>${esc(cap(f))}</option>`).join('')}</select></div></div>${syncRow()}${autoPanel()}`:''}
 ${library_.length?`<section id="gameList">${list.slice(0,gameLimit).map(gameRow).join('')||'<p class="mut" style="padding:24px 0">No games match. Clear the search or choose All.</p>'}</section>${list.length>gameLimit?btn(`Show more, ${gameLimit} of ${list.length}`,'id="moreGames"'):''}`:`<div class="empty">${PAWN('calm')}<h2>No games yet</h2><p>Add your Chess.com name below, or paste a game.</p></div>`}
 ${fold('libraryTools','Add games',importCard(),!library_.length)}
 ${library_.length?fold('batch','Review them all',`<p>Goes through every game, one at a time, at your chosen engine strength. You can stop and carry on later.</p>${btn(busy?'Review in progress…':batchResume?'Resume the full run':'Review all games','id="batchBtn" '+(busy?'disabled':''),'go')}${busy?btn('Stop review','data-stop-review'):''}<p id="reviewStatus" class="mut" role="status">${esc(reviewStatus)}</p>`):''}</main>${nav()}`}

/* ---------- review ---------- */
let sheet=null,answer=null; // answer: what the coach was last asked about this position
const reviewKey=()=>current?gameKey(current)+'|'+ply+'|'+(variation?variation.game.fen():''):'';
function opponentTitle(){const p=gamePerspective(current);return p.side?p.second:current.white+' v '+current.black}
let stripKept=null;
// The move strip stays in the page between steps. It is only rebuilt when a grade changes.
function reviewStrip(r){const key=gameKey(current)+'|'+moves.map((_,i)=>r[i+1]?.label?.slice(0,3)||'').join();if(stripKept?.dataset.key===key&&stripKept.isConnected)return '<div class="strip" data-reuse></div>';return `<div class="strip" data-key="${esc(key)}" aria-label="Moves">${moves.map((m,i)=>`<button data-ply="${i+1}" ${ply===i+1?'aria-current="step"':''} aria-label="Move ${Math.ceil((i+1)/2)}, ${esc(m.san)}${r[i+1]?.label?', '+r[i+1].label:''}">${i%2?'':`<small>${i/2+1}.</small>`}${esc(m.san)}${r[i+1]?.label?gradeIcon(r[i+1].label,16):''}</button>`).join('')}</div>`}
const lineCache=new Map();
function moveLine(n,entry){const m=moves[n-1];if(!m)return '';const id=gameKey(current)+'|'+n+'|'+(entry?entry.label+entry.depth:'')+'|'+sideCode();if(!lineCache.has(id)){if(lineCache.size>600)lineCache.clear();lineCache.set(id,oneLine({before:positions[n-1],move:m,entry:entry||null,side:sideCode(),previous:moves[n-2]||null}))}return lineCache.get(id)}
function reviewNote(r,entry){
 const fen=positions[ply],c=new Chess(fen);
 if(answer?.key===reviewKey())return {html:rich(answer.text),tag:answer.title,tone:'look',mood:'think'};
 if(live?.ply===ply)return {html:rich(explainPosition(fen,live.e)+(live.e.depth?' Looked '+live.e.depth+' moves deep.':'')),tag:'Looking deeper',tone:'look',mood:'think'};
 if(!ply)return {html:r[1]?'Step through the game and I’ll point out what mattered.':'Play the first move to see what changed.',mood:'calm'};
 const m=moves[ply-1],mine=!sideCode()||m.color===sideCode(),text=moveLine(ply,entry),bad=['Inaccuracy','Mistake','Miss','Blunder'].includes(entry?.label);
 if(c.isCheckmate())return {html:rich(text),tag:gradeIcon(entry?.label||'Best',18)+'Checkmate',tone:mine?'right':'wrong',mood:mine?'happy':'oh'};
 return {html:rich(text),tag:entry?.label?gradeIcon(entry.label,18)+esc(m.san)+', '+(entry.label==='Book'?'opening move':entry.label.toLowerCase()):esc(m.san),tone:entry?(bad?(mine?'wrong':'warn'):['Brilliant','Great','Best','Excellent'].includes(entry.label)?'right':'look'):'look',mood:bad?(mine?'oh':'happy'):['Brilliant','Great'].includes(entry?.label)?'happy':'calm'}}
function reviewArrowPaths(){
 if(answer?.key===reviewKey()&&answer.arrows)return answer.arrows.map(a=>({u:a.from+a.to,kind:'threat'}));
 return reviewArrows()}
function reviewPage(){
 if(reviewDetailsOpen)return reportPage();
 const r=currentReview(),entry=r[ply],c=variation?.game||practiceGame||new Chess(positions[ply]),ve=variation?.evals.get(c.fen()),liveE=live?.ply===ply?live.e:null,at=liveE||r[ply+1]?.best;
 const score=variation?(whiteScore(c.fen(),ve)??0):practiceGame?null:at?signed(at)*(c.turn()==='w'?1:-1):entry?signed(entry.actual)*(moves[ply-1]?.color==='w'?1:-1):0;
 boardMarks=new Map();if(!variation&&!practiceGame&&answer?.key===reviewKey())for(const sq of answer.marks||[])boardMarks.set(sq,'look');
 const lastMove=(variation||practiceGame)?c.history({verbose:true}).at(-1):moves[ply-1],board=renderBoard(c,flip,!!practiceGame&&!practiceFinished||!!variation,lastMove,score,practiceGame||variation?null:entry?.label,null,practiceGame?[]:reviewArrowPaths());boardMarks=new Map();
 const voice=globalThis.speechSynthesis?`<button class="icon" id="pawnVoice" aria-label="Spoken move explanations" aria-pressed="${voiceCoachEnabled}">${voiceCoachEnabled?ic.vol:ic.mute}</button>`:'';
 let head,talk,bottom;
 if(variation){
  const h=c.history();head=top('<h1>Try moves</h1>',`<button class="icon" id="flip" aria-label="Flip board">${ic.flip}</button>`+moreButton('variation'),'id="exitVariationTop"');
  talk=coach(boardEnd?finish(c.isCheckmate()?'Checkmate':'Game over',esc(boardEnd)):rich(variationComment(variation)),{tag:(c.turn()==='w'?'White':'Black')+' to move',tone:'look',mood:'think'});
  bottom=`<div class="strip" aria-label="Your line">${h.length?h.map(s=>`<span class="chipmove">${esc(s)}</span>`).join(''):'<span class="mut" style="align-self:center">Play any move for either side</span>'}</div><div class="rowb">${btn(ic.back,`id="varBack" aria-label="Undo" ${h.length?'':'disabled'}`,'sq')}${btn(ic.next,`id="varForward" aria-label="Redo" ${variation.redo.length?'':'disabled'}`,'sq')}${btn(variation.error?'Look again':'Engine move',variation.error?`id="variationRefresh" ${variationJob?'disabled':''}`:`id="variationBest" ${ve?.best?'':'disabled'}`,'go')}${btn('Done','id="exitVariation"','why')}</div>`;
 }else if(practiceGame){
  head=top('<h1>Find a better move</h1>',`<button class="icon" id="flip" aria-label="Flip board">${ic.flip}</button>`,'id="exitRetry"');
  talk=coach(rich(practiceReply||'Find a better move from this position.'),{cls:'coach-brief-copy',ask:!practiceFinished,mood:practiceFinished?'happy':'think',tag:practiceFinished?gradeIcon('Best',18)+'That’s the one':`You played ${esc(moves[practiceStartPly-1]?.san||'')}`,tone:practiceFinished?'right':'look'});
  bottom=practiceFinished?`<div class="rowb">${btn('Back to the game','data-exit-retry','go')}</div>`:`<div class="rowb">${btn('Show the move','id="revealRetry"')}${btn('Back to the game','data-exit-retry')}</div>`;
 }else{
  const n=reviewNote(r,entry),mine=!sideCode()||moves[ply-1]?.color===sideCode(),fix=entry?.best?.best&&entry.expectedLoss>=.05&&mine,end=ply>=moves.length;
  head=top(`<h1>${esc(opponentTitle())}</h1>`,voice+`<button class="icon" id="flip" aria-label="Flip board">${ic.flip}</button>`+moreButton('review'),'data-nav="games"');
  talk=coach(n.html,{...n,ask:true,cls:'coach-brief-copy'});
  const step=(attr,go)=>end?btn(go?'See the report':'Report','id="finishReview"',go?'go':'why'):btn(go?'Next':ic.next,`data-ply="${ply+1}" ${go?'':'aria-label="Next move"'}`,go?'go':'sq');
  bottom=`${reviewStrip(r)}<div class="rowb">${btn(ic.back,`data-ply="${Math.max(0,ply-1)}" aria-label="Previous move" ${ply?'':'disabled'}`,'sq')}${fix?btn('Try again','id="retryMove"','go')+step('',false):step('',true)}${entry?btn('Why?','data-sheet="why"','why'):''}</div>`;
 }
 return `${head}${talk}${practiceGame?'':evalRow(score,busy&&!variation&&!batch?(reviewStatus.match(/move \d+\/\d+/)?.[0].replace('move','Reviewing').replace('/',' of ')||reviewStatus):'')}${board}<div class="acts">${bottom}</div>`}
function momentumChart(r){
 const n=moves.length,pts=Object.entries(r).filter(([i,e])=>moves[+i-1]&&e.actual).map(([i,e])=>({i:+i,v:signed(e.actual)*(moves[+i-1].color==='w'?1:-1)})).sort((a,b)=>a.i-b.i);if(pts.length<2)return '';
 const x=i=>i/n*320,y=v=>88*(.5-.47*Math.tanh(v/380)),worst=Object.entries(r).filter(([i,e])=>e.expectedLoss>=.1&&moves[+i-1]).sort((a,b)=>b[1].expectedLoss-a[1].expectedLoss).slice(0,4);
 return `<div style="position:relative"><svg class="graph" id="momentumSeek" viewBox="0 0 320 88" preserveAspectRatio="none" role="img" aria-label="Who was ahead, move by move. White is at the bottom. Tap to open a move."><path class="area" d="M0 88L0 44 ${pts.map(p=>x(p.i).toFixed(1)+' '+y(p.v).toFixed(1)).join(' ')} ${x(pts.at(-1).i).toFixed(1)} 88z"/><path d="M0 44H320" stroke="#8a9288" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>${ply?`<path d="M${x(ply)} 0V88" stroke="var(--look)" stroke-width="2" vector-effect="non-scaling-stroke"/>`:''}</svg>${worst.map(([i,e])=>{const p=pts.find(p=>p.i===+i),px=Math.min(94,Math.max(6,i/n*100));return `<button class="spot" data-ply="${i}" style="left:${px}%;top:${Math.min(72,Math.max(16,y(p.v)))}px" aria-label="${e.label} on move ${Math.ceil(i/2)}">${gradeIcon(e.label)}</button>`}).join('')}</div>`}
function gameStory(r,done){
 const p=gamePerspective(current),bad=Object.entries(r).filter(([i,e])=>moves[+i-1]&&e.expectedLoss>=.1&&(!p.side||moves[+i-1].color===sideCode())).sort((a,b)=>b[1].expectedLoss-a[1].expectedLoss),n=bad[0]&&Math.ceil(bad[0][0]/2),san=bad[0]&&moves[bad[0][0]-1].san;
 if(!Object.keys(r).length)return busy?'I’m looking through the game now. This gets better as I go.':'I haven’t looked at this one yet. Want me to?';
 if(!bad.length)return done?(p.label==='Win'?'A clean win. No big mistakes from you.':p.label==='Loss'?'No single big mistake. They got ahead a little at a time.':'No big mistakes. A steady game.'):'Nothing big so far. I’m still looking.';
 const lead=p.label==='Win'?'You won, but it got shaky.':p.label==='Loss'?(bad.length===1?'This one turned on one moment.':'This one got away from you in a few places.'):p.label==='Draw'?'You had more in this one.':'';
 return `${lead} ${bad.length===1?'The big one was':`The biggest of ${bad.length} mistakes was`} ${san} on move ${n}.`.trim()}
function reportPage(){
 const r=currentReview(),arr=Object.entries(r).filter(([i,e])=>moves[+i-1]&&e.label),of=col=>arr.filter(([i])=>moves[+i-1].color===col).map(([,e])=>e),white=of('w'),black=of('b'),aw=accuracy(white),ab=accuracy(black),p=gamePerspective(current),done=arr.length>=moves.length&&!arr.some(([,e])=>e.gradeVersion!==2),meBlack=p.side==='Black';
 const box=(col,a)=>`<div class="${col}"><span>${p.side&&(col==='b')===meBlack?'You':esc(col==='w'?current.white:current.black)}</span><strong>${a==null?'–':a.toFixed(1)+'%'}</strong><span>${localPerformance(a,col==='w'?current.br:current.wr)==='—'?(col==='w'?'White':'Black'):'Played like '+localPerformance(a,col==='w'?current.br:current.wr).slice(1)}</span></div>`;
 const first=meBlack?['b','w']:['w','b'],set={w:white,b:black},acc={w:aw,b:ab},count=(col,k)=>set[col].filter(e=>e.label===k).length,kinds=Object.keys(GRADES).filter(k=>count('w',k)+count('b',k));
 const moments=arr.filter(([n,e])=>e.expectedLoss>=.05&&(!p.side||moves[n-1].color===sideCode())).sort((a,b)=>b[1].expectedLoss-a[1].expectedLoss).slice(0,3),worst=moments[0]?.[0],entry=r[ply];
 return `${top(`<h1>${esc(opponentTitle())}</h1>`,moreButton('review'),'data-nav="games"')}<main class="scroll">${coach(esc(gameStory(r,done)),{mood:worst?'think':done?'happy':'calm'})}
 <div class="acc">${first.map(col=>box(col,acc[col])).join('')}</div>${momentumChart(r)}
 ${done&&!busy?'':`<section class="panel job"><div><span role="status"><b>${busy?'Reviewing this game':arr.length?'Partly reviewed':'Not reviewed yet'}</b><span class="mut" data-live-review-status>${esc(busy?reviewStatus:arr.length+' of '+moves.length+' moves')}</span></span>${busy?btn('Stop','data-stop-review'):btn(arr.length?'Carry on':'Review','data-start-review')}</div><div class="prog"><i style="transform:scaleX(${moves.length?(arr.length/moves.length).toFixed(3):0})"></i></div></section>`}
 ${moments.length?`<section><h2>${p.side?'Your turning points':'Turning points'}</h2>${moments.map(([n,e])=>`<button class="task" data-ply="${n}"><span style="flex:none;width:32px;height:32px">${gradeIcon(e.label)}</span><span><b>${Math.ceil(n/2)}${n%2?'.':'…'} ${esc(moves[n-1].san)}</b><p>${esc(strip(moveLine(+n,e)))}</p></span></button>`).join('')}</section>`:''}
 ${kinds.length?`<div class="tally">${kinds.map(k=>`<span>${count(first[0],k)}</span>${gradeIcon(k,28)}<span>${count(first[1],k)} <em>${k==='Book'?'Opening':k}</em></span>`).join('')}</div>`:''}
 ${fold('allMoves','All moves',`<div class="moves">${moves.map((m,i)=>`${i%2?'':`<span>${i/2+1}.</span>`}<button data-ply="${i+1}" ${ply===i+1?'aria-current="step"':''}>${esc(m.san)}${r[i+1]?.label?gradeIcon(r[i+1].label,18):''}</button>`).join('')}</div>`)}
 ${fold('deep','Look deeper',`<p>A slower, deeper check of the whole game. It can take several minutes, and you can stop it.</p>${btn('Deep review','data-deep-review '+(busy||!moves.length?'disabled':''))}${done?btn('Review again','id="reviewBtn" '+(busy?'disabled':'')):''}`)}
 <p class="mut small">Accuracy and “played like” are KnightSight’s own estimates, not Chess.com’s. ${esc(current.result||'')}${current.type?', '+esc(current.type):''}${current.date?', '+esc(current.date):''}</p></main>
 <div class="dock">${btn(ply&&ply<moves.length?'Carry on':'Start review',`data-open-board="${ply<moves.length?ply:0}"`,'go')}${worst?btn('Biggest mistake',`data-ply="${worst}"`):''}</div>${nav()}`}

/* ---------- sheets ---------- */
const action=(title,attrs,note='')=>`<button class="row" ${attrs}><span><b>${title}</b>${note?`<small>${note}</small>`:''}</span></button>`;
function sheetHTML(){
 const r=current&&page==='review'?currentReview():{},entry=r[ply],errors=Object.values(r).some(e=>e.expectedLoss>=.05),greats=Object.values(r).some(e=>['Great','Brilliant'].includes(e.label));
 if(sheet==='review')return ['This game',`${reviewDetailsOpen?'':action('Game report','id="openReviewDetails"')}${errors?action('Previous mistake','id="prevError"')+action('Next mistake','id="nextError"'):''}${greats?action('Next great move','id="nextGreat"'):''}${action('Try moves from here','id="exploreBoard"','Play either side and see what the engine thinks')}${ply?action(`Try something instead of ${esc(moves[ply-1].san)}`,'id="exploreInstead"'):''}${entry?.best?.best&&entry.expectedLoss>=.025?action('Find a better move here','data-retry-here'):''}${entry?.best?.best?action('Save as a puzzle','id="practiceMistake"'):''}${action('Look deeper at this position','id="posBtn" '+(busy?'disabled':''),'Can take ten seconds or more')}${action('Go to the start','data-ply="0"')}${action('Go to the end',`data-ply="${moves.length}"`)}<div data-keep>${row('Show the engine’s arrow','',toggle('toggleArrows',showArrows))}</div>`];
 if(sheet==='variation')return ['Try moves',`${action('Back to the first position','id="varReset"')}${action('Forward to the last','id="varEnd" '+(variation?.redo.length?'':'disabled'))}${variation&&variation.anchor===variation.returnPly&&variation.anchor>0&&!variation.game.history().length?action('Replace the last move instead','id="variationInstead"'):''}${action('Look again','id="variationRefresh" '+(variationJob?'disabled':''))}${action('Back to the game','data-exit-variation')}`];
 if(sheet==='why'&&entry){const black=moves[ply-1].color==='b',score=e=>{const v=signed(e)*(black?-1:1);return Math.abs(v)>=9000?(v<0?'−':'')+'M'+Math.max(1,Math.round((10000-Math.abs(v))/50)):(v>0?'+':v<0?'−':'')+(Math.abs(v)/100).toFixed(1)},line=(e,label)=>`<div><b>${e?score(e):'–'}</b><span>${esc(lineSan(positions[ply-1],e?.pv,8)||'–')}<small>${label}${Number(e?.depth)?', depth '+Number(e.depth):''}</small></span></div>`;
  return [`${esc(moves[ply-1].san)}, ${entry.label.toLowerCase()}`,`<p>${esc(strip(coachText(entry,moves[ply-1],positions[ply-1])))}</p><div class="lines">${line(entry.best,'Best')}${line(entry.actual,'What was played')}</div>${entry.expectedLoss>=.005?`<p class="mut small">This move cost about ${(entry.expectedLoss*100).toFixed(0)} of every 100 points you’d expect from here.</p>`:''}${btn('Try moves from here','id="exploreInstead"','go')}`]}
 if(sheet==='ask')return ['Ask the coach',`${[['threats','What are they threatening?'],['targets','What can I attack?'],['loose','Which pieces are loose?'],['king','Is my king safe?'],...(ply?[['last','What did that move change?']]:[])].map(([k,l])=>action(l,`data-ask-kind="${k}"`)).join('')}${action('Ask something else','data-open-chat','Type your own question')}`];
 if(sheet==='lesson'&&lessonIdx>=0){const l=lessons[lessonIdx],engineMode=lessonMode==='engine',h=lessonGame.history();
  return [esc(l.name),`${engineMode?action('Back to the line','id="resumeGuided"'):action(h.length?'Play on from here':'Play against the engine','data-course-mode="engine"','Stockfish answers for the other side')}${action('Start again','id="lessonReset" '+(openingThinking?'disabled':''))}<h3 style="margin-top:12px">The line</h3><div class="moves">${l.steps.map(([m],i)=>`${i%2?'':`<span>${i/2+1}.</span>`}<button tabindex="-1" data-keep ${i===lessonStep-1?'aria-current="step"':''}>${recalling&&i>=lessonStep?'?':esc(m)}</button>`).join('')}</div><p class="mut">${esc(strip(l.idea))}</p>`]}
 if(sheet==='check'&&lessonIdx>=0){const k=lessons[lessonIdx].check,right=checkAnswer===k.correct;
  return ['Quick check',`<p>${rich(k.question)}</p><div class="answers" data-keep>${k.answers.map((a,i)=>`<button data-answer="${i}" class="${checkAnswer===i?(i===k.correct?'right':'wrong'):''}" ${right?'disabled':''}>${esc(strip(a))}</button>`).join('')}</div>${checkAnswer==null?'':`<p role="status">${right?rich(k.why):'Not that one. Trace it on the board and try again.'}</p>`}${right?btn('Done','data-lesson-menu','go'):''}`]}
 return null}
function paintSheet(){const d=$('#sheet');if(!d)return;const view=sheet&&sheetHTML();if(!view){sheet=null;if(d.open)d.close();return}
 const html=`<header><h2 id="sheetTitle">${view[0]}</h2><button class="icon" data-close aria-label="Close">${ic.close}</button></header>${view[1]}`;if(d.dataset.html!==html){d.innerHTML=html;d.dataset.html=html}if(!d.open)d.showModal()}
function coachText(entry,m,fen){return explainMove(entry,m,fen)}
function askCoach(kind){const c=new Chess(positions[ply]),me=sideCode()||c.turn(),a=askPosition(kind,c,me,ply?{before:positions[ply-1],move:moves[ply-1]}:null),names={threats:'Their threats',targets:'Your targets',loose:'Loose pieces',king:'Your king',last:'That move'};answer={key:reviewKey(),text:a.text,marks:a.marks||[],arrows:a.arrows?.length?a.arrows:null,title:names[kind]};render();speakReviewNote()}

/* ---------- puzzles ---------- */
let puzzleLobby=true,themeCounts=null;
function puzzleHome(){
 const due=dueCount(),own=puzzles.filter(p=>p.themes?.includes('personal')).length;
 if(!themeCounts||themeCounts.n!==puzzles.length){themeCounts={n:puzzles.length};for(const p of puzzles)for(const t of new Set(p.themes||[]))themeCounts[t]=(themeCounts[t]||0)+1}
 return `${top('<h1>Puzzles</h1>',settingsButton())}<main class="scroll"><section class="hero" style="padding:20px 16px 16px"><span class="cap">Puzzle rating</span><strong class="huge">${puzzleRating}</strong>${btn(puzzleGame&&!puzzleDone?'Continue puzzle':'Solve puzzles','id="enterTactics"','go')}<p class="mut" style="margin-top:12px">${stats.solved} solved${stats.streak>1?`, ${stats.streak} in a row without help`:''}</p></section>
 <section>${task('e','bn','From your games',own?`${own} ${own===1?'position':'positions'} where you went wrong`:'Positions where you went wrong','id="lobbyPersonal"')}${task('b','wr','Three minutes','Solve as many as you can','id="lobbyTimed"')}${task('a','bb','Due again',due?'Puzzles coming back for review':'Nothing due right now','id="lobbyDue" '+(due?'':'disabled'),due?`<span class="pill">${due}</span>`:'')}</section>
 <section class="ex"><h2>By theme</h2><div class="themes">${Object.entries(themeNames).filter(([k])=>k!=='personal').map(([k,v])=>`<button data-theme-pick="${k}" aria-pressed="${puzzleFilter===k}">${esc(v)}<small>${(themeCounts[k]||0).toLocaleString('en-GB')} puzzles</small></button>`).join('')}</div></section><p class="mut small">${puzzles.length.toLocaleString('en-GB')} positions. You won’t see the same one twice unless it’s due again. The rating is KnightSight’s own estimate.</p></main>${nav()}`}
function puzzleGoal(p){const who=p.fen.split(' ')[1]==='w'?'White':'Black',n=Math.ceil(p.line.length/2),mate=(p.themes||[]).some(t=>/^mate/i.test(t));return `${who} to move. ${mate?`Checkmate in ${['','one','two','three','four'][n]||n}.`:'Find the best move.'}`}
function puzzlePage(){
 const puzzleGain=puzzleRating-ratingBefore;
 if(puzzleLobby)return puzzleHome();const p=puzzles[puzzleIdx];
 if(!puzzleGame)return `${top('<h1>Puzzles</h1>','','data-nav="puzzles"')}<main class="scroll"><div class="empty">${PAWN('calm')}<h2>${trainingHydrated?'All done here':'One moment'}</h2><p role="status">${esc(puzzleFeedback)}</p>${trainingHydrated?btn('Mixed puzzles','id="adaptiveMode"','go'):''}</div></main>${nav()}`;
 const playback=puzzleDone&&replayStep!==null?puzzleReplay(p,replayStep):null,shown=playback?.board||puzzleGame,board=renderBoard(shown,p.fen.split(' ')[1]==='b',!puzzleDone&&!puzzleWaiting,shown.history({verbose:true}).at(-1),null,null,puzzleHintArrow());
 const personal=(p.themes||[]).includes('personal'),text=playback?playback.note:puzzleFeedback||(personal?esc(p.title)+'. ':'')+puzzleGoal(p);
 const talk=playback?coach(rich(text),{tag:'How it goes',tone:'look'}):puzzleDone?coach(rich(text.replace(/^Correct! /,'')),{mood:puzzleRevealed?'think':'happy',tag:puzzleRevealed?'Here’s the answer':gradeIcon('Best',18)+(shown.isCheckmate()?'Checkmate':'Solved'),tone:puzzleRevealed?'look':'right'}):coach(rich(text),{ask:true,mood:puzzleBad?'oh':'think',tag:puzzleBad?gradeIcon('Wrong',18)+'Not that one':puzzleWaiting?'They reply…':moveHintLevel?'Hint '+moveHintLevel+' of 3':challengeActive?'Three minutes':esc(puzzleTheme(p)==='Tactical awareness'||!puzzleStep?(personal?'From your games':'Puzzle, rated '+(p.rating||800)):'Keep going'),tone:puzzleBad?'wrong':'look'});
 const head=challengeActive?top(`<h1>${challengeSolved} solved</h1>`,`<span class="timer" role="timer" aria-label="Time left">${ic.clock}<span id="challengeTimer">${timerLabel()}</span></span>`,'data-nav="puzzles"'):top('<h1>Puzzles</h1>',`<span class="rate">${puzzleRating}</span>${puzzleDone&&puzzleGain?`<span class="delta" ${puzzleGain<0?'style="color:var(--wrong)"':''}>${puzzleGain>0?'+':'−'}${Math.abs(puzzleGain)}</span>`:''}`,'data-nav="puzzles"');
 const buttons=playback?`<div class="rowb">${btn(ic.back,`id="walkBack" aria-label="Previous move" ${replayStep===0?'disabled':''}`,'sq')}<span class="mid">${replayStep} of ${p.line.length}</span>${btn(ic.next,`id="walkNext" aria-label="Next move" ${replayStep===p.line.length?'disabled':''}`,'sq')}${btn('Next puzzle','id="nextPuzzle"','go')}</div>`
  :puzzleDone?`<div class="rowb">${challengeActive?'':btn('Step through','id="walkSolution"')}${btn('Next puzzle','id="nextPuzzle"','go')}</div>${challengeActive?'':'<button class="link under" id="retrySolution" style="justify-content:center">Try it again, unrated</button>'}`
  :`<div class="rowb">${btn(ic.bulb+(moveHintLevel===3?'Shown':'Hint'),`id="hint" ${puzzleWaiting||moveHintLevel===3?'disabled':''}`)}${challengeActive?btn('Skip','id="nextPuzzle"')+btn('End','id="timedMode"'):btn('Show answer',`id="solution" ${puzzleWaiting?'disabled':''}`)+btn('Skip','id="nextPuzzle"','why')}</div><p class="under">${unratedRetry?'Unrated practice':puzzleFailed?'No points left on this one. Finish it anyway.':`Worth ${puzzlePoints()} points${puzzleHints?' after hints':''}`}</p>`;
 return `${head}${talk}${board}<div class="acts">${buttons}</div>`}

/* ---------- learn ---------- */
const lessonProgress=read('lessonProgress',{});
const saveLessons=()=>save('lessonProgress',lessonProgress);
let lessonPlayer=null;
const courseKey=n=>n.replace(/[’']/g,'').toLowerCase();
function openLesson(i){lessonPlayer?.stop();lessonPlayer=null;recalling=false;lessonIdx=i;lessonMode='menu';lessonStep=0;lessonGame=new Chess();lessonRedo=[];checkAnswer=null;selected=null;page='lessons';render()}
function playStages(from=0){lessonMode='stages';page='lessons';recalling=false;lessonPlayer?.stop();lessonPlayer=null;render();
 const l=lessons[lessonIdx],p=lessonProgress[l.name]??={},index=lessonIdx,at=Math.min(Math.max(0,from),l.stages.length-1);
 lessonPlayer=mountLesson($('#stageHost'),l,{from:at,reply:lessonReply,calm:()=>!motionEnabled||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,tick,
  onStage:i=>{p.stage=i;saveLessons()},onExit:()=>openLesson(index),
  onDone:log=>{p.stage=0;p.learned=Date.now();p.own=p.own||log.transfer;p.due=Date.now()+(log.transfer?3:1)*864e5;saveLessons();completedLessons[l.name]=true;save('openingChecks',completedLessons);lessonPlayer=null;lessonMode='done';lessonResult=log;render()}})}
let lessonResult=null;
async function lessonReply(fen){if(pending)return null;if(busy){if(!autoRunning)return null;stop=true;for(let i=0;i<20&&autoRunning;i++)await new Promise(r=>setTimeout(r,80));if(busy)return null}busy=true;try{return (await evalFen(fen,null,11)).best}finally{busy=false;finishQueuedReview()}}
function lessonDonePage(l){const r=lessonResult,own=r.transfer;return `<main class="scroll done">${PAWN('happy',own?'crowned':'')}<h1>${own?'You found that one yourself':'You got there with some help'}</h1><p>${own?'New position, no arrows, first try. That’s the sign it has gone in.':'So come back tomorrow and try it again, without the help.'}</p><div class="facts"><div><span>Right first time</span><b>${r.first} of ${r.decide}</b></div>${r.other?`<div><span>Other good ideas</span><b>${r.other}</b></div>`:''}<div><span>Hints used</span><b>${r.hints||'None'}</b></div><div><span>See it again</span><b>${own?'In 3 days':'Tomorrow'}</b></div></div></main><div class="acts tall">${btn('Now recall it','data-course-mode="recall"','go')}${btn('Done','data-lesson-menu')}</div>`}
function coachBubble(message,options={}){return coach(rich(message),{mood:'calm',...options})}
function lessonPage(){
 if(lessonIdx<0){const lib=statsLib(),rows=lib.rows.filter(r=>r.counted);return `${top('<h1>Learn</h1>',settingsButton())}<main class="scroll"><section>${lessons.map((l,i)=>{const mine=rows.filter(r=>r.side===l.side&&courseKey(r.opening).startsWith(courseKey(l.name))),k=lessonLevel(l.name),p=lessonProgress[l.name],w=mine.filter(r=>r.result==='W').length+mine.filter(r=>r.result==='D').length/2;return task(TILES[i][1],TILES[i][0],esc(l.name),p?.stage>0?`Carry on, step ${p.stage+1} of ${l.stages.length}`:p?.due&&p.due<=Date.now()&&k<3?'Ready to try again':mine.length>2?`${mine.length} of your games, ${Math.round(w/mine.length*100)}% score`:`You play ${l.side}`,`data-learn="${i}"`).replace('</p></span>',`</p><span class="pips" role="img" aria-label="${['Not started','Learned','Understood','Recalled'][k]}">${[1,2,3].map(j=>`<i class="${j<=k?'on':''}"></i>`).join('')}</span></span>`)}).join('')}</section><p class="mut small">Three steps for each: learn it, find the idea yourself in a new position, then play it from memory.</p></main>${nav()}`}
 const l=lessons[lessonIdx],p=lessonProgress[l.name]||{};
 if(lessonMode==='done')return lessonDonePage(l);
 if(lessonMode==='stages')return `<div id="stageHost" class="stagehost"></div>`;
 if(lessonMode==='menu'){const c=new Chess();for(const [san] of l.steps)c.move(san);const n=Number(lessonPath[l.name])||0,num=(k,ok)=>`<span class="tile num">${ok?gradeIcon('Best'):k}</span>`,item=(k,title,text,attr,ok)=>`<button class="task" ${attr}>${num(k,ok)}<span><b>${title}</b><p>${text}</p></span></button>`;
  return `${top(`<h1>${esc(l.name)}</h1>`,'','id="backLessons"')}<main class="scroll"><div class="picture">${picture(c.fen(),{flipped:l.side==='Black'})}</div><p class="mut">${esc(strip(l.idea))}</p><section>${item(1,p.stage>0?'Carry on the lesson':'Understand it',p.stage>0?`Step ${p.stage+1} of ${l.stages.length}`:'Make the key decisions yourself','data-stages',p.learned)}${item(2,'Walk through the line',n&&n<l.steps.length?`Carry on, move ${n} of ${l.steps.length}`:'See each move and why, then a quick check','data-course-mode="guided"',completedLessons[l.name]&&n>=l.steps.length)}${item(3,'Recall it',`Play ${l.side}’s moves from memory`,'data-course-mode="recall"',p.recalled)}${item(4,'Play on','Continue against the engine','data-course-mode="engine"',false)}</section></main>${nav()}`}
 const engineMode=lessonMode==='engine',mine=l.side==='White'?'w':'b',userTurn=lessonGame.turn()===mine,hist=lessonGame.history(),book=l.steps[hist.length],onBook=hist.every((m,i)=>m===l.steps[i]?.[0]),guide=taughtMove(),complete=!engineMode&&lessonStep>=l.steps.length,over=lessonGame.isGameOver();
 const board=renderBoard(lessonGame,l.side==='Black',engineMode?userTurn&&!openingThinking&&!over:!complete,lessonGame.history({verbose:true}).at(-1),null,null,guide);
 const text=over?boardEnd:guide?(guidedMessage||moveInstruction(guide)):(engineMode?openingFeedback:lessonFeedback)||(book&&onBook?book[1]:strip(l.idea)),tag=over?'Game over':engineMode?(openingThinking?'Stockfish is thinking…':userTurn?'Your move':'Their move'):complete?(recalling?'That’s the whole line':'End of the line'):guide?(userTurn?'Your move':'They reply'):userTurn?'Your move':'They reply…';
 const prevOff=!hist.length||recallReplyDue()||openingThinking||recalling&&l.side==='Black'&&lessonStep===1;
 const buttons=engineMode?`${btn(ic.back,`id="lessonPrev" aria-label="Back one move" ${prevOff?'disabled':''}`,'sq')}${lessonRedo.length?btn(ic.next,`id="lessonNext" aria-label="Forward one move" ${openingThinking?'disabled':''}`,'sq'):''}${!userTurn&&!openingThinking&&!over?btn('Engine reply','id="engineReply"','go'):over?btn('Play again','id="lessonReset"','go'):btn(ic.bulb+'Hint',`id="lessonHint" ${openingThinking?'disabled':''}`)}`
  :complete?`${btn(ic.back,'id="lessonPrev" aria-label="Back one move"','sq')}${recalling?btn('Done','data-lesson-menu','go'):btn('Quick check','data-sheet="check"','go')}`
  :recalling?`${btn(ic.back,`id="lessonPrev" aria-label="Back one move" ${prevOff?'disabled':''}`,'sq')}${btn(ic.bulb+'Hint','id="lessonHint"')}`
  :`${btn(ic.back,`id="lessonPrev" aria-label="Back one move" ${prevOff?'disabled':''}`,'sq')}${btn(userTurn?'Show me':'Next','id="lessonNext"','go')}`;
 return `${top(engineMode?'<h1>Play on</h1>':`<div class="track" role="img" aria-label="Move ${lessonStep} of ${l.steps.length}">${l.steps.map((_,i)=>`<i class="${i<lessonStep?'on':''}"></i>`).join('')}</div>`,moreButton('lesson'),'data-lesson-menu')}${coachBubble(text,{tag,tone:'look',ask:!over,mood:complete?'happy':'calm'})}${board}<div class="acts"><div class="rowb">${buttons}</div></div>`}

/* ---------- stats ---------- */
let statsType=read('statsType',read('dashboardFormat','')),showEstimate=true,pickedGame=null,weakThemes=null;
function rangePanel(){return `${rangeCustomOpen?`<div class="range"><label class="field">From<input id="rangeFrom" type="date" value="${esc(rangeDraftFrom)}"></label><label class="field">To<input id="rangeTo" type="date" value="${esc(rangeDraftTo)}"></label>${rangeError?`<p class="err" role="alert">${esc(rangeError)}</p>`:''}${btn('Show these dates','id="applyRange"')}</div>`:''}`}
function statsPage(){
 const lib=statsLib(),types=[...new Set(lib.rows.filter(r=>r.counted).map(r=>r.type||'unknown'))],type=statsType==='all'||types.includes(statsType)?statsType:mainType(lib),s=statsView=statsFor(lib,{type,range:dashboardRange}),t=s.totals;
 const head=top('<h1>Your chess</h1>',accountButton()+settingsButton());
 if(!lib.rows.some(r=>r.counted))return `${head}<main class="scroll"><div class="empty">${PAWN('calm')}<h2>Nothing to show yet</h2><p>Your graphs appear once you’ve added some finished games.</p>${btn('Add games','data-nav="games"','go')}</div></main>${nav()}`;
 const bar=o=>wdl(o.w,o.d,o.l),line=(name,o)=>o.n?`<div class="line"><span>${name} <small>${o.n}</small></span>${bar(o)}<b>${Math.round(o.score)}%</b></div>`:'',R=s.rating,E=s.predicted,peak=Math.max(...s.bands.map(b=>b.per100||0),.01),most=Math.max(1,...s.quality.map(q=>q.count)),est=[...E.series].sort((a,b)=>performanceSort==='recent'?b.t-a.t:performanceSort==='lowest'?a.v-b.v:b.v-a.v);
 return `${head}<main class="scroll"><div class="chips">${types.length>1?`<button data-stats-type="all" aria-pressed="${type==='all'}">All</button>`:''}${types.map(k=>`<button data-stats-type="${esc(k)}" aria-pressed="${k===type}">${esc(cap(k))}</button>`).join('')}<select id="periodSelect" aria-label="Period">${rangeOptions.map(([k,l])=>`<option value="${k}" ${(rangeCustomOpen?'custom':dashboardRange.kind)===k?'selected':''}>${l}</option>`).join('')}</select></div>${rangePanel()}
 ${t.n?`<section class="panel"><div class="elo"><div><span class="cap" id="eloLabel">Rating now</span><strong id="eloValue">${R.now??'–'}</strong></div><div><span class="cap">Peak</span><strong>${R.peak?.rating??'–'}</strong></div><div><span class="cap">Change</span><strong class="${R.change>=0?'up':'down'}">${R.now==null?'–':(R.change>=0?'+':'−')+Math.abs(R.change)}</strong></div></div>${R.series.length>1?'<div id="ratingGraph" class="chart" style="height:200px"></div><p class="mut" id="eloNote">Slide along the graph to see any game.</p>':'<p class="mut">Not enough rated games in this period for a graph.</p>'}<div id="pickedGame"></div>
 <div class="legend"><span><i></i>Chess.com rating</span>${E.rolling.length>1?`<button data-toggle-estimate aria-pressed="${showEstimate}"><i class="e"></i>Predicted Elo${E.recent?', '+Math.round(E.recent)+' lately':''}</button>`:''}</div></section>
 <section><h2>What stands out</h2>${s.findings.map(f=>`<div class="find"><b>${esc(f.title)}</b><p>${esc(f.text)} <span class="mut">Based on ${f.n} games.</span></p></div>`).join('')||`<p class="mut">No clear pattern in these ${t.n} games yet. I only say something when it’s unlikely to be luck.</p>`}</section>
 <section class="panel"><h2>Results</h2><div class="big">${bar(t)}</div><div class="three"><span><b>${t.w}</b> won</span><span><b>${t.d}</b> drawn</span><span><b>${t.l}</b> lost</span></div>${line('As White',s.results.white)}${line('As Black',s.results.black)}${line('Lower rated',s.results.lower)}${line('About equal',s.results.equal)}${line('Higher rated',s.results.higher)}<p class="mut small">Score counts a draw as half a win.</p></section>
 <section class="panel"><h2>Accuracy</h2>${s.accuracy.games>1?`<div id="accuracyGraph" class="chart" style="height:120px"></div><p class="mut">Average ${s.accuracy.mean.toFixed(1)}% over ${s.accuracy.games} reviewed games. The line is a 10-game average.</p>`:'<p class="mut">This fills in as your games are reviewed.</p>'}<p class="mut small">${t.reviewed} of ${t.n} games reviewed${t.blundersPerGame!=null?`, ${t.blundersPerGame.toFixed(1)} blunders a game`:''}.</p></section>
 <section class="panel"><h2>Openings</h2>${s.openings.filter(o=>o.n>1).slice(0,8).map(o=>`<div class="line op"><span>${esc(o.opening)}<small>${o.side}, ${o.n} games${o.accuracy!=null?', accuracy '+Math.round(o.accuracy)+'%':''}</small></span>${bar(o)}<b>${Math.round(o.score)}%</b></div>`).join('')||'<p class="mut">Play an opening twice to see it here.</p>'}</section>
 ${t.reviewed?`<section class="panel"><h2>When big mistakes happen</h2><div class="hist">${s.bands.map(b=>`<div><b>${(b.per100||0).toFixed(1)}</b><i style="transform:scaleY(${((b.per100||0)/peak).toFixed(3)})"></i><span>${b.label}</span></div>`).join('')}</div><p class="mut">Mistakes and blunders per 100 of your moves, by move number.</p></section>
 <section class="panel"><h2>Move quality</h2>${s.quality.filter(q=>q.count).map(q=>`<div class="line q"><span>${gradeIcon(q.label,18)}${q.label==='Book'?'Opening':q.label}</span><span class="qb"><i style="transform:scaleX(${(q.count/most).toFixed(3)})"></i></span><b>${q.count}</b></div>`).join('')}</section>`:''}
 ${E.series.length?fold('estimates',`Games by predicted Elo`,`<p>Average ${Math.round(E.mean)} over ${E.games} reviewed games.</p><select id="performanceSort" aria-label="Sort"><option value="highest" ${performanceSort==='highest'?'selected':''}>Highest first</option><option value="lowest" ${performanceSort==='lowest'?'selected':''}>Lowest first</option><option value="recent" ${performanceSort==='recent'?'selected':''}>Newest first</option></select><section>${est.slice(0,performanceLimit).map(p=>{const r=s.rows.find(r=>r.key===p.key);return r?gameRow({...r,opening:`${Math.round(p.v)} predicted, ${r.opening}`}):''}).join('')}</section>${est.length>performanceLimit?btn('Show more','id="morePerformance"'):''}<p>Predicted Elo is the opponent’s rating plus 12 points for each accuracy point above 75, or minus 12 below. It’s a rough guide from ${E.games} reviewed games, not an official rating.</p>`):''}`:'<p class="mut" style="padding:24px 0">No games in this period.</p>'}
 ${fold('weak','What to train',weakThemes?`${weakThemes.length?weakThemes.slice(0,4).map(([theme,count])=>`<div class="line q"><span>${esc(theme)}</span><span class="qb"><i style="transform:scaleX(${(count/weakThemes[0][1]).toFixed(3)})"></i></span><b>${count}</b></div>`).join(''):'<p>Review more games and your repeated mistakes show up here.</p>'}${weakThemes.length?btn('Train from my games','id="personalTrain"','go'):''}`:'<p role="status">Looking through your mistakes…</p>')}
 <section class="panel"><h2>Puzzles</h2><div class="three"><span><b>${puzzleRating}</b> rating</span><span><b>${stats.solved}</b> solved</span><span><b>${stats.streak}</b> in a row</span></div></section></main>${nav()}`}
let statsView=null;
function paintGraphs(){
 const s=statsView,host=$('#ratingGraph');
 if(host&&!host.firstChild)chart(host,[...(showEstimate&&s.predicted.rolling.length>1?[{points:s.predicted.rolling,cls:'est'}]:[]),{points:s.rating.series,cls:'main'}],{height:200,at:pickedGame,pick:p=>{pickedGame=p.key;const r=s.rows.find(r=>r.key===p.key);$('#eloLabel').textContent=when(p.t);$('#eloValue').textContent=p.v;if(!r)return;$('#eloNote').textContent=`${r.resultWord} against ${r.opponent}${r.opponentRating?' ('+r.opponentRating+')':''}${r.accuracy!=null?', accuracy '+Math.round(r.accuracy)+'%':''}`;$('#pickedGame').innerHTML=btn('Open this game',`data-game="${esc(p.key)}"`);on('[data-game]',openGame)}});
 const acc=$('#accuracyGraph');if(acc&&!acc.firstChild)chart(acc,[{points:s.accuracy.rolling,cls:'main'}],{height:120,unit:'%'})}

/* ---------- settings ---------- */
function settings(){const list=`<select id="depth" aria-label="Engine strength">${[[9,'Fast'],[11,'Balanced'],[13,'Detailed'],[15,'Deep']].map(([v,l])=>`<option value="${v}" ${depth===v?'selected':''}>${l}</option>`).join('')}</select>`;
 return `${top('<h1>Settings</h1>','','data-nav="dashboard"')}<main class="scroll"><section class="panel"><h2>Look</h2>${lookPicker()}${lookNote()}${appearancePicker()}</section>
 <section class="panel rows"><button class="row" data-account-menu><span><b>Chess.com account</b><small>${esc(username||'Not connected')}</small></span>${ic.next}</button>${row('Fetch new games','When you open the app',toggle('autoSyncSetting',autoSyncEnabled))}${row('Review new games','Runs quietly while the app is open',toggle('autoStatsSetting',autoStatsEnabled))}${row('Review a game when I open it','',toggle('autoReviewToggle',autoReviewEnabled))}${row('Engine strength','Stronger takes longer and uses more battery',list)}</section>
 <section class="panel rows">${row('Sounds','Moves and puzzles',toggle('soundToggle',soundEnabled))}${row('Spoken coach','Reads each comment aloud',toggle('voiceToggle',voiceCoachEnabled))}${row('Vibration','Where the phone supports it',toggle('hapticToggle',hapticEnabled))}${row('Animation','Also follows Reduce Motion on your iPhone',toggle('motionToggle',motionEnabled))}${row('Engine’s arrow','Shows the best move in reviews',toggle('toggleArrows',showArrows))}</section>
 ${cloudPanel()}
 ${fold('Local data','Your data',`<p>${esc(storageNotice||(storageReady?'Games, reviews and progress are saved on this phone.':'This browser only has basic storage, so space is limited.'))} Export a backup before clearing website data.</p>${btn('Export backup','id="export"')}<label class="btn"><span>Restore backup</span><input type="file" id="restore" class="vh" accept="application/json"></label><button class="link danger" id="clear">Clear this phone’s copy</button>`)}
 ${fold('Install on your iPhone','Add to your Home Screen','<p>Open KnightSight in Safari, tap Share, then Add to Home Screen. After the first full load it also works offline. Fetching games needs the internet.</p><p>Don’t use analysis during live games.</p>')}
 ${fold('About','About','<p>Your own chess training app. Not affiliated with Chess.com. The coach’s comments come from rules and engine lines.</p><p>Stockfish 19 Lite (GPLv3), chess.js (BSD-2-Clause), puzzles from the Lichess open database (CC0).</p><a class="link" href="STOCKFISH-LICENSE.txt">Stockfish licence</a><a class="link" href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2">Stockfish.js source</a><a class="link" href="CHESS-JS-LICENSE.txt">chess.js licence</a>')}</main>`}

/* ---------- render ---------- */
let lastMarkup='',lastView='',lastFen='';
function viewKey(){return page+(page==='review'?':'+gameKey(current)+(reviewDetailsOpen?':report':''):page==='lessons'?':'+lessonIdx+':'+(lessonIdx<0?'':lessonMode)+(recalling?':recall':''):page==='puzzles'?(puzzleLobby?':lobby':':play'):'')}
function render(){
 if(page!=='review'||reviewDetailsOpen||practiceGame||variation)stopPawnVoice();
 if(!globalThis.document?.createElement||!$('#app'))return;
 const view=viewKey();
 // The lesson player owns its screen until it finishes or is left.
 if(lessonPlayer&&view!==lastView&&!(page==='lessons'&&lessonMode==='stages')){lessonPlayer.stop();lessonPlayer=null;if(lessonMode==='stages')lessonMode='menu'}
 if(page==='lessons'&&lessonMode==='stages'&&view===lastView&&lessonPlayer){paintSheet();bind();return}
 const root=$('#app'),liveBoard=root.querySelector('.board'),old=motionSnapshot(liveBoard),same=view===lastView,scroll=same?root.querySelector('.scroll')?.scrollTop||0:0,oldEval=root.querySelector('.evalbar i')?.style.transform,oldStrip=same?root.querySelector('.strip')?.scrollLeft||0:0;
 boardView=null;const body=page==='dashboard'?dashboardPage():page==='review'?reviewPage():page==='games'?gamePage():page==='puzzles'?puzzlePage():page==='lessons'?lessonPage():page==='stats'?statsPage():settings();
 const markup=`<div class="screen view-${page}${body.includes('class="evalrow"')?' has-eval':''}">${body}</div>`,calm=!motionEnabled||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 document.documentElement.classList.toggle('calm',!motionEnabled);
 const focus=same&&document.activeElement?.id&&root.contains(document.activeElement)?document.activeElement.id:'';
 let redrawn=true;
 if(same&&markup===lastMarkup&&root.firstElementChild&&!boardView)redrawn=false;
 else if(same&&liveBoard&&boardView){const next=document.createElement('div');next.innerHTML=markup;if(!retainBoard(root,next,liveBoard,next.querySelector('.board')))root.replaceChildren(...next.childNodes)}
 else root.innerHTML=markup;
 const mounted=root.querySelector('.board');if(mounted&&boardView)updateBoard(mounted,boardView);
 const slot=root.querySelector('[data-reuse]');if(slot&&stripKept){slot.replaceWith(stripKept);stripKept.querySelector('[aria-current]')?.removeAttribute('aria-current');stripKept.querySelector(`[data-ply="${ply}"]`)?.setAttribute('aria-current','step')}else stripKept=root.querySelector('.strip[data-key]');
 const pane=root.querySelector('.scroll');if(pane&&redrawn)pane.scrollTop=scroll;
 if(redrawn){bindFolds();if(same)root.querySelectorAll('.reveal,.spot').forEach(e=>{e.style.animation='none'})}
 if(page==='stats')paintGraphs();
 paintSheet();bind();autoStatus();
 if(focus&&redrawn){const el=document.getElementById(focus);if(el&&el!==document.activeElement)el.focus({preventScroll:true})}
 applyMotion(old,mounted,motionEnabled);
 const evalBar=root.querySelector('.evalbar i');if(evalBar&&oldEval&&oldEval!==evalBar.style.transform&&!calm)evalBar.animate?.([{transform:oldEval},{transform:evalBar.style.transform}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'});
 const strip_=root.querySelector('.strip'),now=strip_?.querySelector('[aria-current]');if(strip_){const target=now?now.offsetLeft-strip_.clientWidth/2+now.offsetWidth/2:0;strip_.scrollLeft=oldStrip;if(same&&!calm)strip_.scrollTo?.({left:target,behavior:'smooth'});else strip_.scrollLeft=target}
 if(!same&&lastView&&!calm){const order=Object.keys(labels),d=Math.sign(order.indexOf(page)-order.indexOf(lastRenderedPage))||1;root.firstElementChild?.animate?.([{opacity:.2,transform:`translateX(${d*28}px)`},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'})}
 if(boardView){if(same&&lastFen&&lastFen!==boardView.fen)tick(pieceCount(boardView.fen)<pieceCount(lastFen)?'take':'move');lastFen=boardView.fen}else lastFen='';
 if(page==='review'&&!variation&&!practiceGame&&ply<moves.length){const n=ply+1,g=current;setTimeout(()=>{if(current===g&&page==='review')try{moveLine(n,currentReview()[n])}catch{}},120)}
 lastMarkup=markup;lastView=view;lastRenderedPage=page}
const pieceCount=fen=>fen.split(' ')[0].replace(/[^a-z]/gi,'').length;
function bindFolds(){document.querySelectorAll('[data-fold]').forEach(el=>{if(expandedFolds.has(el.dataset.fold))el.open=true;else if(el.open)expandedFolds.add(el.dataset.fold);
 el.ontoggle=()=>{if(!el.isConnected)return;if(el.open)expandedFolds.add(el.dataset.fold);else expandedFolds.delete(el.dataset.fold);if(el.open&&el.dataset.fold==='weak'&&!weakThemes)setTimeout(()=>{weakThemes=personalData().weak;render()},30)}});if(expandedFolds.has('weak')&&page==='stats'&&!weakThemes)setTimeout(()=>{weakThemes=personalData().weak;render()},30)}
function scrollPageTop(){const pane=$('.scroll');if(pane)pane.scrollTop=0}
function toast(message){$('.toast')?.remove();const el=document.createElement('div');el.className='toast';el.setAttribute('role','status');el.textContent=message;$('#app').append(el);setTimeout(()=>el.remove(),3200)}
function openGame(e){if(loading)return;const g=games.find(g=>gameKey(g)===e.currentTarget.dataset.game);if(!g)return;try{loadGame(g);scrollPageTop()}catch(error){toast(error.message)}}

/* ---------- sound ---------- */
let audio=null;
function audioContext(){if(!audio){const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return null;audio=new AC()}if(audio.state!=='running')audio.resume?.().catch(()=>{});return audio}
/* A short filtered noise burst, like wood on wood. */
function tick(kind='move'){
 if(!soundEnabled||globalThis.document?.hidden)return;
 try{const ac=audioContext();if(!ac)return;const t=ac.currentTime+.005,[pitch,length,level]=kind==='take'?[1500,.07,.34]:kind==='good'?[2400,.05,.16]:kind==='bad'?[420,.12,.3]:[1900,.045,.24],n=Math.ceil(ac.sampleRate*length),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-6*i/n);
 const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();src.buffer=b;f.type='bandpass';f.frequency.value=pitch;f.Q.value=1.6;g.gain.value=level;src.connect(f);f.connect(g);g.connect(ac.destination);src.start(t)}catch{}}
function feedbackMotion(success=true){if(hapticEnabled)try{navigator.vibrate?.(success?20:40)}catch{}tick(success?'good':'bad')}

/* Bindings for the redesigned screens. The older ids keep their handlers in bind(). */
function setArrows(e){showArrows=e.target.checked;save('showArrows',showArrows);render()}
function finishRecall(){const name=lessons[lessonIdx].name;if(!recallSlips){(lessonProgress[name]??={}).recalled=Date.now();saveLessons();lessonFeedback='All of it from memory. We’ll check it again another day.'}else lessonFeedback='You reached the end with '+recallSlips+(recallSlips===1?' slip or hint.':' slips or hints.')+' Try once more tomorrow.'}
function solvedLine(m,puzzle){const c=new Chess(m.after);if(c.isCheckmate())return 'Checkmate. The king has no way out.';const theme=puzzleTheme(puzzle),text=oneLine({before:m.before,move:m,entry:null,side:m.color});return theme&&theme!=='Tactical awareness'?theme+'. '+text:text}
function revealedLine(p){if(p.source!=='Lichess CC0')return p.why;const c=new Chess(p.fen),line=[];for(const u of p.line)try{line.push(moveU(c,u).san)}catch{break}const theme=puzzleTheme(p);return 'It was '+line[0]+(line.length>1?', then '+line.slice(1).join(' '):'')+'.'+(theme!=='Tactical awareness'?' '+theme+'.':'')}
function bindScreens(){
 on('[data-fix]',e=>{const g=games.find(g=>gameKey(g)===e.currentTarget.dataset.fix),n=+e.currentTarget.dataset.fixPly;if(!g)return;stats.seen??={};loadGame(g);if(n&&n<=moves.length){ply=n;reviewDetailsOpen=false;retryCurrent()}});
 on('[data-learn]',e=>openLesson(+e.currentTarget.dataset.learn));on('[data-lesson-menu]',()=>{sheet=null;openLesson(lessonIdx)});on('[data-stages]',()=>playStages(lessonProgress[lessons[lessonIdx].name]?.stage||0));
 on('[data-course-mode]',e=>{const k=e.currentTarget.dataset.courseMode,keep=lessonMode!=='menu'&&lessonMode!=='done';if(k==='recall')startRecall();else if(k==='engine')openingStart(keep);else{const n=Number(lessonPath[lessons[lessonIdx].name])||0;if(n>=lessons[lessonIdx].steps.length)startLesson(lessonIdx);else continueCourse(lessonIdx)}});
 on('[data-sheet]',e=>{sheet=e.currentTarget.dataset.sheet;if(sheet==='check')checkAnswer=null;render()});
 on('[data-ask-coach]',()=>{if(page==='review'&&!practiceGame&&!variation){sheet='ask';render()}else $('#pawnCoach').click()});on('[data-ask-kind]',e=>askCoach(e.currentTarget.dataset.askKind));on('[data-open-chat]',()=>setTimeout(()=>$('#pawnCoach').click(),0));
 on('[data-open-board]',e=>{const n=+e.currentTarget.dataset.openBoard;reviewDetailsOpen=false;jumpMove(n)});on('[data-exit-retry]',()=>jumpMove(practiceStartPly));on('[data-exit-variation]',exitVariation);
 on('[data-theme-pick]',e=>choosePuzzle(e.currentTarget.dataset.themePick));on('[data-result]',e=>{resultFilter=e.currentTarget.dataset.result;gameLimit=60;render()});
 on('[data-stats-type]',e=>{statsType=e.currentTarget.dataset.statsType;save('statsType',statsType);performanceLimit=20;pickedGame=null;render()});on('[data-toggle-estimate]',()=>{showEstimate=!showEstimate;render()});
 listen('#voiceToggle','change',e=>{voiceCoachEnabled=e.target.checked;save('voiceCoachEnabled',voiceCoachEnabled);if(!voiceCoachEnabled)stopPawnVoice()});
}

// Suppress the default double-click gesture on repeated move-control taps; normal clicks still fire.
document.addEventListener('dblclick',e=>{if(e.target?.closest?.('.controls, .moves, .board'))e.preventDefault()},{passive:false});
// Keyboard navigation for the review board.
document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if(page==='review'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();if(variation){if(e.key==='ArrowRight')variationForward();else variationBack()}else jumpMove(ply+(e.key==='ArrowRight'?1:-1))}else if(page==='lessons'&&lessonIdx>=0&&!['INPUT','TEXTAREA','SELECT','BUTTON'].includes(document.activeElement?.tagName)&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')lessonBack();else lessonForward()}});
document.addEventListener?.('click',e=>{const s=e.target.closest?.('[data-sq]');if(!s||s.closest('#stageHost'))return;const cell=document.querySelector('#app .board [data-cell="'+s.dataset.sq+'"]');if(!cell)return;const el=document.createElement('span');el.className='hl look pulse';cell.append(el);setTimeout(()=>el.remove(),1800)});
{const d=document.querySelector?.('#sheet');d?.addEventListener?.('click',e=>{const b=e.target.closest('button,a');if(e.target===d||b&&(!b.closest('[data-keep]')||b.hasAttribute('data-close')||b.hasAttribute('data-lesson-menu'))&&!b.dataset.sheet){sheet=null;if(d.open)d.close()}});d?.addEventListener?.('close',()=>{sheet=null})}
document.addEventListener?.('pointerdown',()=>{if(soundEnabled)audioContext()},{passive:true});
document.addEventListener?.('touchstart',()=>{},{passive:true}); // lets iOS show :active on buttons
async function boot(){const initial=await initializeStorage(games,reviews);games=newestFirst(initial.games);reviews=initial.reviews;storageReady=initial.durable;
 if(account.scope&&storageReady&&!read('priorGamesChecked',false)){
  try{
   const prior=await priorPlayerRecords(account.scope);
   const existing=new Map(games.map(g=>[gameKey(g),g]));
   const missing=prior.games.filter(g=>!existing.has(gameKey(g)));
   if(missing.length){await writeGames(missing);games=newestFirst([...games,...missing])}
   for(const [id,review] of Object.entries(prior.reviews)){
    reviews[id]=mergedReview(review,reviews[id]||{});await writeReview(id,reviews[id]);
   }
   save('priorGamesChecked',true);
  }catch(e){console.warn('Earlier account library:',e.message)}
 }
 if(storageReady){try{trainingRecords=mergeTraining(await readTrainingRecords(),trainingRecords);refreshTraining();save('trainingRecords',trainingRecords);for(const [id,data] of Object.entries(trainingRecords))writeTrainingRecord(id,data).catch(e=>console.warn('Puzzle storage:',e.message))}catch(e){console.warn('Puzzle restore:',e.message)}try{localStorage.removeItem(account.localKey('games'));localStorage.removeItem(account.localKey('reviews'))}catch{}}else storageNotice='Database unavailable; using existing browser storage.';profileCache=null;page='dashboard';autoRemaining=pendingReviews(games,reviews,username).length;render();cloudReady=true;ready=true;warm({games,reviews,username}).catch(()=>{});requestAutoSync();await cloud.sync();trainingHydrated=true;if(page==='puzzles'&&!puzzleGame&&!puzzleLobby)choosePuzzle();if(username&&current?.id==='sample'&&page==='review'){page='dashboard';autoRemaining=pendingReviews(games,reviews,username).length;render()}requestAutoSync();cloudInterval=setInterval(()=>{if(!document.hidden)cloudSchedule(0)},30000)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPawnVoice();clearTimeout(autoTimer);clearTimeout(chessTimer);chessTimer=null;if(autoRunning){stop=true;autoMessage='Analysis paused while the app is hidden';autoStatus()}else if(busy&&batch){stop=true;batchResume=true;save('batchResume',true);reviewStatus='Batch paused while the app is hidden';updateStatus()}}else{autoPaused=false;requestAutoSync();cloudNow();scheduleAuto()}});
window.addEventListener?.('online',()=>{requestAutoSync();cloudSchedule(0)});
window.addEventListener?.('focus',()=>{requestAutoSync();cloudSchedule(0)});
window.addEventListener?.('pageshow',e=>{requestAutoSync()});
if(navigator.standalone===true)document.documentElement.classList.add('ios-home-screen');
mountCoach(()=>{
 const board=document.querySelector('#app .board[data-fen]'),fen=board?.dataset.fen||null;
 const lesson=page==='lessons'&&lessonIdx>=0?lessons[lessonIdx]:null;
 const training=!!(lesson&&(recalling||lessonMode==='stages')||page==='puzzles'&&fen&&!puzzleDone);
 const title=lesson?.name||(page==='review'?'Game review':labels[page]);
 const help={dashboard:'Start with the card at the top. Your rating opens the graphs, and Today has three short tasks.',stats:'Slide along the graph to find a game, then open it. The buttons at the top change the time control and the period.',games:'Search by player or date, narrow the results by format, then tap a game to review its moves.',lessons:'Choose an opening to learn each move with the coach. Then recall it from memory, or play on against the engine.',puzzles:'Start a puzzle and play the strongest continuation. Ask for a hint if you get stuck.',settings:'Open a settings group to change analysis, board motion or sync preferences.'};
 const feedback=lesson?document.querySelector('.bubble p')?.textContent:page==='review'?document.querySelector('.coach-brief-copy')?.innerText:page==='puzzles'?puzzleFeedback:'';
 return {scope:[page,board?.dataset.boardKey,fen,lessonMode,recalling].join('|'),title,fen,training,side:page==='review'?sideCode():null,
  lesson:lesson?lesson.name+'. '+strip(lesson.idea):'',feedback:feedback||'',
  hint:lesson&&lessonMode==='guided'?strip(lesson.steps[lessonStep]?.[1]||''):training?'Check for forcing moves: checks, captures and threats.':'',
  pageHelp:help[page]||'Use the arrows to step through the game or Try moves to explore another continuation.',
  visibleText:(document.querySelector('#app .screen')?.innerText||'').slice(0,2200)};
},fen=>busy||pending||openingThinking?null:evalFen(fen,null,10),question=>{
 if(page==='puzzles'&&puzzleGame&&!puzzleDone&&!puzzleWaiting){
  const previouslyUsed=puzzleHints;
  const solution=/solution|best move|tell me the move|show me the move/i.test(question);
  if(solution)puzzleHints=3;
  else if(/hint|what should|next move/i.test(question))puzzleHints=Math.min(3,puzzleHints+1);
  if(puzzleHints!==previouslyUsed)render();
 }
});
boot().catch(e=>{trainingHydrated=true;console.warn(e);storageNotice='Game storage could not be loaded.';page='games';render()});
