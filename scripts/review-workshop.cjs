'use strict';
// Group games with the same whole reachable graph signature, independent of theme, button order and state names.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {moves}=require('../dist/workshop/engine.js');
const dir=path.join(__dirname,'../dist/workshop/packs'),games=[];
const ctx=vm.createContext({registerGame:g=>games.push(g)});
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.js')).sort())vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx,{filename:f});
const hash=x=>crypto.createHash('sha256').update(x).digest('hex').slice(0,20);
function fingerprint(g){
 const states=[g.initial],seen=new Map([[JSON.stringify(g.initial),0]]),graph=[],reverse=[[]];
 for(let i=0;i<states.length;i++){
  if(states.length>650) return null;
  const edges=new Set();
  if(!g.win(states[i]))for(const {next} of moves(g,states[i])){
   if(!next)continue;const k=JSON.stringify(next);
   if(!seen.has(k)){seen.set(k,states.length);states.push(next);reverse.push([]);}
   edges.add(seen.get(k));
  }
  for(const j of edges)reverse[j].push(i);
  graph.push([...edges]);
 }
 let colors=states.map((s,i)=>(i===0?'root':'')+(g.win(s)?'W':'')+','+graph[i].length+','+reverse[i].length);
 for(let t=0;t<8;t++)colors=colors.map((c,i)=>hash(c+'/'+graph[i].map(j=>colors[j]).sort().join(',')+'/'+reverse[i].map(j=>colors[j]).sort().join(',')));
 return hash(colors[0]+':'+[...colors].sort().join(','));
}
const groups=new Map(),large=[];
for(const g of games){const key=fingerprint(g);if(key===null){large.push(g.id);continue;}if(!groups.has(key))groups.set(key,[]);groups.get(key).push([g.id,g.title]);}
const collisions=[...groups.values()].filter(g=>g.length>1);
console.log(JSON.stringify({tested:games.length,wholeGraph:games.length-large.length,aboveLimit:large,collisions},null,1));
if(collisions.length)process.exitCode=1;
