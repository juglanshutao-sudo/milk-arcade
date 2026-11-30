'use strict';
const fs = require('node:fs'), path=require('node:path'), vm=require('node:vm');
const dir=path.resolve(__dirname,'../dist/festival');
const families = [
  ['logic','机关解谜','#caddb3','lights slide8 nonogram pipe queens codebreak bridges latin hanoi waterjug mirrors pegsingle flowpair','💡 🧩 ▦ ⚙ ♛ 🔐 🌉 ▤ 🗼 🫗 🪞 ⦿ 🧵'],
  ['field','原野动作','#bcded2','snake flap lander orbit grapple dashlane fishing whack walljump boomerang ghostmaze asteroid dive','🐍 🪽 🚀 🪐 🪝 🛣️ 🎣 🔨 🧱 🪃 👻 ☄️ 🤿'],
  ['table','桌面对弈','#e6bdad','reversi connect4 mills mancala nim hex dotsboxes blackjack draft warbid liardice quoridor checkers','◑ ❹ ✣ 🥣 🪵 ⬢ ▧ 🂡 🃏 ⚑ 🎲 ▥ ⛀'],
  ['sports','运动场','#bcdae2','airhockey minigolf billiards bowling curling hoops ski hurdles penalty archery climb discus kayak','🏒 ⛳ 🎱 🎳 🥌 🏀 🎿 🏃 ⚽ 🎯 🧗 🥏 🛶'],
  ['workshop','经营工坊','#e6d3a3','harvest kitchen railway ferry powergrid factory market expedition bridgebuild auction beacon colony','🌾 🍳 🚂 ⛴️ ⚡ ⚙ 🏷️ 🧭 🏗️ 🔨 🔦 ⛺'],
  ['mind','脑力实验室','#d3c9e1','simon oddity shadow cipher balance tuning tangram constellation hourglass trace camera synthesis','🎹 🔎 ◐ 🔡 ⚖ 🎛️ ◩ ✨ ⏳ ✍ 📷 ⚗']
];
const catalog=[];
for(const [family,familyName,color,keys,marks] of families){
  const actual=new Map(),expected=keys.split(' '),symbols=marks.split(' ');
  vm.runInNewContext(fs.readFileSync(path.join(dir,'pack-'+family+'.js'),'utf8'),{registerGame:g=>{if(actual.has(g.id))throw Error('duplicate '+g.id); actual.set(g.id,g);}});
  if(actual.size!==expected.length||symbols.length!==expected.length)throw Error(family+' entry count');
  expected.forEach((id,i)=>{
    const g=actual.get(id);
    if(!g||typeof g.create!=='function'||!['name','type','foe','rule','controls'].every(k=>typeof g[k]==='string'&&g[k].trim()))throw Error('invalid '+id);
    const {name,type,foe,rule,controls}=g;
    catalog.push({id,name,type,foe,rule,controls,family,familyName,no:25+catalog.length,color,mark:symbols[i]});
  });
}
if(catalog.length!==76||new Set(catalog.map(g=>g.id)).size!==76)throw Error('invalid roster');
fs.writeFileSync(path.join(dir,'catalog.js'),'globalThis.MilkFestivalCatalog = '+JSON.stringify(catalog,null,2)+';\n');
const club=fs.readFileSync(path.join(dir,'../club.js'),'utf8');
const originals=vm.runInNewContext(club.slice(0,club.indexOf('const categories ='))+'\ngames.map(({name,url,desc,meta})=>({name,url,desc,meta}));',{MilkArt:{svg:()=>''}});
if(originals.length!==24)throw Error('original roster changed');
const groups=[['原版街机', originals.map((g,i)=>({no:i+1,name:g.name,rule:g.desc,controls:g.meta,url:'../'+g.url}))],
  ...families.map(([family,name])=>[name,catalog.filter(g=>g.family===family).map(g=>({...g,url:'./?game='+g.id}))])];
const esc=v=>String(v).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const toc=groups.map(([label,items],i)=>'<a href="#hall-'+i+'">'+label+' <small>'+items.length+'</small></a>').join('');
const html=groups.map(([label,items],i)=>'<section id="hall-'+i+'"><h2>'+label+' <small>'+String(items[0].no).padStart(3,'0')+'—'+String(items.at(-1).no).padStart(3,'0')+'</small></h2><ol start="'+items[0].no+'">'+items.map(g=>'<li><span class="no">'+String(g.no).padStart(3,'0')+'</span><div><h3><a href="'+esc(g.url)+'">'+esc(g.name)+'</a></h3><p>'+esc(g.rule)+'</p></div><a class="play" aria-label="试玩'+esc(g.name)+'" href="'+esc(g.url)+'">试玩</a></li>').join('')+'</ol></section>').join('');
fs.writeFileSync(path.join(dir,'guide.html'),'<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>100 种玩法手册 · 奶龙游戏厅</title><link rel="stylesheet" href="guide.css"><script src="../offline-links.js"></script></head><body><header><a href="../#games">← 返回游戏厅</a><a href="games-100.csv" download>下载玩法清单</a></header><main><h1>100 种玩法手册</h1><p class="intro">从一行规则挑一款游戏，点名称即可开玩。</p><label class="lookup"><span>查找玩法</span><input type="search" id="lookup" placeholder="输入编号、名称或规则" autocomplete="off"></label><output id="found" aria-live="polite"></output><nav aria-label="跳至分馆">'+toc+'</nav>'+html+'</main><script src="guide.js"></script></body></html>\n');
const csv=[['编号','分馆','游戏','玩法','操作或特色'],...groups.flatMap(([family,items])=>items.map(g=>[g.no,family,g.name,g.rule,g.controls]))];
fs.writeFileSync(path.join(dir,'games-100.csv'),'\uFEFF'+csv.map(row=>row.map(c=>'"'+String(c).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
