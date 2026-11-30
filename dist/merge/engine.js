(function(root){
'use strict';
const SIZE=4;
function fold(line){const packed=line.filter(Boolean),out=[],merged=[],score={value:0};let i=0;while(i<packed.length){if(i+1<packed.length&&packed[i]===packed[i+1]){out.push(packed[i]*2);score.value+=packed[i]*2;merged.push(out.length-1);i+=2}else{out.push(packed[i]);i++}}while(out.length<SIZE)out.push(0);return{line:out,score:score.value,merged}}
function indices(direction,line){return Array.from({length:SIZE},(_,i)=>direction==='left'?line*SIZE+i:direction==='right'?line*SIZE+SIZE-1-i:direction==='up'?i*SIZE+line:(SIZE-1-i)*SIZE+line)}
function slide(grid,direction){if(!['left','right','up','down'].includes(direction))throw new Error('Invalid direction');if(grid.length!==SIZE*SIZE)throw new Error('Invalid grid');const next=grid.slice(),merged=[];let score=0;for(let line=0;line<SIZE;line++){const cells=indices(direction,line),r=fold(cells.map(i=>grid[i]));score+=r.score;r.line.forEach((v,j)=>next[cells[j]]=v);r.merged.forEach(j=>merged.push(cells[j]))}return{grid:next,changed:next.some((v,i)=>v!==grid[i]),score,merged}}
function available(grid){if(grid.some(x=>!x))return true;return ['left','up'].some(d=>slide(grid,d).changed)}
function spawn(grid,random=Math.random){const empty=grid.map((v,i)=>v?null:i).filter(i=>i!==null);if(!empty.length)return{grid:grid.slice(),index:-1};const index=empty[Math.min(empty.length-1,Math.floor(random()*empty.length))],out=grid.slice();out[index]=random()<.9?2:4;return{grid:out,index}}
function random(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
class Game{
 constructor(rng=Math.random){this.random=rng;this.reset()}
 reset(){this.grid=Array(16).fill(0);this.score=0;this.moves=0;this.undos=3;this.history=[];this.won=false;this.continuing=false;this.over=false;this.last={merged:[],fresh:-1,score:0};this.grid=spawn(spawn(this.grid,this.random).grid,this.random).grid}
 move(direction){if(this.over||this.won&&!this.continuing)return{changed:false};const r=slide(this.grid,direction);if(!r.changed){this.over=!available(this.grid);return{changed:false}}this.history.push({grid:this.grid.slice(),score:this.score,moves:this.moves,won:this.won,continuing:this.continuing});if(this.history.length>3)this.history.shift();const added=spawn(r.grid,this.random);this.grid=added.grid;this.score+=r.score;this.moves++;this.last={merged:r.merged,fresh:added.index,score:r.score};this.won=this.grid.some(x=>x>=2048);this.over=!available(this.grid);return{...r,grid:this.grid.slice(),fresh:added.index,won:this.won,over:this.over}}
 undo(){if(!this.undos||!this.history.length)return false;const old=this.history.pop();Object.assign(this,old);this.grid=old.grid.slice();this.undos--;this.over=false;this.last={merged:[],fresh:-1,score:0};return true}
 continue(){if(!this.won)return false;this.continuing=true;return true}
}
const api={SIZE,fold,indices,slide,available,spawn,random,Game};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MilkMerge=api;
})(typeof globalThis!=='undefined'?globalThis:this);
