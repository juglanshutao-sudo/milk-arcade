(function(root){
'use strict';
const N=7,K=6;
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const typeOf=tile=>tile===null||tile===undefined?null:typeof tile==='object'?tile.type:tile;
const specialOf=tile=>tile&&typeof tile==='object'?tile.special||'':'';
const specialTile=(type,special)=>({type,special});
function adjacent(a,b){return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<N*N&&b<N*N&&Math.abs(a%N-b%N)+Math.abs(Math.floor(a/N)-Math.floor(b/N))===1}
function matches(g){
 const cells=new Set(),runs=[];let longest=0;
 for(let axis=0;axis<2;axis++)for(let a=0;a<N;a++){
  let start=0;const index=b=>axis?a+b*N:b+a*N;
  while(start<N){const first=index(start),v=typeOf(g[first]);let end=start+1;
   while(end<N&&v!==null&&specialOf(g[first])!=='bird'&&specialOf(g[index(end)])!=='bird'&&v===typeOf(g[index(end)]))end++;
   if(end-start>=3&&v!==null&&specialOf(g[first])!=='bird'){
    const line=[];for(let b=start;b<end;b++){cells.add(index(b));line.push(index(b))}
    runs.push({axis:axis?'column':'row',type:v,cells:line});longest=Math.max(longest,line.length);
   }start=end;
  }
 }
 // Connected runs represent one shape; disjoint matches create their own bonuses.
 const groups=[];
 for(const run of runs){const touching=groups.filter(g=>run.cells.some(i=>g.cells.includes(i)));
  if(!touching.length)groups.push({type:run.type,cells:run.cells.slice(),runs:[run]});
  else{const group=touching[0];group.runs.push(run);group.cells=[...new Set([...group.cells,...run.cells])];
   for(const other of touching.slice(1)){group.runs.push(...other.runs);group.cells=[...new Set([...group.cells,...other.cells])];groups.splice(groups.indexOf(other),1)}
  }
 }
 return{cells:[...cells],longest,runs,groups};
}
function swapped(g,a,b){const out=g.slice();[out[a],out[b]]=[out[b],out[a]];return out}
const rowCells=i=>Array.from({length:N},(_,c)=>Math.floor(i/N)*N+c);
const columnCells=i=>Array.from({length:N},(_,r)=>r*N+i%N);
function areaCells(i,radius=1){const out=[],row=Math.floor(i/N),col=i%N;for(let y=Math.max(0,row-radius);y<=Math.min(N-1,row+radius);y++)for(let x=Math.max(0,col-radius);x<=Math.min(N-1,col+radius);x++)out.push(y*N+x);return out}
function dominantType(g){const counts=Array(K).fill(0);for(const t of g)if(typeOf(t)!==null&&specialOf(t)!=='bird')counts[typeOf(t)]++;return counts.indexOf(Math.max(...counts))}
function colorCells(g,type){return g.map((t,i)=>typeOf(t)===type&&specialOf(t)!=='bird'?i:-1).filter(i=>i>=0)}
function specialEffect(g,i){const s=specialOf(g[i]);if(s==='row')return rowCells(i);if(s==='column')return columnCells(i);if(s==='bomb')return areaCells(i);if(s==='bird')return colorCells(g,dominantType(g));return[]}
function creations(g,m,preferred=[]){
 const out=[];
 for(const group of m.groups){
  const longest=group.runs.reduce((a,b)=>a.cells.length>=b.cells.length?a:b),crosses=group.cells.filter(i=>group.runs.filter(r=>r.cells.includes(i)).length>1);
  const special=longest.cells.length>=5?'bird':crosses.length?'bomb':longest.cells.length===4?longest.axis:'';
  if(!special)continue;
  const candidates=special==='bomb'?[...crosses,...preferred,...group.cells]:[...preferred,longest.cells[Math.floor(longest.cells.length/2)],...group.cells];
  const index=candidates.find(i=>group.cells.includes(i)&&!specialOf(g[i]));
  // An existing special must activate; never overwrite it with a newly earned one.
  if(index!==undefined)out.push({index,type:group.type,special});
 }
 return out;
}
function swapActivation(g,a,b){
 const sa=specialOf(g[a]),sb=specialOf(g[b]);if(!sa&&!sb)return null;
 if(sa==='bird'||sb==='bird'){
  const bird=sa==='bird'?a:b,other=bird===a?b:a,special=specialOf(g[other]);
  if(special==='bird')return{cells:Array.from({length:N*N},(_,i)=>i),overrides:new Map([[a,[]],[b,[]]]),transforms:[]};
  const targets=colorCells(g,typeOf(g[other]));
  return{cells:[bird,...targets],overrides:new Map([[bird,[]]]),transforms:special?targets.map(i=>({index:i,type:typeOf(g[i]),special})):[]};
 }
 if(!sa||!sb)return null;
 let cells=[];
 if(sa==='bomb'&&sb==='bomb')cells=areaCells(b,2);
 else if(sa==='bomb'||sb==='bomb'){
  const center=sa==='bomb'?a:b,r=Math.floor(center/N),c=center%N;
  for(let i=0;i<N*N;i++)if(Math.abs(Math.floor(i/N)-r)<=1||Math.abs(i%N-c)<=1)cells.push(i);
 }else cells=[...rowCells(b),...columnCells(b)];
 return{cells:[a,b,...cells],overrides:new Map([[a,[]],[b,[]]]),transforms:[]};
}
function resolve(g,m=matches(g),preferred=[],activation=null){
 const grid=g.slice(),created=activation?[]:creations(grid,m,preferred),protectedCells=new Set(created.map(s=>s.index));
 if(activation)for(const t of activation.transforms)grid[t.index]=specialTile(t.type,t.special);
 const queue=activation?activation.cells.slice():m.cells.slice(),clear=new Set(),triggered=[];
 for(let p=0;p<queue.length;p++){
  const i=queue[p];if(i<0||i>=N*N||grid[i]===null||clear.has(i)||protectedCells.has(i))continue;
  clear.add(i);const s=specialOf(grid[i]);if(s){triggered.push({index:i,special:s});queue.push(...(activation?.overrides.has(i)?activation.overrides.get(i):specialEffect(grid,i)))}
 }
 return{grid,cells:[...clear],created,triggered,longest:activation?0:m.longest};
}
function moveResult(g,a,b){const grid=swapped(g,a,b),activation=swapActivation(grid,a,b),m=matches(grid);if(!activation&&!m.cells.length)return null;return resolve(grid,m,[b,a],activation)}
function moves(g){const list=[];for(let a=0;a<N*N;a++)for(const b of [a%N<N-1?a+1:-1,a+N]){if(!adjacent(a,b))continue;const result=moveResult(g,a,b);if(result)list.push({a,b,cells:result.cells,longest:result.longest,value:award(result,1).points+result.created.length*180})}return list}
function newGrid(random){for(let trial=0;trial<100;trial++){const g=[];for(let i=0;i<N*N;i++){let choices=Array.from({length:K},(_,j)=>j).filter(v=>!(i%N>=2&&g[i-1]===v&&g[i-2]===v)&&!(i>=N*2&&g[i-N]===v&&g[i-N*2]===v));g.push(choices[Math.floor(random()*choices.length)])}if(moves(g).length)return g}throw Error('Cannot generate playable board')}
function collapse(g,random){const out=g.slice(),fresh=[];for(let col=0;col<N;col++){const kept=[];for(let row=N-1;row>=0;row--)if(out[row*N+col]!==null)kept.push(out[row*N+col]);for(let row=N-1;row>=0;row--){let v=kept[N-1-row];if(v===undefined){v=Math.floor(random()*K);fresh.push(row*N+col)}out[row*N+col]=v}}return{grid:out,fresh}}
function award(m,chain){const base=m.cells.length*100+(m.longest>=5?500:m.longest>=4?200:0);const points=Math.round(base*(1+.35*(chain-1))/10)*10;return{points,damage:points/10}}
class Board{
 constructor(seed,grid){this.random=rng(seed);this.grid=grid?grid.slice():newGrid(this.random);this.phase='idle';this.timer=0;this.chain=0;this.score=0;this.energy=0;this.cleared=0;this.maxChain=0;this.marked=[];this.fresh=[];this.created=[];this.version=0;this.last=null;this.shuffleCount=0;this.activation=null}
 trySwap(a,b){if(this.phase!=='idle'||!adjacent(a,b))return false;this.pair=[a,b];const candidate=swapped(this.grid,a,b),m=matches(candidate),activation=swapActivation(candidate,a,b);if(!activation&&!m.cells.length){this.phase='invalid';this.timer=.22;this.version++;return false}this.grid=candidate;this.activation=activation;this.phase='swap';this.timer=.16;this.chain=0;this.version++;return true}
 shuffle(){if(this.phase!=='idle')return false;
  let candidate=null;
  for(let n=0;n<200;n++){const g=this.grid.slice();for(let i=g.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[g[i],g[j]]=[g[j],g[i]]}if(!matches(g).cells.length&&moves(g).length){candidate=g;break}}
  if(!candidate){candidate=newGrid(this.random);const specials=this.grid.map(specialOf).filter(Boolean);specials.forEach((s,i)=>candidate[i]=specialTile(typeOf(candidate[i]),s))}
  this.grid=candidate;this.marked=[];this.created=[];this.fresh=Array.from({length:N*N},(_,i)=>i);this.phase='shuffle';this.timer=.3;this.shuffleCount++;this.version++;return true;
 }
 beginClear(){
  const m=matches(this.grid);if(!this.activation&&!m.cells.length){this.phase='idle';this.marked=[];this.fresh=[];this.created=[];if(!moves(this.grid).length)this.shuffle();this.version++;return null}
  const result=resolve(this.grid,m,this.chain===0&&this.pair?[this.pair[1],this.pair[0]]:[],this.activation);this.activation=null;this.grid=result.grid;this.created=result.created;this.chain++;this.maxChain=Math.max(this.maxChain,this.chain);this.marked=result.cells;this.phase='clear';this.timer=.32;
  this.last={...award(result,this.chain),chain:this.chain,count:result.cells.length,longest:result.longest,created:result.created,triggered:result.triggered};
  this.score+=this.last.points;this.cleared+=result.cells.length;this.energy=Math.min(100,this.energy+result.cells.length*5);this.version++;return this.last;
 }
 tick(dt){if(this.phase==='idle')return null;this.timer-=dt;if(this.timer>0)return null;switch(this.phase){
  case'invalid':case'shuffle':this.phase='idle';this.fresh=[];this.version++;return null;
  case'swap':return this.beginClear();
  case'clear':for(const i of this.marked)this.grid[i]=null;for(const s of this.created)this.grid[s.index]=specialTile(s.type,s.special);const c=collapse(this.grid,this.random);this.grid=c.grid;this.fresh=c.fresh;this.marked=[];this.created=[];this.phase='fall';this.timer=.25;this.version++;return null;
  case'fall':return this.beginClear();
 }return null}
}
const api={N,K,rng,typeOf,specialOf,specialTile,adjacent,matches,swapped,moves,newGrid,collapse,award,resolve,swapActivation,Board};
if(typeof module!=='undefined')module.exports=api;root.MatchEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
