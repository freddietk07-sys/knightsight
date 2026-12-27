/* Shared pieces of the interface. Everything here returns HTML or draws into a host; no app state. */
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ic={
 vol:I('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),mute:I('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 10l4.5 4.5M20.5 10L16 14.5"/>'),
 flip:I('<path d="M8 4v15l-3.5-3.5M16 20V5l3.5 3.5"/>'),back:I('<path d="M15 5l-7 7 7 7"/>'),next:I('<path d="M9 5l7 7-7 7"/>'),close:I('<path d="M6 6l12 12M18 6L6 18"/>'),
 more:I('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.6"/>'),gear:I('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.3"/><circle cx="8" cy="17" r="2.3"/>'),
 bulb:I('<path d="M9.5 18h5M10.5 21h3M12 3a6.3 6.3 0 0 0-3.8 11.3c.8.6 1.3 1.2 1.3 2.2h5c0-1 .5-1.6 1.3-2.2A6.3 6.3 0 0 0 12 3z"/>'),
 refresh:I('<path d="M20 11a8 8 0 0 0-14.5-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.5 4L20 15M20 20v-5h-5"/>'),clock:I('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>'),
 down:I('<path d="M6 9l6 6 6-6"/>'),warn:I('<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>'),check:I('<path d="M5 12.5l4.5 4.5L19 7"/>'),
 dashboard:I('<path class="fillme" d="M4 11l8-7 8 7v8.5H4z"/>'),games:I('<rect class="fillme" x="4" y="4" width="16" height="16" rx="3"/><path d="M8 14l3-3 2 2 3-4"/>'),
 puzzles:I('<path class="fillme" d="M4 7h5a2.6 2.6 0 1 1 5 0h6v5a2.6 2.6 0 1 0 0 5v3H4z"/>'),
 lessons:I('<path class="fillme" d="M12 7C9.5 5 6.5 5 3.5 5.7v12.8c3-.7 6-.7 8.5 1.3 2.5-2 5.5-2 8.5-1.3V5.7C17.500 5 14.500 5 12 7zM12 7v12.5"/>'),
 stats:I('<path d="M4 20V4M4 20h16"/><path class="fillme" d="M7.5 17v-4h3v4zM12 17V9.500h3V17zM16.500 17V6h3v11z"/>')};
export const MARK='<svg class="mark" viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" rx="20" fill="var(--act)"/><path d="M22 66c-2-8 4-12 9-14 4-5 4-9 4-14h10c0 5 0 9 4 14 5 2 11 6 9 14z" fill="var(--on-act)"/><circle cx="40" cy="26" r="14" fill="var(--on-act)"/></svg>';

const TICK='M7 12.5l3.4 3.4L17.5 8.5';
const G={Brilliant:['#1d9a92','!!'],Great:['#3f78c4','!'],Best:['#2f8f4e',TICK],Excellent:['#4b9a45','+'],Good:['#6f9a67','M12 12h.01'],Tricky:['#8a63c9','M12 6.5l5.500 5.500-5.500 5.500-5.500-5.500z'],Miss:['#c65a92','M8 16l8-8M10 8h6v6'],Book:['#a8794f','M12 8c-2-1.6-4-1.6-6-1v9.6c2-.6 4-.6 6 1 2-1.6 4-1.6 6-1V7c-2-.6-4-.6-6 1v9.6'],Inaccuracy:['#d9a414','?!'],Mistake:['#dd7d2a','?'],Blunder:['#cf4634','??'],Works:['#2f7fc4',TICK],Wrong:['#cf4634','M8 8l8 8M16 8l-8 8']};
export function gradeIcon(name,size='100%'){const [c,g]=G[name]||G.Good;return `<svg viewBox="0 0 24 24" aria-hidden="true" width="${size}" height="${size}"><circle cx="12" cy="12" r="11.4" fill="${c}" stroke="#fff" stroke-width="1.2"/>${g[0]==='M'?`<path d="${g}" fill="none" stroke="#fff" stroke-width="${name==='Good'?5:2.6}" stroke-linecap="round" stroke-linejoin="round"/>`:`<text x="12" y="16.8" text-anchor="middle" font-family="inherit" font-size="${g.length>1?12.5:15}" font-weight="700" fill="#fff">${g}</text>`}</svg>`}

export const PAWN=(mood='calm',cls='')=>`<svg class="pawn ${cls}" data-mood="${mood}" viewBox="0 0 80 104" aria-hidden="true"><g class="body"><path d="M12 100c-3-10 5-17 13-20 5-7 6-14 5-22h20c-1 8 0 15 5 22 8 3 16 10 13 20z" fill="#f7f1dc" stroke="#2a2f2b" stroke-width="3.4" stroke-linejoin="round"/><rect x="21" y="52" width="38" height="10" rx="5" fill="#f4b740" stroke="#2a2f2b" stroke-width="3.4"/><path d="M19 90h42" stroke="#d8ceb0" stroke-width="4" stroke-linecap="round"/><circle cx="40" cy="31" r="24" fill="#f7f1dc" stroke="#2a2f2b" stroke-width="3.4"/><g class="lid" fill="#2a2f2b"><ellipse cx="31" cy="30" rx="3.3" ry="4.6"/><ellipse cx="49" cy="30" rx="3.3" ry="4.6"/></g><g fill="none" stroke="#2a2f2b" stroke-width="2.8" stroke-linecap="round"><path class="m m-calm" d="M34 41q6 4 12 0"/><path class="m m-happy" d="M31 39q9 11 18 0z" fill="#cf4634"/><g class="m m-think"><path d="M35 42h9"/><path d="M27 22q4-3 8-1M45 20q4-2 8 2"/></g><g class="m m-oh"><ellipse cx="40" cy="42.5" rx="3.6" ry="4.4"/><path d="M26 22l8-3M54 22l-8-3"/></g></g><path class="crown" d="M24 12l-3-17 10 8 9-13 9 13 10-8-3 17z" fill="#f4b740" stroke="#2a2f2b" stroke-width="3.2" stroke-linejoin="round" transform="translate(0 4)"/></g></svg>`;

/* Coach text marks squares as [e5]. rich() makes them tappable, strip() leaves plain words. */
export const strip=t=>String(t??'').replace(/\[([a-h][1-8])\]/g,'$1');
export const rich=t=>esc(t).replace(/\[([a-h][1-8])\]([.,;:!?]?)/g,'<span class="nb"><button type="button" class="sqref" data-sq="$1">$1</button>$2</span>');
export const btn=(label,attrs='',cls='')=>`<button class="btn ${cls}" ${attrs}><span>${label}</span></button>`;
export const top=(title,right='',back='')=>`<header class="top">${back?`<button class="icon" ${back} aria-label="Back">${ic.close}</button>`:''}${title}${right}</header>`;
export const coach=(html,{tag='',tone='',mood='calm',ask=false,cls=''}={})=>`<div class="coach">${ask?`<button class="askme" data-ask-coach aria-label="Ask the coach">${PAWN(mood)}<i>?</i></button>`:PAWN(mood)}<div class="bubble"><div class="in">${tag?`<div class="tag t-${tone}">${tag}</div>`:''}<p class="${cls}" role="status">${html}</p></div></div></div>`;
export const finish=(title,text,kind='')=>`<div class="finish ${kind}"><i>${kind==='shown'?ic.next:title==='Checkmate'?'#':ic.check}</i><span><strong>${esc(title)}</strong>${text}</span></div>`;
export const task=(tile,piece,title,text,attrs,end='')=>`<button class="task" ${attrs}><span class="tile ${tile}"><img alt="" src="pieces/${piece}.png"></span><span><b>${title}</b><p>${text}</p></span>${end}</button>`;
export const row=(title,note,control)=>`<label class="row"><span><b>${title}</b>${note?`<small>${note}</small>`:''}</span>${control}</label>`;
export const toggle=(id,on)=>`<input class="switch" type="checkbox" role="switch" id="${id}" ${on?'checked':''}>`;
export const fold=(key,title,html,open=false)=>`<details class="fold" data-fold="${key}" ${open?'open':''}><summary>${title}</summary><div>${html}</div></details>`;
export const wdl=(w,d,l)=>`<span class="wdl" role="img" aria-label="${w} won, ${d} drawn, ${l} lost"><i style="flex:${w}"></i><i style="flex:${d}"></i><i style="flex:${l}"></i></span>`;

/* A still picture of a position, for cards and lists. */
const F='abcdefgh';
export function picture(fen,{flipped=false,arrow=null}={}){
 const at=s=>{const f=F.indexOf(s[0]),r=+s[1]-1;return flipped?[7-f,r]:[f,7-r]},tf=s=>{const [x,y]=at(s);return `transform:translate(${x*100}%,${y*100}%)`};
 let p='',a='';fen.split(' ')[0].split('/').forEach((rank,i)=>{let f=0;for(const ch of rank){if(+ch)f+=+ch;else{p+=`<div class="pc" style="${tf(F[f]+(8-i))}"><img alt="" draggable="false" src="pieces/${ch<'a'?'w':'b'}${ch.toLowerCase()}.png"></div>`;f++}}});
 if(arrow){const [x1,y1]=at(arrow[0]).map(v=>v*10+5),[x2,y2]=at(arrow[1]).map(v=>v*10+5),t=Math.atan2(y2-y1,x2-x1),h=d=>`${x2-4*Math.cos(t+d)} ${y2-4*Math.sin(t+d)}`,k=arrow[2]||'look';a=`<svg class="layer" viewBox="0 0 80 80"><path class="arrow ${k}" d="M${x1} ${y1}L${x2} ${y2}"/><path class="ah ${k}" d="M${h(.65)}L${x2} ${y2}L${h(-.65)}"/></svg>`}
 return `<div class="bd static" aria-hidden="true"><div class="layer">${p}</div>${a}</div>`}

export const when=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:t<Date.now()-300*864e5?'numeric':undefined}):'';
export const spark=(v,w=160,h=64)=>{if(v.length<2)return '';const lo=Math.min(...v),hi=Math.max(...v)+.01;return 'M'+v.map((x,i)=>`${(i/(v.length-1)*w).toFixed(1)} ${(h-4-(x-lo)/(hi-lo)*(h-8)).toFixed(1)}`).join('L')};

/* Line graph you can slide along. series: [{points:[{t,v,…}],cls}], the last one is the main line. */
export function chart(host,series,{height=200,unit='',pick=null,at=null}={}){
 const W=host.clientWidth||340,L=36,R=W-8,T=10,B=height-22,main=series.at(-1).points,all=series.flatMap(s=>s.points);
 let vmin=Infinity,vmax=-Infinity,t0=Infinity,t1=-Infinity;for(const p of all){vmin=Math.min(vmin,p.v);vmax=Math.max(vmax,p.v);t0=Math.min(t0,p.t);t1=Math.max(t1,p.t)}
 const step=unit?5:[25,50,100,200,500].find(s=>(vmax-vmin)/s<=5)||1000,lo=Math.floor(vmin/step)*step,hi=Math.max(lo+step,Math.ceil(vmax/step)*step);
 const X=t=>t1>t0?L+(t-t0)/(t1-t0)*(R-L):R,Y=v=>B-(v-lo)/(hi-lo)*(B-T),every=Math.max(1,Math.ceil((hi-lo)/step/4)),ticks=[];for(let v=lo;v<=hi;v+=step*every)ticks.push(v);
 const thin=p=>{const k=Math.ceil(p.length/(W*1.2));return p.filter((_,i)=>i%k===0||i===p.length-1)},path=p=>'M'+thin(p).map(q=>X(q.t).toFixed(1)+' '+Y(q.v).toFixed(1)).join('L'),last=main.at(-1);
 host.innerHTML=`<svg width="${W}" height="${height}" role="img" aria-label="Graph from ${Math.round(main[0].v)}${unit} to ${Math.round(last.v)}${unit}">${ticks.map(v=>`<line x1="${L}" x2="${R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${v}</text>`).join('')}<text x="${L}" y="${height-4}">${when(t0)}</text><text x="${R}" y="${height-4}" text-anchor="end">${when(t1)}</text><g class="reveal"><path d="${path(main)}L${X(last.t)} ${B}L${X(main[0].t)} ${B}z" class="fillg"/>${series.map(s=>`<path d="${path(s.points)}" class="ln ${s.cls}"/>`).join('')}</g><line class="cur" y1="${T}" y2="${B}" style="opacity:0"/><circle class="pt" r="5" cx="${X(last.t)}" cy="${Y(last.v)}"/></svg>`;
 if(!pick)return;
 const line=host.querySelector('.cur'),dot=host.querySelector('.pt');let on=false,index=main.length-1;
 const set=(i,tell=true)=>{index=Math.max(0,Math.min(main.length-1,i));const p=main[index],x=X(p.t);line.setAttribute('x1',x);line.setAttribute('x2',x);line.style.opacity=1;dot.setAttribute('cx',x);dot.setAttribute('cy',Y(p.v));host.setAttribute('aria-valuenow',index+1);if(tell)pick(p)};
 const near=e=>{const x=e.clientX-host.getBoundingClientRect().left;let b=0,d=1e9;main.forEach((p,i)=>{const q=Math.abs(X(p.t)-x);if(q<d){d=q;b=i}});set(b)};
 host.style.touchAction='pan-y';host.tabIndex=0;for(const [k,v] of [['role','slider'],['aria-label','Games on this graph'],['aria-valuemin',1],['aria-valuemax',main.length],['aria-valuenow',main.length]])host.setAttribute(k,v);
 host.onpointerdown=e=>{on=true;host.setPointerCapture(e.pointerId);near(e)};host.onpointermove=e=>{if(on)near(e)};host.onpointerup=host.onpointercancel=()=>{on=false};
 host.onkeydown=e=>{const v={ArrowLeft:-1,ArrowRight:1}[e.key];if(v){e.preventDefault();e.stopPropagation();set(index+v)}};
 if(at!=null){const i=main.findIndex(p=>p.key===at);if(i>=0)set(i,true)}
}
