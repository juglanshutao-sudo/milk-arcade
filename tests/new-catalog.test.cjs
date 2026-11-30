'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const DIST=path.join(__dirname,'../dist');
const newRoutes=['bubble','jar','stopgo','bomber','stack','patrol','pegs','dice','tower','sokoban','territory','rhythm','memory','backpack','rules','ropes'];
let passed=0;function test(name,fn){fn();passed++;console.log('PASS',name)}
function element(){const attrs={},classes=new Set();return{innerHTML:'',textContent:'',value:'',href:'',dataset:{},attrs,classes,classList:{remove:k=>classes.delete(k),add:k=>classes.add(k),toggle(k,on){if(on===undefined? !classes.has(k):on)classes.add(k);else classes.delete(k)}},setAttribute(k,v){attrs[k]=v},scrollIntoView(){},addEventListener(type,fn){this['on'+type]=fn}}}
function context(file, record = null, query = '') {
  const nodes = new Map(), listeners = new Map();
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  const filters = ['all','new','festival','versus','action','puzzle','strategy'].map(key => Object.assign(element(),{dataset:{filter:key}}));
  const labFilters = ['all','first','light','strategy'].map(key => Object.assign(element(),{dataset:{labFilter:key}}));
  const location = new URL('https://games.example/' + query);
  const store = new Map(record ? [['milkArcadeLast', JSON.stringify(record)]] : []);
  const ctx = vm.createContext({
    URL, URLSearchParams, location, history:{replaceState(_state,_title,url){ location.href = url.href; }},
    MilkArt:{svg:k=>`<svg data-key="${k}"></svg>`,names:{hero:'奶龙',penguin:'咕咕嘎嘎',grassCow:'草地牛',kangaroo:'负手袋鼠'}},
    document:{
      getElementById:get, querySelectorAll:s=>s==='[data-filter]'?filters:s==='[data-lab-filter]'?labFilters:[],
      addEventListener(type,callback){listeners.set(type,[...(listeners.get(type)||[]),callback]);}
    },
    localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)},matchMedia:()=>({matches:false})
  });
  if(file === 'club.js') vm.runInContext(fs.readFileSync(path.join(DIST,'festival/catalog.js'),'utf8'),ctx);
  vm.runInContext(fs.readFileSync(path.join(DIST,file),'utf8'),ctx);
  return {ctx,get,filters,labFilters,store,location,click(link){
    for(const fn of listeners.get('click') || []) fn({target:{closest:selector=>selector==='.game-link'?link:null}});
  }};
}
function cardRoutes(html){return [...html.matchAll(/<a class="game-card game-link" href="([^"]+)"/g)].map(m=>m[1])}
test('all 100 cards preserve the original 24 and append the six halls exactly once',()=>{const {get}=context('club.js');const routes=cardRoutes(get('gameGrid').innerHTML);assert.equal(routes.length,100);assert.equal(new Set(routes).size,100);assert.deepEqual(routes.slice(0,7),['tetris/','breakout/','survivor/','merge/','mines/','match/','thunder/']);assert.deepEqual(routes.slice(7,23),newRoutes.map(r=>r+'/'));assert.equal(routes[23],'adventure/');assert.equal(get('gameCount').textContent,'显示 100 / 100 款游戏')});
test('new releases filter contains the original 16 plus adventure',()=>{const {get,filters}=context('club.js');filters.find(b=>b.dataset.filter==='new').onclick();assert.deepEqual(cardRoutes(get('gameGrid').innerHTML),[...newRoutes,'adventure'].map(r=>r+'/'));assert.equal(get('gameCount').textContent,'显示 17 / 100 款游戏')});
const workshopIds = 'harvest kitchen railway ferry powergrid factory market expedition bridgebuild auction beacon colony'.split(' ');
const route = id => 'festival/?game=' + id;
test('strategy filter keeps all four older games and adds every workshop game', () => {
  const {get,filters} = context('club.js');
  filters.find(b => b.dataset.filter === 'strategy').onclick();
  assert.deepEqual(cardRoutes(get('gameGrid').innerHTML), ['pegs/','dice/','tower/','backpack/', ...workshopIds.map(route)]);
});
test('search matches character and mechanic keywords, without interpolating query HTML',()=>{const {get}=context('club.js');get('gameSearch').oninput({target:{value:' 割绳子 '}});assert.deepEqual(cardRoutes(get('gameGrid').innerHTML),['ropes/']);get('gameSearch').oninput({target:{value:'<img src=x onerror=alert(1)>'}});assert.equal(get('gameGrid').innerHTML,'');assert(!get('empty').classes.has('hidden'));assert.equal(get('gameCount').textContent,'显示 0 / 100 款游戏')});
test('search combines with category and clearing preserves selected category',()=>{const {get,filters}=context('club.js');filters.find(b=>b.dataset.filter==='strategy').onclick();get('gameSearch').oninput({target:{value:'骰子'}});assert.deepEqual(cardRoutes(get('gameGrid').innerHTML),['dice/']);get('clearSearch').onclick();assert.equal(cardRoutes(get('gameGrid').innerHTML).length,4+workshopIds.length);assert.equal(get('gameSearch').value,'');assert(get('clearSearch').classes.has('hidden'))});
test('each new release can be restored by last-played route',()=>{for(const route of [...newRoutes,'adventure']){const {get}=context('club.js',{url:route+'/'});assert.equal(get('continue').href,route+'/');assert(get('continue').textContent.includes('再来一局'))}});
test('release shelf renders 16 real game links and no pending-proposal labels',()=>{const {get}=context('ideas/ideas.js');const html=get('ideaGrid').innerHTML;const links=[...html.matchAll(/class="idea-play game-link" href="\.\.\/([^"/]+)\//g)].map(m=>m[1]);assert.deepEqual(links,newRoutes);assert.equal((html.match(/立即可玩/g)||[]).length,16);assert(!/待制作|尚未制作|优先制作/.test(html))});
test('release shelf filters work without changing route mapping',()=>{const {get,labFilters}=context('ideas/ideas.js');labFilters.find(b=>b.dataset.labFilter==='first').onclick();assert.equal(get('ideaCount').textContent,'显示 4 / 16 款新作');const links=[...get('ideaGrid').innerHTML.matchAll(/class="idea-play game-link" href="\.\.\/([^"/]+)\//g)].map(m=>m[1]);assert.deepEqual(links,newRoutes.slice(0,4))});
test('every new game has a distinct preview composition and name',()=>{const {ctx}=context('club.js');const previews=vm.runInContext('[...newGames,adventureGame].map(g=>previews[g.id])',ctx);assert.equal(new Set(previews).size,17);assert(previews.every(s=>typeof s==='string'&&s.length>100));const names=vm.runInContext('[...newGames,adventureGame].map(g=>g.name)',ctx);assert.equal(new Set(names).size,17)});
test('homepage advertises 1000 games while original release shelf remains independent',()=>{const home=fs.readFileSync(path.join(DIST,'index.html'),'utf8'),lab=fs.readFileSync(path.join(DIST,'ideas/index.html'),'utf8');assert(home.includes('全部游戏 <span>1000</span>'));assert(home.includes('id="gameSearch"'));assert(home.includes('type="search"'));assert(lab.includes('16 款已上线'));assert(!/待制作|尚未制作|现有七款/.test(lab))});
test('searching 横版 finds the real adventure route within action category',()=>{const {get,filters}=context('club.js');filters.find(b=>b.dataset.filter==='action').onclick();get('gameSearch').oninput({target:{value:'横版'}});assert.deepEqual(cardRoutes(get('gameGrid').innerHTML),['adventure/']);assert(get('gameGrid').innerHTML.includes('奶龙横版大冒险'));assert.equal(get('gameCount').textContent,'显示 1 / 100 款游戏')});
test('the festival filter and six halls partition the last 76 cards in order', () => {
  const {get,filters,location} = context('club.js');
  const festival = filters.find(b => b.dataset.filter === 'festival');
  const controls = get('salon');
  const allRoutes = cardRoutes(get('gameGrid').innerHTML);
  festival.onclick();
  assert.deepEqual(cardRoutes(get('gameGrid').innerHTML), allRoutes.slice(24));
  const halls = [
    ['logic',13,'lights','flowpair'], ['field',13,'snake','dive'], ['table',13,'reversi','checkers'],
    ['sports',13,'airhockey','kayak'], ['workshop',12,'harvest','colony'], ['mind',12,'simon','synthesis']
  ];
  let offset = 24;
  for (const [key,size,first,last] of halls) {
    controls.onchange({target:{value:key}});
    assert.equal(location.searchParams.get('type'),key);
    assert.equal(controls.value,key);
    assert.equal(festival.attrs['aria-pressed'],'true');
    const links = cardRoutes(get('gameGrid').innerHTML);
    assert.deepEqual(links,allRoutes.slice(offset, offset+size));
    assert.equal(links[0],route(first)); assert.equal(links.at(-1),route(last));
    offset += size;
  }
  assert.equal(offset,100);
  controls.onchange({target:{value:''}});
  assert.deepEqual(cardRoutes(get('gameGrid').innerHTML),allRoutes);
});
test('number, game ID, opponent and persisted hall searches find the new games', () => {
  const {get,location} = context('club.js',null,'?type=mind&q=tangram#games');
  const results = () => cardRoutes(get('gameGrid').innerHTML);
  assert.deepEqual(results(),[route('tangram')]);
  assert.equal(get('salon').value,'mind');
  assert.equal(get('gameSearch').value,'tangram');
  function search(value) {
    get('gameSearch').value = value;
    get('gameSearch').oninput({target:get('gameSearch')});
  }
  search(' 089 ');
  assert.deepEqual(results(),[route('simon')]);
  assert.equal(location.searchParams.get('q'),'089');
  search('负手袋鼠');
  assert.deepEqual(results(),[route('cipher'),route('hourglass')]);
  search('does-not-exist');
  assert.equal(results().length,0);
  get('clearSearch').onclick();
  assert.equal(results().length,12);
  assert.equal(location.searchParams.get('type'),'mind');
  assert(!location.searchParams.has('q'));
});
test('clicking a festival card saves its canonical URL and restores its trusted name on reload', () => {
  const page = context('club.js');
  const url = route('tuning');
  const name = page.get('gameGrid').innerHTML.match(/href="festival\/\?game=tuning" data-name="([^"]+)"/)[1];
  page.click({getAttribute:key=>key==='href'?url:null, dataset:{name}});
  assert.deepEqual(JSON.parse(page.store.get('milkArcadeLast')),{url,name});
  const restored = context('club.js',{url,name:'伪造的旧名'});
  assert.equal(restored.get('continue').href,url);
  assert(restored.get('continue').textContent.includes(name));
  assert(!restored.get('continue').textContent.includes('伪造'));
  const unknown = context('club.js',{url:route('absent-game')});
  assert.equal(unknown.get('continue').href,'');
});
console.log(`${passed} new catalog checks passed`);
