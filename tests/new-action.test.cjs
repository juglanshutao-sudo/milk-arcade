'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Stop = require('../dist/stopgo/engine.js');
const Stack = require('../dist/stack/engine.js');
const Patrol = require('../dist/patrol/engine.js');
const Territory = require('../dist/territory/engine.js');
const advance = (g, seconds) => { for(let t=0;t<seconds-1e-8;t+=.025)g.update(Math.min(.025,seconds-t)); };

test('stopgo: warning allows movement, settled red catches moving but not standing',()=>{
 const g=new Stop.Game();g.cows=[];g.signal='warn';g.signalTime=1;assert.equal(g.move(1,0),true);assert.equal(g.player.x,5);
 advance(g,.2);g.signal='red';g.signalTime=1.9;assert.equal(g.move(0,-1),false);assert.equal(g.hp,2);assert.deepEqual(g.player,{x:4,y:10});
 advance(g,1.3);assert.equal(g.hp,2);
});
test('stopgo: live traffic collides, hit grace prevents duplicate life loss',()=>{
 const g=new Stop.Game();g.player={x:4,y:8};g.cows=[{x:4,y:8,dir:1,speed:0}];g.update(.025);assert.equal(g.hp,2);
 g.player={x:4,y:8};g.update(.025);assert.equal(g.hp,2);advance(g,1.3);assert.equal(g.hp,1);
});
test('stopgo: three successful trips win and completed rounds cannot keep scoring',()=>{
 const g=new Stop.Game();g.cows=[];for(let i=0;i<3;i++){g.player.y=1;g.moveCD=0;g.signal='green';g.move(0,-1)}assert.equal(g.state,'won');assert.equal(g.round,3);assert.equal(g.score,1200);const score=g.score;g.move(0,-1);g.update(.05);assert.equal(g.score,score);
});
test('stopgo: third damage or timeout loses; new runs reset state',()=>{
 const g=new Stop.Game();for(let i=0;i<3;i++){g.inv=0;g.hurt('hit')}assert.equal(g.state,'lost');const timed=new Stop.Game();timed.time=119.99;timed.update(.025);assert.equal(timed.state,'lost');assert.equal(new Stop.Game().hp,3);
});

test('stack: overlap trims physically and immediate repeated drop is blocked',()=>{
 const g=new Stack.Game();g.current.x=255;assert.equal(g.drop(),true);assert.deepEqual(g.blocks[1],{x:255,w:260,y:1});assert.equal(g.current.w,260);assert.equal(g.drop(),false);assert.equal(g.level,1);
});
test('stack: three perfects widen a reduced platform, imperfect resets streak',()=>{
 const g=new Stack.Game();g.current.x=255;g.drop();for(let i=0;i<3;i++){g.cooldown=0;g.current.x=g.blocks.at(-1).x;g.drop()}assert.equal(g.streak,3);assert.equal(g.blocks.at(-1).w,280);assert.equal(g.last.expanded,true);
 g.cooldown=0;g.current.x=g.blocks.at(-1).x+20;g.drop();assert.equal(g.streak,0);assert.equal(g.blocks.at(-1).w,260);
});
test('stack: miss loses, twenty stable drops win, width never exceeds cap',()=>{
 const missed=new Stack.Game();missed.current.x=600;assert.equal(missed.drop(),false);assert.equal(missed.state,'lost');assert.equal(missed.level,0);
 const g=new Stack.Game();for(let i=0;i<20;i++){g.cooldown=0;g.current.x=g.blocks.at(-1).x;g.drop()}assert.equal(g.state,'won');assert.equal(g.level,20);assert.equal(g.blocks.at(-1).w,310);const count=g.blocks.length;g.drop();assert.equal(g.blocks.length,count);
});

test('patrol: hold progresses, release hides, fast route trades grace for speed',()=>{
 const safe=new Patrol.Game(1);safe.hold(true);advance(safe,1);assert.ok(Math.abs(safe.progress-8)<1e-6);safe.hold(false);advance(safe,1);assert.ok(Math.abs(safe.progress-8)<1e-6);
 const fast=new Patrol.Game(1);fast.setRoute('fast');fast.hold(true);advance(fast,1);assert.ok(Math.abs(fast.progress-13)<1e-6);assert.ok(fast.score>safe.score);fast.setRoute('safe');assert.equal(fast.route,'fast');
 safe.phase='watch';safe.phaseTime=3;advance(safe,1);assert.equal(safe.hp,3);
});
test('patrol: watch grace, detection penalty and final failure are real',()=>{
 const g=new Patrol.Game(1);g.progress=50;g.phase='watch';g.phaseTime=4;g.hold(true);advance(g,.4);assert.equal(g.hp,3);advance(g,.05);assert.equal(g.hp,2);assert.equal(g.progress,36);assert.equal(g.held,false);
 g.catchCooldown=0;g.caught();g.catchCooldown=0;g.caught();assert.equal(g.state,'lost');assert.equal(g.hp,0);
 const f=new Patrol.Game(1);f.setRoute('fast');f.progress=50;f.phase='watch';f.phaseTime=4;f.hold(true);advance(f,.2);assert.equal(f.progress,26);assert.equal(f.hp,2);
});
test('patrol: fake warning returns to away and true warning starts watch',()=>{
 const g=new Patrol.Game(1);g.random=()=>.1;g.nextPhase();assert.equal(g.phase,'warning');assert.equal(g.fake,true);g.nextPhase();assert.equal(g.phase,'away');g.random=()=>.9;g.nextPhase();g.nextPhase();assert.equal(g.phase,'watch');assert.equal(g.phaseAge,0);
});
test('patrol: finish at full delivery, time limit loses, frozen result does not accrue',()=>{
 const g=new Patrol.Game(1);g.progress=99.9;g.hold(true);g.update(.025);assert.equal(g.state,'won');assert.equal(g.progress,100);const score=g.score;advance(g,1);assert.equal(g.score,score);
 const timeout=new Patrol.Game(1);timeout.time=59.99;timeout.update(.025);assert.equal(timeout.state,'lost');
});

test('territory: leaving safe area records trail and self-cross costs one life',()=>{
 const g=new Territory.Game();g.player={x:17,y:12};g.setDirection(1,0);g.step();assert.deepEqual(g.trail,[Territory.index(18,12)]);g.step();g.setDirection(-1,0);g.step();assert.equal(g.hp,2);assert.equal(g.trail.length,0);assert.deepEqual(g.player,{x:15,y:12});
});
test('territory: closed loop claims enclosed cells while enemy region remains neutral',()=>{
 const g=new Territory.Game();g.player={x:17,y:10};g.setDirection(1,0);g.step();g.step();g.step();g.setDirection(0,1);g.step();g.step();g.step();g.setDirection(-1,0);g.step();g.step();g.step();
 assert.equal(g.captures,1);assert.equal(g.trail.length,0);assert.equal(g.grid[Territory.index(18,11)],1);assert.equal(g.grid[Territory.index(19,12)],1);assert.equal(g.grid[Territory.index(3,3)],0);assert.equal(g.percent,48/720*100);
});
test('territory: moving enemies cut unfinished line and invulnerability prevents duplicate hits',()=>{
 const g=new Territory.Game();g.player={x:20,y:12};g.trail=[Territory.index(18,12),Territory.index(19,12),Territory.index(20,12)];g.trailSet=new Set(g.trail);g.enemies=[{x:18,y:12,vx:0,vy:0,kind:'niulai'}];g.update(.025);assert.equal(g.hp,2);assert.equal(g.trail.length,0);g.fail('again');assert.equal(g.hp,2);
});
test('territory: enclosing a cat awards points and heals, 45% wins',()=>{
 const g=new Territory.Game();g.hp=2;g.grid.fill(1);g.grid[Territory.index(3,3)]=0;g.enemies=[{x:3,y:3,vx:0,vy:0}];g.cats=[{x:6,y:7,collected:false}];g.trail=[Territory.index(1,1)];g.trailSet=new Set(g.trail);g.capture();assert.equal(g.state,'won');assert.equal(g.cats[0].collected,true);assert.equal(g.hp,3);assert.ok(g.score>=1500);
});
test('territory: timer and third severed line lose; restart resets ownership',()=>{
 const g=new Territory.Game();g.time=119.99;g.update(.025);assert.equal(g.state,'lost');const hit=new Territory.Game();for(let i=0;i<3;i++){hit.inv=0;hit.fail('cut')}assert.equal(hit.state,'lost');assert.equal(new Territory.Game().percent,5);
});

function initUI(name,engineName,engine) {
 const noop=()=>{},gradient={addColorStop:noop};
 const ctx=new Proxy({}, {get:(o,k)=>k in o?o[k]:(k==='createLinearGradient'?()=>gradient:noop),set:(o,k,v)=>(o[k]=v,true)});
 const elements=new Map();function element(){return {dataset:{},classList:{toggle:noop},addEventListener:noop,setPointerCapture:noop,onclick:null,innerHTML:''};}
 const controls=element();controls.querySelector=(key)=>{if(!elements.has(key))elements.set(key,element());return elements.get(key)};controls.querySelectorAll=()=>[];
 const ui={canvas:element(),ctx,controls,running:false,paused:false,setSide:noop,setStats(v){this.stats=v},setStatus:noop,sound:noop,pointer:()=>({x:0,y:0}),tick(fn){this.frame=fn},finish(result){this.running=false;this.result=result}};
 const context={Arcade:{create(options){assert.match(options.theme,/^#/);return ui}},MilkArt:{svg:()=>'',draw:noop},window:{addEventListener:noop},[engineName]:engine,console,Math,Set,Date};
 Object.defineProperty(context,'location',{value:{href:'https://example.invalid/'+name},writable:false,configurable:false});
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist',name,'game.js'),'utf8'),context,{filename:name+'/game.js'});
 ui.frame(.025);ui.running=true;ui.onStart();ui.frame(.025);return ui;
}
for(const [name,key,engine]of [['stopgo','MilkStopGo',Stop],['stack','MilkStack',Stack],['patrol','MilkPatrol',Patrol],['territory','MilkTerritory',Territory]])test(name+': browser script initializes, draws, pauses time, and restarts',()=>{
 const ui=initUI(name,key,engine);assert.equal(ui.stats.length,3);ui.paused=true;const before=JSON.stringify(ui.stats);for(let i=0;i<200;i++)ui.frame(.025);assert.equal(JSON.stringify(ui.stats),before);ui.paused=false;ui.onStart();ui.frame(.025);assert.equal(ui.result,undefined);
});
