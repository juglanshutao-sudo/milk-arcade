'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const DIST=path.resolve(__dirname,'../dist');
const originalRoutes=['tetris/','breakout/','survivor/','merge/','mines/','match/','thunder/','bubble/','jar/','stopgo/','bomber/','stack/','patrol/','pegs/','dice/','tower/','sokoban/','territory/','rhythm/','memory/','backpack/','rules/','ropes/','adventure/'];
const families = {
  logic: 'lights slide8 nonogram pipe queens codebreak bridges latin hanoi waterjug mirrors pegsingle flowpair',
  field: 'snake flap lander orbit grapple dashlane fishing whack walljump boomerang ghostmaze asteroid dive',
  table: 'reversi connect4 mills mancala nim hex dotsboxes blackjack draft warbid liardice quoridor checkers',
  sports: 'airhockey minigolf billiards bowling curling hoops ski hurdles penalty archery climb discus kayak',
  workshop: 'harvest kitchen railway ferry powergrid factory market expedition bridgebuild auction beacon colony',
  mind: 'simon oddity shadow cipher balance tuning tangram constellation hourglass trace camera synthesis'
};
const festivalRoute = id => 'festival/?game=' + id;
const newIds = Object.values(families).flatMap(ids => ids.split(' '));
const expectedRoutes = [...originalRoutes, ...newIds.map(festivalRoute)];
const read = file => fs.readFileSync(path.join(DIST, file), 'utf8');
let count=0;
function test(name,fn){fn();count++;console.log('PASS',name)}
function element(){const classes=new Set(['hidden']);return{innerHTML:'',textContent:'',href:'',classes,classList:{remove:name=>classes.delete(name),add:name=>classes.add(name),toggle(){}},setAttribute(){},scrollIntoView(){}}}
function loadHub(record){const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)};const ctx=vm.createContext({MilkArt:{svg:()=>'<svg></svg>',names:{}},document:{querySelectorAll:()=>[],getElementById:get,addEventListener(){}},localStorage:{getItem:()=>record===undefined?null:JSON.stringify(record),setItem(){}},matchMedia:()=>({matches:false})});vm.runInContext(read('festival/catalog.js'),ctx);vm.runInContext(read('club.js'),ctx);return{get,ctx}}
function listFiles(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?listFiles(path.join(dir,entry.name)):[path.join(dir,entry.name)])}
function localTarget(file,raw){if(!raw||/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(raw)||raw.includes('${'))return null;const clean=raw.split(/[?#]/,1)[0];if(!clean)return null;const target=path.resolve(raw.startsWith('/')?DIST:path.dirname(file),raw.startsWith('/')?'.'+clean:clean);assert(target===DIST||target.startsWith(DIST+path.sep),`${file}: reference escapes dist: ${raw}`);return target}

test('the hub renders 100 distinct canonical routes in published order', () => {
  const {get} = loadHub();
  const html = get('gameGrid').innerHTML;
  const links = [...html.matchAll(/<a\b[^>]*class="[^"]*game-card[^"]*"[^>]*href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(links, expectedRoutes);
  assert.equal(new Set(links).size, 100);
  for (const route of links) {
    const url = new URL(route, 'https://games.example/');
    assert.equal(url.origin, 'https://games.example');
    assert(fs.statSync(path.join(DIST, url.pathname.slice(1), 'index.html')).isFile(), route);
  }
});
test('all 76 catalog entries match executable registrations in their respective game packs', () => {
  const {ctx} = loadHub();
  const entries = Array.from(ctx.MilkFestivalCatalog);
  assert.deepEqual(entries.map(g => g.id), newIds);
  assert.deepEqual(entries.map(g => g.no), Array.from({length:76}, (_,i) => i + 25));
  assert.equal(new Set(entries.map(g => g.name)).size, 76);
  for (const [family, ids] of Object.entries(families)) {
    const registered = new Map();
    vm.runInNewContext(read('festival/pack-' + family + '.js'), {
      registerGame(game) {
        assert(!registered.has(game.id), 'duplicate registration ' + game.id);
        registered.set(game.id,game);
      }
    });
    assert.deepEqual([...registered.keys()].sort(), ids.split(' ').sort());
    for (const item of entries.filter(g => g.family === family)) {
      const game = registered.get(item.id);
      assert(game, 'wrong family for ' + item.id);
      assert.equal(typeof game.create, 'function', item.id);
      for (const field of ['name','foe','type','rule','controls']) {
        assert.equal(game[field], item[field], item.id + ' ' + field);
        assert.equal(typeof item[field], 'string');
        assert(item[field].trim().length > 0);
      }
    }
    assert.deepEqual(entries.filter(g => g.family === family).map(g => g.id), ids.split(' '));
  }
});
test('the 100-entry guide links to the same games in order and offers the full download', () => {
  const guide = read('festival/guide.html');
  const routes = [...guide.matchAll(/<a class="play"[^>]* href="([^"]+)"/g)].map(m => {
    const url = new URL(m[1], 'https://games.example/festival/guide.html');
    return url.pathname.slice(1) + url.search;
  });
  assert.deepEqual(routes, expectedRoutes);
  assert.match(guide, /href="games-100\.csv"[^>]*download/);
  const csv = read('festival/games-100.csv').trim().split(/\r?\n/);
  assert.equal(csv.length,101);
  const expectedNumbers = Array.from({length:100}, (_,i) => i+1);
  assert.deepEqual(csv.slice(1).map(row => Number(row.match(/^"(\d+)",/)[1])), expectedNumbers);
});
test('the homepage and festival shell load their catalog before their application scripts', () => {
  for (const [page, scripts] of [
    ['index.html',['assets.js','festival/catalog.js','club.js']],
    ['festival/index.html',['../assets.js','catalog.js','runner.js']]
  ]) {
    const tags = [...read(page).matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)].map(m=>m[1]);
    const order = tags.filter(src=>scripts.includes(src));
    assert.deepEqual(order,scripts,page);
  }
});
test('literal local HTML resources and linked directories exist under their nested routes',()=>{let checked=0;for(const file of listFiles(DIST).filter(f=>f.endsWith('.html'))){const source=fs.readFileSync(file,'utf8');for(const m of source.matchAll(/\b(?:src|href)\s*=\s*(["'])(.*?)\1/g)){const target=localTarget(file,m[2]);if(!target)continue;assert(fs.existsSync(target),`${path.relative(DIST,file)} missing ${m[2]}`);if(fs.statSync(target).isDirectory())assert(fs.existsSync(path.join(target,'index.html')),`${m[2]} has no index.html`);checked++}}assert(checked>=30,'resource scan must cover the whole arcade')});
test('CSS background resource URLs resolve relative to each stylesheet',()=>{for(const file of listFiles(DIST).filter(f=>f.endsWith('.css'))){for(const m of fs.readFileSync(file,'utf8').matchAll(/url\(\s*["']?([^)'"\s]+)["']?\s*\)/g)){const target=localTarget(file,m[1]);if(target)assert(fs.statSync(target).isFile(),`${path.relative(DIST,file)} missing ${m[1]}`)}}});
test('imported games, adventure and festival expose a labeled header return arrow to the arcade root',()=>{for(const route of ['match','thunder','adventure','festival']){const html=fs.readFileSync(path.join(DIST,route,'index.html'),'utf8');const header=html.match(/<header\b[^>]*>([\s\S]*?)<\/header>/)?.[1];assert(header,route+' header missing');const links=[...header.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];const home=links.find(m=>/\bhref=["']\.\.\/(?:#games)?["']/.test(m[1]));assert(home,route+' home link missing');assert(/返回游戏厅/.test(home[1]+home[2]),route+' home arrow has no label');assert(/←|&larr;|&#8592;/.test(home[2]),route+' home link is not a visible arrow')}});
test('legacy last-played links migrate to local routes, with or without trailing slash',()=>{for(const [url,route]of [['https://nailong-match-duel-1107.bakedtanager.chatgpt.site','match/'],['https://naiwa-thunder-rogue-1106.bakedtanager.chatgpt.site','thunder/']])for(const slash of ['', '/']){const {get}=loadHub({url:url+slash,name:'old'});assert.equal(get('continue').href,route);assert(!get('continue').classes.has('hidden'))}for(const route of expectedRoutes){const {get}=loadHub({url:route});assert.equal(get('continue').href,route)}const unknown=loadHub({url:'https://example.invalid/untrusted'});assert(unknown.get('continue').classes.has('hidden'));assert.equal(unknown.get('continue').href,'')});
test('shared character art anchors assets to the shared script rather than the game subpath',()=>{const sources=[];const ctx=vm.createContext({URL,Promise,window:{},document:{currentScript:{src:'https://arcade.example/assets.js'},baseURI:'https://arcade.example/tetris/'},Image:class{set src(v){sources.push(v);this.onload?.()}}});vm.runInContext(fs.readFileSync(path.join(DIST,'assets.js'),'utf8'),ctx);assert(sources.length>=16);assert(sources.every(src=>src.startsWith('https://arcade.example/')&&!src.includes('/tetris/')));assert(sources.includes('https://arcade.example/assets/cast/nailong-cutout.png'));for(const src of sources)assert(fs.statSync(path.join(DIST,new URL(src).pathname.slice(1))).isFile(),src);for(const key of ['hero','frog','egg','niulai','feidudu','banana','grassCow','crisp100','crispCry']){const svg=ctx.window.MilkArt.svg(key);assert(svg.includes('https://arcade.example/assets/'));assert(!svg.includes('/tetris/assets/'))}});
console.log(`${count} arcade integration checks passed`);
