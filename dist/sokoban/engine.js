(function(root){'use strict';
const levels=[
 {name:'第一箱奶',hint:'站在奶箱左边，向右推到圆形目标。',map:['#######','#.....#','#.@$o.#','#.....#','#######']},
 {name:'先上再右',hint:'先把上方奶箱向上推，再绕到右侧奶箱的左边。',map:['########','#......#','#..o...#','#..$...#','#.@.$o.#','#......#','########']},
 {name:'两边都要到',hint:'上面的奶箱往上，下面的奶箱往左；先找好发力位置。',map:['########','#..o...#','#..$...#','#......#','#o$..@.#','#......#','########']},
 {name:'等牛让个路',hint:'草地牛每三次行动换位。按等待也算行动，趁它离开通路推箱。',map:['#########','#.......#','#.@$..o.#','#.......#','#########'],cow:[[4,2],[4,1]]},
 {name:'奶站大搬家',hint:'每箱各有目的地，别推到墙角。草地牛占路时先等它换位。',map:['#########','#.......#','#..o.o..#','#..$.$..#','#.......#','#..@....#','#########'],cow:[[4,3],[4,2],[4,1]]}
];
const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
function create(index=0){const level=levels[index],h=level.map.length,w=level.map[0].length,s={index,w,h,walls:[],goals:[],boxes:[],player:0,steps:0,pushes:0,cowIndex:0,cowPath:(level.cow||[]).map(([x,y])=>y*w+x),history:[],won:false};level.map.forEach((row,y)=>[...row].forEach((c,x)=>{const i=y*w+x;if(c==='#')s.walls.push(i);if(c==='o')s.goals.push(i);if(c==='$')s.boxes.push(i);if(c==='@')s.player=i}));return s}
function snapshot(s){return{player:s.player,boxes:s.boxes.slice(),steps:s.steps,pushes:s.pushes,cowIndex:s.cowIndex,won:s.won}}
function cowAt(s){return s.cowPath.length?s.cowPath[s.cowIndex]:-1}
function step(s,dir,remember=true){if(s.won)return false;const d=dirs[dir];if(!d&&dir!=='wait')return false;let target=s.player,boxIndex=-1,beyond=-1;
 if(d){const x=s.player%s.w+d[0],y=Math.floor(s.player/s.w)+d[1];if(x<0||x>=s.w||y<0||y>=s.h)return false;target=y*s.w+x;if(s.walls.includes(target)||target===cowAt(s))return false;boxIndex=s.boxes.indexOf(target);if(boxIndex>=0){beyond=target+d[0]+d[1]*s.w;if(s.walls.includes(beyond)||s.boxes.includes(beyond)||beyond===cowAt(s)||beyond<0||beyond>=s.w*s.h)return false}}
 if(remember)s.history.push(snapshot(s));if(boxIndex>=0){s.boxes[boxIndex]=beyond;s.pushes++}s.player=target;s.steps++;
 if(s.cowPath.length&&s.steps%3===0){const next=(s.cowIndex+1)%s.cowPath.length,targetCow=s.cowPath[next];if(targetCow!==s.player&&!s.boxes.includes(targetCow))s.cowIndex=next}
 s.won=s.boxes.every(i=>s.goals.includes(i));return true;
}
function undo(s){const prev=s.history.pop();if(!prev)return false;Object.assign(s,prev);return true}
function deadlocked(s){return s.boxes.some(i=>!s.goals.includes(i)&&([[-1,-s.w],[-1,s.w],[1,-s.w],[1,s.w]].some(([a,b])=>s.walls.includes(i+a)&&s.walls.includes(i+b))))}
function solve(index,limit=100000){const start=create(index),queue=[{s:start,path:[]}],seen=new Set();for(let q=0;q<queue.length&&q<limit;q++){const {s,path}=queue[q];if(s.won)return path;for(const d of [...Object.keys(dirs),...(s.cowPath.length?['wait']:[])]){const n={...s,boxes:s.boxes.slice(),history:[]};if(!step(n,d,false)||deadlocked(n))continue;const key=[n.player,n.boxes.slice().sort((a,b)=>a-b).join(','),n.cowIndex,n.steps%3].join('|');if(seen.has(key))continue;seen.add(key);queue.push({s:n,path:path.concat(d)})}}return null}
const api={levels,dirs,create,step,undo,cowAt,deadlocked,solve};if(typeof module!=='undefined')module.exports=api;root.SokobanEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
