'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const {moves, show} = require('../dist/workshop/engine.js');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'dist/workshop');
const sections = ['空间机关','自然观察','线索推演','舞台工艺','远征竞技','生产调度'];
const games = new Map();
let currentFile;
const context = vm.createContext({registerGame(game) {
  if (games.has(game.id)) throw Error('重复编号 '+game.id);
  games.set(game.id, {...game,file:currentFile});
}});
for (const file of fs.readdirSync(path.join(dir,'packs')).filter(f=>f.endsWith('.js')).sort()) {
  currentFile=file;
  vm.runInContext(fs.readFileSync(path.join(dir,'packs',file),'utf8'),context,{filename:file});
}
function solve(g) {
  if (g.win(g.initial)) throw Error('起始即胜利');
  const nodes=[{state:g.initial,parent:-1,action:-1,branch:false}];
  const seen=new Set([JSON.stringify(g.initial)+'|0']);
  for(let head=0;head<nodes.length&&head<90000;head++){
    const node=nodes[head], options=moves(g,node.state).filter(x=>x.next);
    const fork=new Set(options.map(x=>JSON.stringify(x.next))).size>1;
    for(const m of options){
      const branch=node.branch||fork, key=JSON.stringify(m.next)+'|'+Number(branch);
      if(seen.has(key))continue;
      if(g.win(m.next)){
        if(!branch)continue;
        const replay=[m.index];let i=head;
        while(nodes[i].parent!==-1){replay.push(nodes[i].action);i=nodes[i].parent;}
        if(replay.length<2)throw Error('可在一步内完成');
        return replay.reverse();
      }
      seen.add(key);nodes.push({state:m.next,parent:head,action:m.index,branch});
    }
  }
  throw Error('未找到有有效分支的解');
}
// Fingerprint a rooted neighbourhood including wins, revisits and self-equivalent choices.
// Canonical subtrees are invariant to action names, their order and the spelling of state variables.
function fingerprint(g){
 const memo=new Map();
 function visit(state,depth,trail){
   const key=JSON.stringify(state), back=trail.indexOf(key);
   if(back>=0)return 'R'+(trail.length-back);
   if(g.win(state))return 'W';
   if(!depth)return '.';
   const cache=depth+'|'+trail.join('|')+'|'+key;
   if(memo.has(cache))return memo.get(cache);
   const outcomes=[...new Map(moves(g,state).filter(m=>m.next).map(m=>[JSON.stringify(m.next),m.next])).values()];
   const edges=outcomes.map(s=>visit(s,depth-1,[...trail,key])).sort();
   const hash=crypto.createHash('sha256').update('['+edges.join(',')+']').digest('hex').slice(0,18);
   memo.set(cache,hash);return hash;
 }
 return visit(g.initial,3,[]);
}
const entries=[], solutions={}, signatures=new Map(), errors=[], titles=new Set(), rules=new Set();
for(const g of [...games.values()].sort((a,b)=>a.id-b.id)){
 try{
  if(!Number.isInteger(g.id)||g.id<101||g.id>1000||!g.goal||!g.rule||!g.title||!Array.isArray(g.initial))throw Error('规则字段无效');
  if(titles.has(g.title)||rules.has(g.rule))throw Error('重复标题或规则');titles.add(g.title);rules.add(g.rule);
  const replay=solve(g);let state=g.initial;
  for(const i of replay){if(!show(g,state).length)throw Error('无盘面');state=moves(g,state)[i].next;if(!state)throw Error('回放中断');}
  if(!g.win(state))throw Error('回放未通关');
  const family=sections[Math.floor((g.id-101)/150)];
  entries.push({id:g.id,title:g.title,goal:g.goal,rule:g.rule,file:g.file,family,first:moves(g,g.initial).map(x=>x.name),par:replay.length});
  solutions[g.id]=replay;
  const sig=fingerprint(g);if(!signatures.has(sig))signatures.set(sig,[]);signatures.get(sig).push(g.id);
 }catch(e){errors.push([g.id,g.title,e.message]);}
}
const missing=Array.from({length:900},(_,i)=>i+101).filter(i=>!games.has(i));
if(errors.length||missing.length&&!process.argv.includes('--partial')){console.error(JSON.stringify({errors,missing},null,1));process.exitCode=1;}
if((!errors.length&&!missing.length)||process.argv.includes('--partial')){
 fs.writeFileSync(path.join(dir,'catalog.js'),'globalThis.WorkshopCatalog = '+JSON.stringify(entries)+';\n');
 fs.writeFileSync(path.join(root,'tests/workshop-replays.json'),JSON.stringify(solutions)+'\n');
 const quote=s=>'"'+String(s).replaceAll('"','""')+'"';
 const classic=fs.readFileSync(path.join(root,'dist/festival/games-100.csv'),'utf8').trimEnd();
 fs.writeFileSync(path.join(dir,'games.csv'),classic+'\n'+entries.map(e=>[e.id,e.family,e.title,e.goal,e.rule].map(quote).join(',')).join('\n')+'\n');
 const similar=[...signatures.values()].filter(x=>x.length>1);
 console.log(JSON.stringify({classic:100,rebuilt:entries.length,shortest:[Math.min(...entries.map(e=>e.par)),Math.max(...entries.map(e=>e.par))],similar},null,1));
}
