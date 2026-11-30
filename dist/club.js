'use strict';
const art=key=>MilkArt.svg(key),many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const previews={tetris:`<div class="mini-board">${many(36,i=>`<i class="${i>18?(i%4?'filled':i%3?'purple':'blue'):i===8||i===9||i===10||i===14?'purple':''}"></i>`)}</div><div class="art-hero">${art('hero')}</div><div class="art-foe">${art('niulai')}</div>`,breakout:`<div class="break-bricks">${many(18,()=>'<i></i>')}</div><div class="paddle"></div><div class="ball"></div><div class="trail"></div><div class="art-hero">${art('hero')}</div>`,survivor:`<div class="arena-ring"></div><div class="art-hero">${art('hero')}</div><div class="art-foe">${art('grassCow')}</div>${many(7,i=>`<i class="exp" style="left:${20+i*9}%;top:${49+(i%3)*16}%"></i>`)}`,merge:`<div class="merge-grid">${['egg','banana','bean','knightCat','bean','crisp100','hero','egg','dogMilk','grassCow','egg','kangaroo'].map(k=>`<i>${art(k)}</i>`).join('')}</div>`,mines:`<div class="mine-grid">${many(20,i=>`<i class="${i>11?'closed':''}">${i===8?'⚑':i>11?'':i%4?i%3+1:''}</i>`)}</div><div class="art-foe">${art('grassCow')}</div>`,match:`<div class="match-grid">${many(12,i=>`<i>${art(['hero','banana','crisp100','frog'][i%4])}</i>`)}</div>`,flight:`<div class="flight-lines"></div><div class="art-hero">${art('hero')}</div><div class="bullet"></div><div class="flight-enemy">${art('dog')}</div><div class="flight-enemy right">${art('penguin')}</div>`};
const games=[{id:'tetris',name:'奶龙方块对战',type:'versus',tag:'新 · 实时对战',desc:'落块、消行、反击。和牛来比拼堆叠策略，谁先扛不住？',meta:'消行攻击 / 电脑对战',color:'#d9d5eb',url:'tetris/'},{id:'breakout',name:'奶龙弹球守蛋',type:'action',tag:'新 · 街机闯关',desc:'弹球开路，击破梗怪。接住每一次反弹，守住身后的奶蛋。',meta:'弹球反射 / 道具强化',color:'#dbe9d8',url:'breakout/'},{id:'survivor',name:'奶龙幸存者',type:'action',tag:'新 · 肉鸽生存',desc:'被草地牛和咕咕嘎嘎包围？边走位边升级，活着冲出这场混战。',meta:'自动攻击 / 三选一升级',color:'#cfe3d7',url:'survivor/'},{id:'merge',name:'奶家族合成',type:'puzzle',tag:'新 · 合成益智',desc:'相同奶家族，碰出新等级。滑动一小步，合成一大步。',meta:'滑动合成 / 冲击 2048',color:'#f2dfbb',url:'merge/'},{id:'mines',name:'牛来别踩雷',type:'puzzle',tag:'新 · 推理扫雷',desc:'草地牛藏了小陷阱。看数字、插旗子，帮奶龙找到安全的路。',meta:'数字推理 / 三档难度',color:'#dce4c9',url:'mines/'},{id:'match',name:'奶龙消消乐',type:'versus',tag:'已上线 · 三消对决',desc:'手速就是攻击力。和肥嘟嘟同时消除，用连消一口气打回去。',meta:'特殊炸弹 / 魔力鸟 / 连消增伤',color:'#e8dcef',url:'match/'},{id:'flight',name:'奶龙雷霆',type:'action',tag:'已上线 · 弹幕突围',desc:'穿过云海，躲开弹幕。每过一波，选一次属于奶龙的进化。',meta:'纵向射击 / 波次肉鸽',color:'#bad4c9',url:'thunder/'}];

const tileArt=(keys,kind='')=>`<div class="scene-tiles ${kind}">${keys.map((key,i)=>`<i>${key?art(key):''}</i>`).join('')}</div>`;
const newPreviews={
 bubble:`<div class="bubble-cluster">${many(14,i=>`<i style="--bubble:${['#e4bb5a','#ada0d4','#95c4a4'][i%3]}">${i%4===0?art(['hero','banana','crisp100'][i%3]):''}</i>`)}</div><div class="bubble-aim"></div><div class="scene-avatar bubble-shooter">${art('hero')}</div>`,
 jar:`<div class="jar-outline">${['crisp100','crisp80','crisp40','crisp0','crispCry'].map((k,i)=>`<i class="jar-cat cat-${i}">${art(k)}</i>`).join('')}</div><div class="drop-cat">${art('crisp100')}</div>`,
 stopgo:`<div class="cross-road"><i></i><i></i><i></i></div><div class="scene-avatar road-hero">${art('hero')}</div><div class="scene-avatar road-cow">${art('grassCow')}</div><span class="stop-light">● 停！</span>`,
 bomber:`<div class="bomb-grid">${many(35,i=>`<i class="${i%6===0?'stone':i%4===0?'crate':''}"></i>`)}</div><div class="bomb-cross"></div><span class="bomb-core">✹</span><div class="scene-avatar bomb-hero">${art('hero')}</div>`,
 stack:`<div class="stack-tower">${many(6,i=>`<i style="width:${136-i*12}px;left:${i*7}px;background:${['#a6bca5','#d6ac64','#91acb8'][i%3]}"></i>`)}</div><div class="scene-avatar tower-hero">${art('hero')}</div><span class="moving-block">← →</span>`,
 patrol:`<div class="patrol-window"><i></i></div><div class="scene-avatar patrol-watcher">${art('kangaroo')}</div><div class="scene-avatar patrol-hero">${art('hero')}</div><div class="milk-crates">${many(3,()=>'<i>奶</i>')}</div><span class="watch-cone"></span>`,
 pegs:`<div class="peg-field">${many(25,i=>`<i class="${i%7===0?'gold':''}"></i>`)}</div><div class="peg-trace"></div><span class="peg-ball"></span><div class="scene-avatar peg-hero">${art('hero')}</div>`,
 dice:`<div class="dice-hand"><i>⚄</i><i>⚂</i><i>⚅</i></div><div class="dice-slots"><b>攻</b><b>盾</b><b>奶</b></div><div class="scene-avatar dice-hero">${art('hero')}</div>`,
 tower:`<div class="defense-route"></div><div class="defense-node n1">${art('knightCat')}</div><div class="defense-node n2">${art('banana')}</div><div class="defense-node n3">${art('hero')}</div><i class="enemy-dot"></i><i class="enemy-dot second"></i>`,
 sokoban:`${tileArt(['','','dogMilk','','hero','','','dogMilk','',''],'sokoban-tiles')}<span class="push-arrow">→</span><span class="box-goal">✦</span>`,
 territory:`<div class="territory-map"><div class="owned"></div><div class="capture-trail"></div><div class="scene-avatar territory-hero">${art('hero')}</div><i class="territory-enemy"></i></div>`,
 rhythm:`<div class="rhythm-lanes">${many(4,i=>`<i><b style="top:${15+(i*29)%80}px"></b><b style="top:${75+(i*17)%35}px"></b><span>${['D','F','J','K'][i]}</span></i>`)}</div><span class="rhythm-perfect">PERFECT ✦</span>`,
 memory:`<div class="memory-cards">${['crisp100','','crisp40','','crisp100','crisp40'].map(k=>`<i class="${k?'face-up':''}">${k?art(k):'?'}</i>`).join('')}</div>`,
 backpack:`<div class="backpack-slots">${many(12,i=>`<i>${i===1?art('dog'):i===6?art('knightCat'):i===9?art('dogMilk'):''}</i>`)}</div><span class="equip-link">相邻 +</span>`,
 rules:`<div class="rule-strip"><b>牛</b><b>＝</b><b>推</b></div><div class="rule-strip second"><b>门</b><b>＝</b><b>开</b></div><div class="scene-avatar rules-hero">${art('hero')}</div><span class="rule-arrow">↗</span>`,
 ropes:`<span class="rope-anchor"></span><span class="hanging-rope"></span><div class="hanging-milk">${art('dogMilk')}</div><div class="scene-avatar rope-hero">${art('hero')}</div><span class="rope-star">✦</span><span class="rope-star second">✦</span>`
};
Object.assign(previews,newPreviews);
const newGames=[
 ['bubble','奶龙泡泡对决','versus','角度瞄准，把同色泡泡连成一片。让悬空泡泡掉落，向咕咕嘎嘎发起攻击。','三连消除 / 掉落攻击','#c9dfe9','咕咕嘎嘎 泡泡龙'],
 ['jar','妙脆角合成罐','puzzle','把猫猫投入罐子，碰撞、合并、变大。小心，它们真的会滚来滚去。','物理碰撞 / 同类合成','#eddbbe','妙脆角猫 合成 西瓜'],
 ['stopgo','草地牛不许走','action','躲开横冲直撞的牛，抓住绿灯前进。草地牛一回头，就停住！','反应走位 / 红绿灯','#cdddb7','草地牛 牛来 过马路'],
 ['bomber','奶龙炸弹迷宫','action','放下炸弹，找好退路。拆开奶箱，在十字爆炸之间绕过刀盾狗。','迷宫拆墙 / 连锁爆炸','#e3c5a7','刀盾狗 牛来 炸弹人'],
 ['stack','奶龙叠叠高','action','平台左右移动，按下那一刻决定高度。留住重叠部分，挑战完美连落。','一键落块 / 完美奖励','#c8dce0','妙脆角猫 叠塔'],
 ['patrol','负手袋鼠查岗','action','按住搬奶，松手躲藏。仔细看巡视预警，别被突然回头抓个正着。','观察反应 / 搬奶挑战','#c7d7e7','负手袋鼠 查岗 躲藏'],
 ['pegs','奶龙弹珠远征','strategy','瞄准弹珠，弹出一串伤害。每一关选一种强化，为下一场战斗做准备。','碰钉攻击 / 三关肉鸽','#d8d2e8','骑士小猫 草地牛 刀盾狗 弹珠'],
 ['dice','奶龙骰子擂台','strategy','同样的点数，不同的分配。攻击、护盾还是回复，这一回合由你决定。','骰点分配 / 回合对战','#e5d2bb','咕咕嘎嘎 骰子'],
 ['tower','奶龙守路塔防','strategy','布置伙伴、升级防线。让骑士小猫与香蕉猫协作，奶龙亲自补位。','建造升级 / 分波防守','#d1dfb9','骑士小猫 香蕉猫 塔防'],
 ['sokoban','奶龙推奶箱','puzzle','把每一箱奶推到目标位置。留意草地牛的位置，别让角落堵住退路。','推箱解谜 / 撤销思考','#e6dbb8','草地牛 野生狗奶 推箱子'],
 ['territory','奶龙圈地巡游','action','离开安全区画出边界，再闭合收地。圈得越大胆，回家的路越重要。','闭环占地 / 躲避追线','#c6dcd3','牛来 咕咕嘎嘎 圈地'],
 ['rhythm','咕咕节拍反击','action','盯紧四条轨道，在拍点按下。把连续准确变成一场漂亮的反击。','四轨节奏 / 准确连击','#d7cce8','咕咕嘎嘎 音游 节拍'],
 ['memory','奶龙表情记忆战','versus','翻开表情，记住位置。和电脑轮流配对，把好记性变成攻击力。','记忆配对 / 实时伤害','#ecd5da','妙脆角猫 记忆 翻牌'],
 ['backpack','奶龙背包装备战','strategy','买装备、摆位置、看它们协作。把一只小背包装成奶龙的战术核心。','装备摆放 / 自动战斗','#d8d0bb','刀盾狗 骑士小猫 野生狗奶 背包'],
 ['rules','奶龙规则搬运工','puzzle','把规则牌推到一起，改变牛与门的属性。想通一句话，就能打开一条路。','移动词牌 / 规则解谜','#d9e1c7','草地牛 规则 推箱'],
 ['ropes','奶龙绳索救援','puzzle','看准奶瓶摆动，切开绳索。越过障碍，把补给送到奶龙怀里。','摆动物理 / 切绳闯关','#d1ddeb','香蕉猫 野生狗奶 割绳子']
].map(([id,name,type,desc,meta,color,keywords])=>({id,name,type,desc,meta,color,keywords,isNew:true,tag:'新作 · 立即可玩',url:id+'/'}));
games.push(...newGames);
previews.adventure=`<div class="adventure-sun"></div><div class="adventure-hills"></div><div class="adventure-platform ground"></div><div class="adventure-platform floating"></div><span class="adventure-coin c1">✦</span><span class="adventure-coin c2">✦</span><span class="adventure-coin c3">✦</span><div class="scene-avatar adventure-hero">${art('hero')}</div><div class="scene-avatar adventure-boss">${art('grassCow')}</div><span class="adventure-jump">↗</span>`;
const adventureGame={id:'adventure',name:'奶龙横版大冒险',type:'action',isNew:true,tag:'最新 · 横版闯关',desc:'二段跳越过缺口，挥击反弹梗怪弹幕。穿过三个区域，和草地牛正面过招。',meta:'二段跳 / 翻滚 / 奶力爆发',color:'#d9e5bf',keywords:'横版 平台闯关 草地牛 刀盾狗 咕咕嘎嘎 妙脆角猫 冒险',url:'adventure/'};
games.push(adventureGame);
const categories = {versus: '对战', action: '动作', puzzle: '益智', strategy: '策略'};
const expansion = globalThis.MilkFestivalCatalog || [];
const festivalFamilies = new Set(expansion.map(game => game.family));
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for (const entry of expansion) {
  const {id, name, type, rule, controls, foe, family, familyName, no, color, mark} = entry;
  const number = String(no).padStart(3,'0');
  const foeName = MilkArt.names[foe] || '';
  games.push({id, name, type, family, no, desc:rule, meta:rule, color, url:'festival/?game='+id,
    keywords:[id, controls, foeName, familyName, number, String(no)].join(' ')});
  previews[id] = `<div class="festival-poster poster-${family}"><span class="poster-stamp">${number} / 100</span><span class="poster-mark">${esc(mark)}</span><span class="poster-art">${art(foe)}</span><span class="poster-ribbon">${familyName}</span></div>`;
}
const labs = globalThis.WorkshopCatalog || [];
const halls = [...new Set(labs.map(entry => entry.family))];
for (const entry of labs) {
  games.push({id:'lab-'+entry.id, no:entry.id, name:entry.title, type:'lab', area:entry.family,
    desc:entry.goal, meta:entry.rule, keywords:[entry.id,entry.family,...entry.first].join(' '),
    url:'workshop/?game='+entry.id});
}
const features = {
  adventure: {first: '奶龙横版', second: '大冒险', genre: '横版闯关', desc: '穿过奶油原野，去山谷会一会草地牛。', foe: 'grassCow', foeName: '草地牛', action: '进入冒险'},
  match: {first: '奶龙', second: '消消乐', genre: '实时对战', desc: '和肥嘟嘟同时开消，把每一次连消变成伤害。', foe: 'feidudu', foeName: '肥嘟嘟', action: '开始对战'},
  flight: {first: '奶龙', second: '雷霆', genre: '肉鸽射击', desc: '飞过梗怪的弹幕，每过一波选一次强化。', foe: 'penguin', foeName: '咕咕嘎嘎', action: '起飞迎战'}
};

const byId = id => document.getElementById(id);
document.querySelectorAll('[data-art]').forEach(el => { el.innerHTML = art(el.dataset.art); });
const featureButtons = document.querySelectorAll('[data-feature]');
featureButtons.forEach(button => {
  button.onclick = () => {
    const id = button.dataset.feature;
    const feature = features[id];
    const game = games.find(game => game.id === id);
    byId('scene').dataset.scene = id;
    byId('featureTitle').innerHTML = feature.first + '<br><em>' + feature.second + '</em>';
    byId('featureGenre').textContent = feature.genre;
    byId('featureDescription').textContent = feature.desc;
    byId('featureFoe').innerHTML = art(feature.foe);
    byId('featureFoeName').textContent = feature.foeName;
    byId('featurePlay').href = game.url;
    byId('featurePlay').dataset.name = game.name;
    byId('featurePlay').querySelector('span').textContent = feature.action;
    featureButtons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  };
});

const grid = byId('gameGrid');
const search = byId('gameSearch');
const filterButtons = document.querySelectorAll('[data-filter]');
let currentFilter = 'all';
let searchTerm = '';
let catalogPage = 1;
const pageSize = 24;

function selectGames() {
  return games.filter(game => {
    const inCategory = currentFilter === 'all' || (currentFilter === 'new' ? game.isNew : currentFilter === 'festival' ? !!game.family : game.family === currentFilter || game.area === currentFilter || game.type === currentFilter);
    const details = [game.name, game.desc, game.meta, game.keywords || ''].join(' ').toLowerCase();
    return inCategory && (!searchTerm || details.includes(searchTerm));
  });
}

function render() {
  const selected = selectGames();
  const pages = labs.length ? Math.max(1,Math.ceil(selected.length/pageSize)) : 1;
  catalogPage = Math.min(pages,catalogPage);
  const visible = labs.length ? selected.slice((catalogPage-1)*pageSize,catalogPage*pageSize) : selected;
  const classic = visible.filter(g=>g.type!=='lab');
  const newer = visible.filter(g=>g.type==='lab');
  grid.innerHTML = classic.map(game => `
    <a class="game-card game-link" href="${game.url}" data-name="${game.name}">
      <div class="card-art ${game.id}" aria-hidden="true" style="--card:${game.color}"><div class="preview-inner">${previews[game.id]}</div></div>
      <div class="card-content">
        <div class="card-title"><h3>${game.name}</h3><span class="card-type">${categories[game.type] || '挑战'}</span></div>
        <p class="card-meta">${esc(game.meta)}</p>
      </div>
    </a>`).join('');
  if (newer.length) {
    grid.insertAdjacentHTML('beforeend','<ol class="workshop-index" style="grid-column:1/-1">'+newer.map(g=>`<li><a class="game-link" href="${g.url}" data-name="${esc(g.name)}"><span class="index-no">${String(g.no).padStart(4,'0')}</span><span><h3>${esc(g.name)}</h3><small>${esc(g.desc)}</small></span><span class="category">${esc(g.area)}</span></a></li>`).join('')+'</ol>');
  }
  if(labs.length){
    byId('catalogPages').hidden=pages<=1;
    byId('prevPage').disabled=catalogPage===1;
    byId('nextPage').disabled=catalogPage===pages;
    byId('pageNumber').textContent=catalogPage+' / '+pages;
  }
  byId('empty').classList.toggle('hidden', selected.length > 0);
  byId('gameCount').textContent = `显示 ${selected.length} / ${games.length} 款游戏`;
  byId('clearSearch').classList.toggle('hidden', !searchTerm);
}

function setFilter(filter) {
  currentFilter = filter;
  byId('salon').value = festivalFamilies.has(filter) || halls.includes(filter) ? filter : '';
  filterButtons.forEach(button => {
    const active = button.dataset.filter === filter || (festivalFamilies.has(filter) && button.dataset.filter === 'festival') || (halls.includes(filter) && button.dataset.filter==='lab');
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function restoreCatalog() {
  if (typeof location !== 'undefined') {
    const params = new URLSearchParams(location.search);
    search.value = params.get('q') || '';
    catalogPage=Math.max(1,Math.floor(Number(params.get('page'))||1));
    const filter = params.get('type');
    setFilter(filter === 'new' || filter === 'festival' || filter === 'lab' || halls.includes(filter) || festivalFamilies.has(filter) || Object.hasOwn(categories, filter) ? filter : 'all');
  }
  searchTerm = (search.value || '').trim().toLowerCase();
  render();
}

function updateCatalog(keepPage=false) {
  if(!keepPage)catalogPage=1;
  render();
  if (typeof location === 'undefined') return;
  const url = new URL(location.href);
  if (currentFilter === 'all') url.searchParams.delete('type');
  else url.searchParams.set('type', currentFilter);
  if (searchTerm) url.searchParams.set('q', search.value.trim());
  else url.searchParams.delete('q');
  if(catalogPage>1)url.searchParams.set('page',String(catalogPage));else url.searchParams.delete('page');
  url.hash = 'games';
  history.replaceState(history.state, '', url);
}

if(labs.length){
  for(const hall of halls){const option=document.createElement('option');option.value=hall;option.textContent=hall+' · 实验场';byId('salon').append(option);}
  for(const [id,delta] of [['prevPage',-1],['nextPage',1]])byId(id).onclick=()=>{catalogPage+=delta;updateCatalog(true);byId('games').scrollIntoView();};
}
byId('salon').onchange = event => { setFilter(event.target.value || 'all'); updateCatalog(); };
restoreCatalog();
if (typeof window !== 'undefined') window.addEventListener('popstate', restoreCatalog);
filterButtons.forEach(button => {
  button.onclick = () => { setFilter(button.dataset.filter); updateCatalog(); };
});
search.oninput = event => { searchTerm = event.target.value.trim().toLowerCase(); updateCatalog(); };
byId('clearSearch').onclick = () => {
  search.value = '';
  searchTerm = '';
  updateCatalog();
  search.focus?.({preventScroll: true});
};
byId('resetCatalog').onclick = () => {
  setFilter('all');
  byId('clearSearch').onclick();
};
document.addEventListener('keydown', event => {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.target.isContentEditable) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) return;
  event.preventDefault();
  search.focus();
});

document.addEventListener('click', event => {
  const link = event.target.closest('.game-link');
  if (link) {
    try { localStorage.setItem('milkArcadeLast', JSON.stringify({url: link.getAttribute('href').replace(/index\.html(?=[?#]|$)/,''), name: link.dataset.name})); }
    catch {}
  }
});

try {
  const record = JSON.parse(localStorage.getItem('milkArcadeLast') || 'null');
  const legacy = {
    'https://nailong-match-duel-1107.bakedtanager.chatgpt.site': 'match/',
    'https://naiwa-thunder-rogue-1106.bakedtanager.chatgpt.site': 'thunder/'
  };
  const savedUrl = legacy[record?.url?.replace(/\/$/, '')] || record?.url;
  const recent = games.find(game => game.url === savedUrl);
  if (recent) {
    const link = byId('continue');
    link.textContent = '上次玩过 · ' + recent.name + '　再来一局';
    link.href = recent.url;
    link.classList.remove('hidden');
  }
} catch {}

const cast=[
 {key:'hero',name:'奶龙',role:'唯一主角',tag:'PLAYER 01',desc:'绿眼睛、奶油肚。你操控它闯过草地牛山谷，也能和肥嘟嘟来一场三消对决。',where:'全部游戏',color:'#f8d66d'},
 {key:'frog',name:'奶蛙',role:'奶家族成员',tag:'MILK FAMILY',desc:'身子瘦长的奶家族成员。留意它的轮廓，在棋盘上把相同方块连起来。',where:'消消乐',color:'#f0e4b4'},
 {key:'feidudu',name:'肥嘟嘟',role:'对战老对手',tag:'RIVAL',desc:'不服输的电脑对手。在消消乐里和你同时消除，也会出现在竞技场中。',where:'消消乐 · 幸存者',color:'#f5c7b5'},
 {key:'niulai',name:'牛来',role:'冲锋挑战者',tag:'CHARGER',desc:'牛来了！方块对战里的老对手，也是奶龙游戏厅熟悉的挑战者。',where:'方块对战 · 不许走 · 炸弹迷宫 · 圈地',color:'#e7d9a8'},
 {key:'penguin',name:'咕咕嘎嘎',role:'远程敌人',tag:'BARRAGE',desc:'它会从远处朝奶龙放出弹幕。到横版关卡，试试挥击反弹。',where:'奶龙雷霆 · 幸存者',color:'#cde6ed'},
 {key:'dog',name:'刀盾狗',role:'敌方骑士',tag:'SHIELD',desc:'盾牌会挡住正面的挥击。在山谷入口绕到它背后，找机会反击。',where:'奶龙雷霆',color:'#d9e2c8'},
 {key:'kangaroo',name:'负手袋鼠',role:'淡定旁观者',tag:'OBSERVER',desc:'负手一站，静静看你操作。适合陪你思考，更会在查岗游戏里突然回头。',where:'查岗 · 扫雷 · 合成 · 雷霆 · 方块',color:'#ccdce9'},
 {key:'banana',name:'香蕉猫',role:'哭哭搭子',tag:'BANANA CAT',desc:'香蕉外套配上眼泪，辨识度拉满。成为消除和合成家族里的新面孔。',where:'消消乐 · 合成 · 雷霆 · 方块',color:'#f2eaa5'},
 {key:'grassCow',name:'草地牛',role:'拦路选手',tag:'YOU SHALL NOT PASS',desc:'横版冒险的山谷首领。看到它低头，先让开冲锋路线，再等它撞墙。',where:'横版冒险 · 幸存者 · 雷霆 · 扫雷',color:'#d8e7bb'},
 {key:'knightCat',name:'骑士小猫',role:'护盾伙伴',tag:'LITTLE KNIGHT',desc:'小小的身躯，大大的剑。出现在弹球护盾展示与奶家族合成里。',where:'弹球 · 合成 · 雷霆 · 方块',color:'#ddd8e8'},
 {key:'dogMilk',name:'野生狗奶',role:'回复补给',tag:'SUPPLY DROP',desc:'这盒奶有自己的脾气。竞技场里拾取补给，为奶龙回复生命。',where:'幸存者 · 合成罐 · 推奶箱 · 背包战',color:'#c8d9f3'},
 {key:'crisp100',name:'妙脆角猫',role:'五种状态',tag:'MOOD COLLECTION',desc:'从双耳精神到圆乎乎哭哭，一次换一种表情。',where:'合成罐 · 记忆战 · 叠叠高 · 消消乐',color:'#eadfce'}
];
let castIndex=0,catMood='crisp100';
function renderCast(){const who=cast[castIndex];document.getElementById('castSelector').innerHTML=cast.map((c,i)=>`<button class="cast-pick ${i===castIndex?'selected':''}" data-cast="${i}" aria-pressed="${i===castIndex}"><span class="cast-thumb">${art(c.key)}</span><span>${c.name}</span></button>`).join('');document.getElementById('castDetail').innerHTML=`<div class="cast-stage" style="--cast-bg:${who.color}"><div class="cast-large" data-key="${who.key}">${art(who.key==='crisp100'?catMood:who.key)}</div></div><div class="cast-copy"><small>${who.role}</small><h3>${who.name}</h3><p>${who.desc}</p>${who.key==='crisp100'?`<div class="mood-switch">${[['crisp100','100%'],['crisp80','80%'],['crisp40','40%'],['crisp0','0%'],['crispCry','哭哭']].map(([key,label])=>`<button data-mood="${key}" aria-pressed="${catMood===key}" class="${catMood===key?'active':''}">${label}</button>`).join('')}</div>`:''}<span class="cast-where">出场 · ${who.where}</span></div>`}
renderCast();
document.addEventListener('click', event => {
  const pick = event.target.closest('[data-cast]');
  const mood = event.target.closest('[data-mood]');
  if (pick) {
    castIndex = Number(pick.dataset.cast);
    renderCast();
    byId('castSelector').querySelector(`[data-cast="${castIndex}"]`)?.focus({preventScroll: true});
  } else if (mood) {
    catMood = mood.dataset.mood;
    renderCast();
    byId('castDetail').querySelector(`[data-mood="${catMood}"]`)?.focus({preventScroll: true});
  }
});
