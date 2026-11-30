(function(root){'use strict';
const W=10,H=20;
const SHAPES={I:[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],O:[[1,1],[1,1]],T:[[0,1,0],[1,1,1],[0,0,0]],S:[[0,1,1],[1,1,0],[0,0,0]],Z:[[1,1,0],[0,1,1],[0,0,0]],J:[[1,0,0],[1,1,1],[0,0,0]],L:[[0,0,1],[1,1,1],[0,0,0]]};
const TYPES=Object.keys(SHAPES);
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function rotateMatrix(m,dir=1){const n=m.length;return Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>dir>0?m[n-1-x][y]:m[x][n-1-y]))}
function matrix(type,rotation=0){let m=SHAPES[type];for(let i=0;i<((rotation%4+4)%4);i++)m=rotateMatrix(m);return m}
function cells(p){let out=[];matrix(p.type,p.r).forEach((row,y)=>row.forEach((v,x)=>{if(v)out.push([x+p.x,y+p.y])}));return out}
function empty(){return Array.from({length:H},()=>Array(W).fill(null))}
function collision(grid,p){return cells(p).some(([x,y])=>x<0||x>=W||y>=H||(y>=0&&grid[y][x]!==null))}
function ghost(grid,p){const q={...p};while(!collision(grid,{...q,y:q.y+1}))q.y++;return q}
function clearLines(grid){const rows=[];for(let y=0;y<H;y++)if(grid[y].every(x=>x!==null))rows.push(y);const out=grid.filter((_,y)=>!rows.includes(y)).map(r=>r.slice());while(out.length<H)out.unshift(Array(W).fill(null));return{grid:out,rows,count:rows.length}}
function kick(grid,p,dir){const q={...p,r:(p.r+dir+4)%4};for(const [x,y] of [[0,0],[-1,0],[1,0],[-2,0],[2,0],[0,-1],[-1,-1],[1,-1],[0,-2]]){const test={...q,x:q.x+x,y:q.y+y};if(!collision(grid,test))return test}return null}
function damage(lines,combo){return ([0,30,70,120,180][lines]||0)+(lines>0?Math.max(0,combo-1)*15:0)}
class Board{
 constructor(seed=1){this.random=rng(seed^0x9e3779b9);this.bagRandom=rng(seed);this.grid=empty();this.queue=[];this.bag=[];this.holdType=null;this.holdUsed=false;this.active=null;this.over=false;this.lines=0;this.score=0;this.combo=0;this.pieces=0;this.dropClock=0;this.lockClock=0;this.lockResets=0;this.events=[];this.spawn();}
 fillQueue(){while(this.queue.length<7){const bag=TYPES.slice();for(let i=bag.length-1;i>0;i--){const j=Math.floor(this.bagRandom()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}this.queue.push(...bag)}}
 spawn(type){this.fillQueue();this.active={type:type||this.queue.shift(),x:3,y:-1,r:0};if(this.active.type==='O')this.active.x=4;this.dropClock=0;this.lockClock=0;this.lockResets=0;if(collision(this.grid,this.active))this.over=true;}
 shift(dx){if(this.over)return false;const p={...this.active,x:this.active.x+dx};if(collision(this.grid,p))return false;this.active=p;this.resetLock();return true}
 turn(dir=1){if(this.over)return false;const p=kick(this.grid,this.active,dir);if(!p)return false;this.active=p;this.resetLock();return true}
 resetLock(){if(this.lockClock>0&&this.lockResets<8){this.lockClock=0;this.lockResets++}}
 hold(){if(this.over||this.holdUsed)return false;const old=this.holdType;this.holdType=this.active.type;this.spawn(old||undefined);this.holdUsed=true;return true}
 down(){if(this.over)return false;const next={...this.active,y:this.active.y+1};if(collision(this.grid,next))return false;this.active=next;this.lockClock=0;return true}
 hardDrop(){if(this.over)return null;const p=ghost(this.grid,this.active);this.score+=(p.y-this.active.y)*2;this.active=p;return this.lock()}
 lock(){if(this.over)return null;let top=false;for(const [x,y] of cells(this.active)){if(y<0)top=true;else this.grid[y][x]=this.active.type}if(top){this.over=true;this.events.push({kind:'topout'});return null}const cleared=clearLines(this.grid);this.grid=cleared.grid;this.pieces++;this.holdUsed=false;this.combo=cleared.count?this.combo+1:0;this.lines+=cleared.count;const hit=damage(cleared.count,this.combo);this.score+=([0,100,300,500,800][cleared.count]||0)+Math.max(0,this.combo-1)*50;const ev={kind:'lock',lines:cleared.count,rows:cleared.rows,damage:hit,combo:this.combo,garbage:cleared.count>=2?cleared.count-1:0};this.events.push(ev);this.spawn();return ev}
 tick(dt,soft=false,gravity=.7){if(this.over)return;this.dropClock+=dt;const interval=soft?.045:gravity;while(this.dropClock>=interval){this.dropClock-=interval;if(this.down()){if(soft)this.score++}else break}if(collision(this.grid,{...this.active,y:this.active.y+1})){this.lockClock+=dt;if(this.lockClock>=.42)this.lock()}else this.lockClock=0}
 takeEvents(){const e=this.events;this.events=[];return e}
 addGarbage(lines,hole){if(this.over||lines<=0)return;lines=Math.min(lines,4);for(let n=0;n<lines;n++){if(this.grid[0].some(x=>x!==null)){this.over=true;return}this.grid.shift();const row=Array(W).fill('G');row[hole??Math.floor(this.random()*W)]=null;this.grid.push(row)}if(collision(this.grid,this.active))this.over=true}
}
function evaluate(grid,lines){let heights=[],holes=0;for(let x=0;x<W;x++){let first=H;for(let y=0;y<H;y++){if(grid[y][x]!==null&&first===H)first=y;else if(grid[y][x]===null&&first<H)holes++}heights.push(H-first)}let bump=0;for(let x=0;x<W-1;x++)bump+=Math.abs(heights[x]-heights[x+1]);return lines*9-heights.reduce((a,b)=>a+b,0)*.52-holes*8.5-bump*.38-Math.max(...heights)*.75}
function bestPlacement(board,randomness=0){if(board.over)return null;const seen=new Set(),queue=[{p:{...board.active},path:[]}],options=[];while(queue.length){const {p,path}=queue.shift(),key=p.x+','+p.y+','+p.r;if(seen.has(key))continue;seen.add(key);if(seen.size>800)break;const landing=ghost(board.grid,p),g=board.grid.map(r=>r.slice());let bad=false;for(const [x,y] of cells(landing)){if(y<0){bad=true;break}g[y][x]=landing.type}if(!bad){const c=clearLines(g);options.push({piece:landing,path,value:evaluate(c.grid,c.count)+(randomness?board.random()*randomness:0)})}for(const dx of [-1,1]){const q={...p,x:p.x+dx};if(!collision(board.grid,q))queue.push({p:q,path:[...path,dx<0?'left':'right']})}for(const dir of [-1,1]){const q=kick(board.grid,p,dir);if(q&&q.y>=-3)queue.push({p:q,path:[...path,dir<0?'ccw':'cw']})}}
 options.sort((a,b)=>b.value-a.value);return options[0]||null}
function executePlacement(board,placement){if(!placement)return false;for(const step of placement.path){if(step==='left')board.shift(-1);else if(step==='right')board.shift(1);else board.turn(step==='cw'?1:-1)}if(board.active.x!==placement.piece.x||board.active.r!==placement.piece.r)return false;board.hardDrop();return true}
const api={W,H,TYPES,SHAPES,rng,rotateMatrix,matrix,cells,empty,collision,ghost,clearLines,kick,damage,Board,evaluate,bestPlacement,executePlacement};if(typeof module!=='undefined')module.exports=api;root.MilkBlocks=api;
})(typeof globalThis!=='undefined'?globalThis:this);
