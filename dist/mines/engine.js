(function(root){
'use strict';
const LEVELS={easy:{name:'青青草地',size:9,mines:10},normal:{name:'迷雾花园',size:12,mines:24},hard:{name:'牛来禁区',size:16,mines:45}};
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
class Field{
 constructor(level='easy',seed=Date.now()){const c=LEVELS[level]||LEVELS.easy;this.level=level;this.size=c.size;this.mineCount=c.mines;this.total=this.size*this.size;this.cells=Array.from({length:this.total},()=>({mine:false,count:0,open:false,flag:false}));this.random=rng(seed);this.status='ready';this.generated=false;this.openCount=0;this.flags=0;this.exploded=-1;this.elapsed=0;this.version=0}
 neighbors(i){if(i<0||i>=this.total)return[];const x=i%this.size,y=Math.floor(i/this.size),a=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx>=0&&nx<this.size&&ny>=0&&ny<this.size)a.push(ny*this.size+nx)}return a}
 generate(first){const safe=new Set([first,...this.neighbors(first)]);const pool=Array.from({length:this.total},(_,i)=>i).filter(i=>!safe.has(i));for(let i=pool.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}for(const i of pool.slice(0,this.mineCount))this.cells[i].mine=true;for(let i=0;i<this.total;i++)this.cells[i].count=this.neighbors(i).filter(j=>this.cells[j].mine).length;this.generated=true;this.status='playing'}
 canAct(){return this.status==='ready'||this.status==='playing'}
 flag(i){if(!this.canAct()||i<0||i>=this.total||this.cells[i].open)return false;const c=this.cells[i];if(!c.flag&&this.flags>=this.mineCount)return false;c.flag=!c.flag;this.flags+=c.flag?1:-1;this.version++;return true}
 reveal(i){if(!this.canAct()||i<0||i>=this.total||this.cells[i].flag||this.cells[i].open)return[];if(!this.generated)this.generate(i);const c=this.cells[i];if(c.mine){c.open=true;this.exploded=i;this.status='lost';this.version++;return[i]}const opened=[],queue=[i],visited=new Set();while(queue.length){const p=queue.pop();if(visited.has(p))continue;visited.add(p);const cell=this.cells[p];if(cell.open||cell.flag||cell.mine)continue;cell.open=true;opened.push(p);this.openCount++;if(cell.count===0)queue.push(...this.neighbors(p))}this.checkWin();this.version++;return opened}
 chord(i){if(this.status!=='playing'||!this.cells[i]?.open||!this.cells[i].count)return[];const near=this.neighbors(i);if(near.filter(j=>this.cells[j].flag).length!==this.cells[i].count)return[];const opened=[];for(const n of near){opened.push(...this.reveal(n));if(this.status!=='playing')break}return opened}
 checkWin(){if(this.openCount===this.total-this.mineCount){this.status='won';for(const c of this.cells)if(c.mine)c.flag=true;this.flags=this.mineCount}}
 pause(){if(this.status!=='playing')return false;this.status='paused';this.version++;return true}
 resume(){if(this.status!=='paused')return false;this.status='playing';this.version++;return true}
 tick(dt){if(this.status==='playing'&&Number.isFinite(dt)&&dt>0)this.elapsed+=dt}
}
const api={LEVELS,rng,Field};if(typeof module!=='undefined')module.exports=api;root.MineEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
