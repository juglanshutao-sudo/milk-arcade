'use strict';
const assert=require('node:assert/strict');
const E=require('../dist/tetris/engine.js');
let count=0;const failures=[];
function test(name,fn){try{fn();count++;console.log('PASS',name)}catch(error){failures.push({name,error});console.error('FAIL',name,'—',error.message)}}
function filledExcept(hole,type='G'){return Array.from({length:E.W},(_,x)=>x===hole?null:type)}

test('7-bag gives each type exactly once per consecutive bag and is seeded',()=>{
 const a=new E.Board(728),b=new E.Board(728),seq=[];
 for(let i=0;i<70;i++){assert.equal(a.active.type,b.active.type);seq.push(a.active.type);a.spawn();b.spawn()}
 for(let start=0;start<seq.length;start+=7)assert.deepEqual([...seq.slice(start,start+7)].sort(),E.TYPES.slice().sort());
});
test('piece sequences stay fair despite noisy AI search and random garbage holes',()=>{
 const a=new E.Board(701),b=new E.Board(701);const observed=[];
 for(let i=0;i<56;i++){assert.equal(a.active.type,b.active.type,'sequence diverged at piece '+i);observed.push(a.active.type);b.grid=E.empty();b.over=false;assert(E.bestPlacement(b,4));b.addGarbage(1+(i%3));b.grid=E.empty();b.over=false;a.spawn();b.spawn()}
 for(let i=0;i<observed.length;i+=7)assert.equal(new Set(observed.slice(i,i+7)).size,7);
});
test('matrix rotations retain four occupied cells and return to their original shape',()=>{
 for(const type of E.TYPES){for(let r=0;r<4;r++)assert.equal(E.cells({type,x:0,y:0,r}).length,4);let m=E.matrix(type);for(let i=0;i<4;i++)m=E.rotateMatrix(m);assert.deepEqual(m,E.matrix(type));assert.deepEqual(E.rotateMatrix(E.rotateMatrix(E.matrix(type),1),-1),E.matrix(type))}
});
test('invalid moves preserve active piece and never wrap through a wall',()=>{
 const b=new E.Board(1);b.active={type:'O',x:0,y:4,r:0};const before={...b.active};assert.equal(b.shift(-1),false);assert.deepEqual(b.active,before);b.grid[4][2]='G';assert.equal(b.shift(1),false);assert.deepEqual(b.active,before);assert(E.collision(b.grid,{type:'O',x:9,y:4,r:0}));
});
test('ghost lands directly above floor or existing stack without mutating active state',()=>{
 const g=E.empty(),p={type:'O',x:4,y:-1,r:0};assert.equal(E.ghost(g,p).y,18);assert.equal(p.y,-1);g[17][4]='G';const q=E.ghost(g,p);assert.equal(q.y,15);assert(!E.collision(g,q));assert(E.collision(g,{...q,y:q.y+1}));
});
test('wall kick makes a legal I rotation beside the left wall',()=>{
 const g=E.empty(),p={type:'I',x:-2,y:4,r:1};assert(!E.collision(g,p));assert(E.collision(g,{...p,r:2}));const q=E.kick(g,p,1);assert(q);assert.equal(q.x,0);assert.equal(q.r,2);assert(!E.collision(g,q));
});
test('hold is available once per locked piece and saved piece returns unrotated',()=>{
 const b=new E.Board(72),first=b.active.type,next=b.queue[0];assert(b.hold());assert.equal(b.holdType,first);assert.equal(b.active.type,next);const state=JSON.stringify([b.holdType,b.active,b.queue]);assert.equal(b.hold(),false);assert.equal(JSON.stringify([b.holdType,b.active,b.queue]),state);b.hardDrop();assert(!b.holdUsed);assert(b.hold());assert.equal(b.active.type,first);assert.equal(b.active.r,0);assert.equal(b.active.y,-1);
});
test('all completed rows clear simultaneously while surviving rows keep order',()=>{
 const g=E.empty();g[19].fill('I');g[17].fill('T');g[16][2]='S';g[18][4]='L';const snapshot=JSON.stringify(g),r=E.clearLines(g);assert.deepEqual(r.rows,[17,19]);assert.equal(r.count,2);assert.equal(r.grid.length,E.H);assert.equal(r.grid[18][2],'S');assert.equal(r.grid[19][4],'L');assert(r.grid[0].every(x=>x===null));assert.equal(JSON.stringify(g),snapshot);
});
test('four-line clear awards score, damage, garbage and one lock event',()=>{
 const b=new E.Board(44);b.grid=E.empty();for(let y=16;y<20;y++)b.grid[y]=filledExcept(4);b.active={type:'I',x:2,y:16,r:1};const ev=b.lock();assert.equal(ev.lines,4);assert.equal(ev.damage,180);assert.equal(ev.garbage,3);assert.equal(ev.combo,1);assert.equal(b.score,800);assert.equal(b.lines,4);assert(b.grid.every(r=>r.every(v=>v===null)));assert.deepEqual(b.takeEvents(),[ev]);assert.deepEqual(b.takeEvents(),[]);
});
test('consecutive clearing pieces gain combo damage; no-clear placement resets combo without damage',()=>{
 const b=new E.Board(55);for(let turn=1;turn<=2;turn++){b.grid=E.empty();b.grid[19]=filledExcept(4);b.active={type:'I',x:2,y:16,r:1};const e=b.lock();assert.equal(e.lines,1);assert.equal(e.combo,turn);assert.equal(e.damage,turn===1?30:45)}
 b.grid=E.empty();b.active={type:'O',x:0,y:18,r:0};const e=b.lock();assert.equal(e.lines,0);assert.equal(e.combo,0);assert.equal(e.damage,0);assert.equal(E.damage(0,0),0);
});
test('gravity, soft-drop scoring and lock delay work independently',()=>{
 const b=new E.Board(5),y=b.active.y;b.tick(.69);assert.equal(b.active.y,y);b.tick(.02);assert.equal(b.active.y,y+1);const score=b.score;b.tick(.05,true);assert(b.active.y>y+1);assert(b.score>score);b.active={type:'O',x:0,y:18,r:0};b.lockClock=0;b.dropClock=0;const pieces=b.pieces;b.tick(.3);assert.equal(b.pieces,pieces);b.tick(.13);assert.equal(b.pieces,pieces+1);
});
test('garbage rows have one hole, shift stacks, and top-out on overflow',()=>{
 const b=new E.Board(11);b.grid[17][1]='T';b.addGarbage(2,6);assert.equal(b.grid[15][1],'T');for(const row of b.grid.slice(-2)){assert.equal(row.filter(v=>v===null).length,1);assert.equal(row[6],null)}assert(!b.over);b.grid[0][0]='Z';b.addGarbage(1,4);assert(b.over);
});
test('locking partly above the board ends the run and emits a top-out event',()=>{
 const b=new E.Board(20);b.active={type:'O',x:4,y:-1,r:0};assert.equal(b.lock(),null);assert(b.over);assert.deepEqual(b.takeEvents(),[{kind:'topout'}]);assert.equal(b.hardDrop(),null);assert.equal(b.shift(1),false);assert.equal(b.hold(),false);
});
test('AI suggestion follows a collision-free control path and reaches its promised landing',()=>{
 const b=new E.Board(99);for(let y=17;y<20;y++){for(let x=0;x<10;x++)if(x!==4&&x!==5)b.grid[y][x]='G'}
 const plan=E.bestPlacement(b);assert(plan);assert(!E.collision(b.grid,plan.piece));assert(E.collision(b.grid,{...plan.piece,y:plan.piece.y+1}));const expected={...plan.piece};for(const step of plan.path){const ok=step==='left'?b.shift(-1):step==='right'?b.shift(1):b.turn(step==='cw'?1:-1);assert(ok,'AI contains an invalid input')};assert.deepEqual(E.ghost(b.grid,b.active),expected);b.hardDrop();assert.equal(b.pieces,1);
});
test('AI completes 100 legal placements across long runs with consistent occupancy accounting',()=>{
 let completed=0;for(let seed=1;seed<=5&&completed<100;seed++){const b=new E.Board(seed);for(let turn=0;turn<100&&!b.over&&completed<100;turn++){const beforeCount=b.grid.flat().filter(v=>v!==null).length,plan=E.bestPlacement(b);if(!plan)break;assert(E.executePlacement(b,plan));const ev=b.takeEvents().find(e=>e.kind==='lock');assert(ev);assert.equal(b.grid.flat().filter(v=>v!==null).length,beforeCount+4-10*ev.lines);assert(b.grid.every(r=>r.length===10));completed++}}assert.equal(completed,100);
});
console.log(`${count} falling-block engine checks passed`);
if(failures.length){for(const failure of failures)console.error(failure.error.stack);process.exitCode=1}
