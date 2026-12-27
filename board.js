import {Chess} from './chess.js';
import {applyMotion, motionSnapshot, planMotion, flipMotion, celebration} from './motion.js';

const files = 'abcdefgh';
const names = {p:'pawn', r:'rook', n:'knight', b:'bishop', q:'queen', k:'king'};
const samePosition = (a,b) => a.fen === b.fen && a.flipped === b.flipped;
const controllers = new WeakMap();

function attrs(el, source) {
  for (const {name} of Array.from(el.attributes)) if (!source.hasAttribute(name)) el.removeAttribute(name);
  for (const {name, value} of source.attributes) if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

// Patch the branch around the mounted board. The browser keeps focus, active
// animations and pointer capture on retained nodes throughout the update.
export function retainBoard(container, next, live, slot) {
  if (!live || !slot || live.dataset.boardKey !== slot.dataset.boardKey ||
      !container.contains(live) || !next.contains(slot)) return false;
  const branch = (root, leaf) => {
    const path = [];
    for (let el=leaf; el!==root; el=el.parentElement) path.unshift(el);
    return path;
  };
  const oldPath = branch(container, live), newPath = branch(next, slot);
  if (oldPath.length !== newPath.length || oldPath.some((el,i)=>el.tagName!==newPath[i].tagName)) return false;
  let parent = container;
  for (let i=0;i<oldPath.length;i++) {
    const keep=oldPath[i], wanted=newPath[i], children=[...wanted.parentElement.childNodes];
    const siblings=[...parent.childNodes], a=siblings.indexOf(keep), b=children.indexOf(wanted);
    function syncGroup(oldNodes, newNodes, anchor) {
      for (let j=0;j<Math.max(oldNodes.length,newNodes.length);j++) {
        const old=oldNodes[j], fresh=newNodes[j];
        if (!fresh) old.remove();
        else if (!old) parent.insertBefore(fresh,anchor);
        else if (!old.isEqualNode(fresh)) old.replaceWith(fresh);
      }
    }
    syncGroup(siblings.slice(0,a),children.slice(0,b),keep);
    syncGroup(siblings.slice(a+1),children.slice(b+1),null);
    if (keep===live) {
      const celebrate=keep.classList.contains('victory-pulse');
      attrs(keep,wanted);
      if (celebrate) keep.classList.add('victory-pulse');
      const prev=keep.querySelector('.board-arrows'), arrow=wanted.querySelector('.board-arrows');
      if (!arrow) prev?.remove();
      else if (!prev) keep.append(arrow);
      else if (!prev.isEqualNode(arrow)) prev.replaceWith(arrow);
    } else attrs(keep,wanted);
    parent=keep;
  }
  return true;
}

export class Board {
  constructor(host,{flipped=false,interactive=true,coords=true,element=null}={}) {
    this.el=element || document.createElement('div');
    if (!element) {this.el.className='board'; this.el.style.width='100%'; host.replaceChildren(this.el);}
    this.el.setAttribute('role','group');
    this.el.setAttribute('aria-label','Chess board');
    this.flipped=flipped; this.interactive=interactive; this.coords=coords;
    this.cells=new Map(); this.pieces=new Map(); this.sel=null;
    this.legal=null; this.onMove=null; this.onTap=null;
    this.cursor='e4';
    this.badges=[]; this.marks=[];
    for (let rank=1;rank<=8;rank++) for (const file of files) {
      const sq=file+rank, cell=document.createElement('button');
      cell.type='button'; cell.dataset.cell=sq;
      cell.className='sq '+((files.indexOf(file)+rank)%2?'dark':'light');
      this.cells.set(sq,cell); this.el.append(cell);
    }
    this.layout();
    this.bind();
  }
  xy(sq) {const f=files.indexOf(sq[0]), r=Number(sq[1])-1; return this.flipped?[7-f,r]:[f,7-r];}
  at(x,y) {return this.flipped?files[7-x]+(y+1):files[x]+(8-y);}
  layout() {
    for (const [sq,cell] of this.cells) {
      const [x,y]=this.xy(sq);
      cell.style.gridColumn=String(x+1); cell.style.gridRow=String(y+1);
      cell.querySelectorAll('.coord').forEach(label=>label.remove());
      for (const [show,kind,text] of [[x===0,'rank',sq[1]],[y===7,'file',sq[0]]]) if (this.coords && show) {
        const label=document.createElement('span');
        label.className='coord '+kind; label.textContent=text; cell.append(label);
      }
    }
    this.el.dataset.flipped=String(this.flipped);
  }
  flip(to,{animate=true,preserveArrows=false}={}) {
    if(this.flipped===to) return;
    this.cancelDrag(); this.flipped=to;
    if (!preserveArrows) this.clear();
    this.layout();
    if (animate) flipMotion(this.el,this.pieces);
  }
  set(fen,{dur=220,instant=false,externalMotion=false}={}) {
    const old=externalMotion?null:motionSnapshot(this.el);
    const changed=this.fen!==fen;
    if (changed) {
      this.cancelDrag(); this.unselect(); this.toppled?.cancel(); this.toppled=null;
      const plan=this.fen?planMotion(this.fen,fen):null;
      const next=new Map();
      const c=new Chess(fen);
      for (const [sq,cell] of this.cells) {
        const piece=c.get(sq);
        if (!piece) continue;
        const move=plan?.moves.find(m=>m.to===sq);
        let p=this.pieces.get(move?move.from:sq);
        if (!p || p.color!==piece.color || (!move && p.type!==piece.type)) p={el:document.createElement('img')};
        p.color=piece.color; p.type=piece.type;
        const src='pieces/'+p.color+p.type+'.png';
        if (p.el.getAttribute('src')!==src) {p.el.src=src; p.el.alt=''; p.el.className='piece'; p.el.draggable=false;}
        if (p.el.parentElement!==cell) cell.prepend(p.el);
        next.set(sq,p);
      }
      const retained=new Set(next.values());
      for (const p of this.pieces.values()) if (!retained.has(p)) p.el.remove();
      this.pieces=next; this.fen=fen; this.turn=c.turn(); this.el.dataset.fen=fen;
    }
    for (const [sq,cell] of this.cells) {
      const p=this.pieces.get(sq);
      const label=sq+(p?' '+(p.color==='w'?'white':'black')+' '+names[p.type]:'');
      if (cell.getAttribute('aria-label')!==label) cell.setAttribute('aria-label',label);
      cell.tabIndex=this.interactive&&this.cursor===sq?0:-1;
      if (this.interactive) cell.dataset.square=sq; else cell.removeAttribute('data-square');
      cell.style.touchAction=this.interactive&&p?.color===this.turn?'none':'manipulation';
    }
    if (!externalMotion && !instant && dur>0 && changed) applyMotion(old,this.el,true,dur);
  }
  mark(sq,cls) {
    const el=document.createElement('span');
    el.className='hl '+cls; el.setAttribute('aria-hidden','true');
    this.cells.get(sq)?.append(el); this.marks.push(el); return el;
  }
  unmark(cls) {const kinds=cls.split(' '); this.marks=this.marks.filter(el=>{
    if (!kinds.some(k=>el.classList.contains(k))) return true;
    el.remove(); return false;
  });}
  last(m) {this.unmark('last'); if (m) {this.mark(m.from,'last'); this.mark(m.to,'last');}}
  flash(sq) {const el=this.mark(sq,'look pulse'); setTimeout(()=>{el.remove(); this.marks=this.marks.filter(m=>m!==el);},1000);}
  badge(sq,name) {
    const el=document.createElement('span'); el.className='board-grade';
    const label=document.createElement('span'); label.className='grade-badge'; label.textContent=name;
    el.append(label); this.cells.get(sq)?.append(el); this.badges.push(el);
  }
  effect(sq,frames,options) {
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    return this.pieces.get(sq)?.el.animate?.(frames,options);
  }
  shake(sq) {this.effect(sq,[0,-7,7,-5,5,0].map(x=>({transform:'translateX('+x+'%)'})),{duration:250});}
  land(sq) {this.effect(sq,[{transform:'scale(1.08)'},{transform:'scale(.96)'},{transform:'none'}],{duration:170,delay:150});}
  topple(sq) {this.toppled?.cancel();this.toppled=this.effect(sq,[{transform:'rotate(0deg)'},{transform:'rotate(86deg)'}],{duration:550,delay:180,fill:'forwards',easing:'ease-in'});}
  burst(sq) {if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) celebration(this.el,false,this.cells.get(sq));}
  dots(list) {
    for (const [sq,cell] of this.cells) {
      cell.classList.toggle('target',list.includes(sq));
      cell.classList.toggle('capture',list.includes(sq)&&this.pieces.has(sq));
    }
  }
  arrow(from,to,kind='look') {
    const [x,y]=this.xy(from),[u,v]=this.xy(to);
    let layer=this.el.querySelector('.board-arrows');
    if (!layer) {layer=document.createElement('div'); layer.className='board-arrows'; layer.setAttribute('aria-hidden','true'); this.el.append(layer);}
    const arrow=document.createElement('i'); arrow.className='chess-arrow '+kind;
    arrow.style.cssText='left:'+((x+.5)*12.5)+'%;top:'+((y+.5)*12.5)+'%;width:'+Math.max(0,Math.hypot(u-x,v-y)*12.5-3)+'%;transform:translateY(-50%) rotate('+Math.atan2(v-y,u-x)+'rad)';
    layer.append(arrow);
  }
  clear() {this.el.querySelector('.board-arrows')?.remove(); this.badges.forEach(el=>el.remove()); this.badges=[]; this.unmark('right wrong look'); this.dots([]);}
  unselect() {this.sel=null; this.unmark('sel'); this.dots([]);}
  select(sq) {this.unselect(); const moves=this.legal?.(sq); if (!moves?.length) return false; this.sel=sq; this.mark(sq,'sel'); this.dots(moves); return true;}
  try(from,to,dragged) {const valid=Boolean(this.legal?.(from)?.includes(to)); this.unselect(); if (valid) this.onMove?.(from,to,dragged); return valid;}
  press(sq) {if (this.onTap) this.onTap(sq); else if (this.sel===sq) this.unselect(); else if (!(this.sel && this.try(this.sel,sq,false))) this.select(sq);}
  cancelDrag() {
    const drag=this.drag; this.drag=null;
    if (!drag) return;
    drag.ghost?.remove(); if (drag.ghost) drag.p.el.style.visibility='';
    drag.hover?.remove(); this.marks=this.marks.filter(el=>el!==drag.hover);
    if (this.el.hasPointerCapture?.(drag.id)) this.el.releasePointerCapture(drag.id);
  }
  bind() {
    const el=this.el;
    const hit=e=>{
      const r=el.getBoundingClientRect(), x=Math.floor(8*(e.clientX-r.left)/r.width), y=Math.floor(8*(e.clientY-r.top)/r.height);
      return x>=0 && x<8 && y>=0 && y<8?this.at(x,y):null;
    };
    el.addEventListener('click',e=>{
      if (!this.interactive || (e.detail && performance.now()<this.suppressUntil)) return;
      const sq=e.target.closest('[data-cell]')?.dataset.cell;
      if (sq) this.press(sq);
    });
    el.addEventListener('pointerdown',e=>{
      if (!this.interactive || !e.isPrimary || e.button!==0 || this.drag) return;
      this.suppressUntil=0;
      const sq=hit(e), p=this.pieces.get(sq);
      if (!p || !this.legal?.(sq)?.length) return;
      this.drag={sq,p,id:e.pointerId,x:e.clientX,y:e.clientY,fen:this.fen,flipped:this.flipped};
    });
    el.addEventListener('pointermove',e=>{
      const d=this.drag;
      if (!d || e.pointerId!==d.id) return;
      if (!d.ghost && Math.hypot(e.clientX-d.x,e.clientY-d.y)<6) return;
      if (!d.ghost) {
        el.setPointerCapture?.(d.id);
        const r=d.p.el.getBoundingClientRect();
        d.ghost=d.p.el.cloneNode(false); d.ghost.className='motion-fly';
        // Under a finger, lift the piece so it can be seen.
        d.ghost.style.cssText='width:'+r.width+'px;height:'+r.height+'px;transform:'+(e.pointerType==='mouse'?'translate(-50%,-50%) scale(1.15)':'translate(-50%,-105%) scale(1.5)');
        el.append(d.ghost); d.p.el.style.visibility='hidden';
      }
      e.preventDefault();
      const r=el.getBoundingClientRect(), sq=hit(e);
      d.ghost.style.left=(e.clientX-r.left)+'px'; d.ghost.style.top=(e.clientY-r.top)+'px';
      if (sq!==d.over) {this.unmark('cur'); d.over=sq; d.hover=sq && this.legal?.(d.sq)?.includes(sq)?this.mark(sq,'cur'):null;}
    });
    const finish=e=>{
      const d=this.drag;
      // A finger is captured by the square first. Moving that capture to the board fires this for the square: not the end of the drag.
      if (!d || e.pointerId!==d.id || (e.type==='lostpointercapture' && e.target!==el)) return;
      const to=hit(e), moved=Boolean(d.ghost), current=samePosition(this,d);
      this.cancelDrag();
      if (!moved) return;
      this.suppressUntil=performance.now()+350;
      if (current && e.type==='pointerup' && to && to!==d.sq) this.try(d.sq,to,true);
    };
    for (const type of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(type,finish);
    el.addEventListener('pointerleave',()=>{if (this.drag && !this.drag.ghost) this.cancelDrag();});
    el.addEventListener('keydown',e=>{
      if (!this.interactive) return;
      if (e.key==='Escape') {this.cancelDrag(); this.unselect(); return;}
      const v={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if (!v) return;
      e.preventDefault(); e.stopPropagation();
      const [x,y]=this.xy(e.target.closest('[data-cell]')?.dataset.cell || this.cursor);
      this.cells.get(this.cursor).tabIndex=-1;
      this.cursor=this.at(Math.max(0,Math.min(7,x+v[0])),Math.max(0,Math.min(7,y+v[1])));
      const cell=this.cells.get(this.cursor); cell.tabIndex=0; cell.focus();
    });
  }
}

export function updateBoard(el,view) {
  let board=controllers.get(el);
  if (!board) {board=new Board(el.parentElement,{element:el,flipped:view.flipped}); controllers.set(el,board);}
  board.interactive=view.interactive; board.flip(view.flipped,{animate:view.motion,preserveArrows:true});
  board.onTap=view.tap; board.legal=view.legal; board.onMove=view.move;
  board.set(view.fen,{externalMotion:true});
  for (const [sq,cls] of view.classes) {
    const cell=board.cells.get(sq);
    if (cell.className!==cls) cell.className=cls;
    const content=view.badge?.sq===sq?view.badge.html:'';
    if (cell.dataset.badge!==content) {
      cell.querySelector('.board-grade')?.remove();
      if (content) cell.insertAdjacentHTML('beforeend','<span class="board-grade">'+content+'</span>');
      cell.dataset.badge=content;
    }
  }
}
