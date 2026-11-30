'use strict';
const ideas=[
['奶龙泡泡对决','penguin','角度消除','中','2–3 分钟','first','瞄准发射，同类三连清除，悬空泡泡整片掉落。','奶龙对咕咕嘎嘎；拖动瞄准，松手发射。','大片掉落转化攻击伤害；每三次连击挑选一种弹药。','Puzzle Bobble Everybubble!','https://www.taito.co.jp/en/PBEverybubble/gamemodes'],
['妙脆角合成罐','crisp100','物理合成','中','2–5 分钟','first','把猫猫投入罐子，同类碰撞升级，避免堆到警戒线。','奶龙操作投放机器，妙脆角猫五种状态充当合成等级。','合成触发表情变化；蓄满奶力可压低堆叠一次。','Suika Game','https://suikagame.jp/about/'],
['草地牛不许走','grassCow','反应闯关','中','1–3 分钟','first','逐格穿越移动障碍，寻找安全的前进时机。','奶龙过草地，牛来横冲，草地牛负责拦路。','草地牛转身喊“不许走”时停步，转回后继续。','Crossy Road','https://www.crossyroad.com/'],
['奶龙炸弹迷宫','dog','迷宫对战','中高','2 分钟','first','放弹、拆墙、撤离，在十字爆炸与连锁中找到机会。','奶龙对刀盾狗、牛来；方向操作加放弹按钮。','刀盾狗正面挡一次爆炸，需要绕后或用连锁包夹。','SUPER BOMBERMAN R 2','https://www.konami.com/games/bomberman/r2/asia/en/'],
['奶龙叠叠高','crisp80','时机挑战','低','1–2 分钟','light','点击落下横向移动的平台，落点越准保留越多。','奶龙建塔，妙脆角猫的表情陪你一层层往上。','连续完美落点获得一次扩宽，越高表情越慌。','',''],
['负手袋鼠查岗','kangaroo','观察躲藏','低中','60–90 秒','light','观察回头预警，按住行动，松手躲藏。','奶龙搬奶瓶，负手袋鼠负责巡视。','加入假回头与不同视野；选择安全路线或高分捷径。','',''],
['奶龙弹珠远征','grassCow','弹珠肉鸽','中高','4–6 分钟','strategy','每回合瞄准一次，弹珠碰钉累计伤害，然后敌人行动。','奶龙对草地牛、刀盾狗；野生狗奶用于回复。','三关短肉鸽：奶球分裂、穿盾、连击，每关不同敌人机制。','Peglin','https://store.steampowered.com/app/1296610/peglin/'],
['奶龙骰子擂台','penguin','骰子策略','中','3–5 分钟','strategy','投骰后把点数分配到攻击、防御、回复技能槽。','奶龙与咕咕嘎嘎轮流行动，拖动骰子完成配置。','双数破盾、连号连击；可保留一枚骰子到下回合。','Dicey Dungeons','https://terrycavanaghgames.com/dice/presskit/playstation/'],
['奶龙守路塔防','knightCat','路线防守','中高','4–6 分钟','strategy','布置伙伴，拦截分波出现的敌人。','奶龙是可移动指挥官，骑士小猫近战，香蕉猫减速。','奶龙亲自补位释放技能；每波开放一条新分支路线。','',''],
['奶龙推奶箱','dogMilk','推箱解谜','中','单关 1–3 分钟','strategy','把奶箱推到目标格，规划顺序，避免堵死通路。','奶龙推野生狗奶箱，草地牛占据关键位置。','牛每隔三步移动一次，必须同时规划推箱与等牛。','',''],
['奶龙圈地巡游','niulai','风险圈地','中','2 分钟','light','离开安全区画线，闭合后把区域收入领地。','奶龙圈地，牛来追线，咕咕嘎嘎巡逻。','圈入妙脆角猫获得加成；长线高分，但被截断的风险更高。','',''],
['咕咕节拍反击','penguin','节奏反应','中','60–90 秒','light','观察节奏，在指定拍点按键回应。','奶龙打拍子，咕咕嘎嘎出题，香蕉猫偶尔干扰。','以视觉节拍为主，准确连击触发反击，错拍损失连段。','',''],
['奶龙表情记忆战','crispCry','记忆对战','低中','2 分钟','light','短暂展示后盖住卡片，翻开并配对相同表情。','奶龙指挥，妙脆角猫五种状态成为配对卡。','配对得分转伤害；电脑公开翻牌，不暗中读取答案。','',''],
['奶龙背包装备战','dog','装备自走棋','高','5–8 分钟','strategy','选择装备、整理背包，随后自动交战。','奶龙装备刀盾、骑士剑与野生狗奶补给。','相邻装备联动；同一套装备换位置就能改变战术。','Backpack Battles','https://playwithfurcifer.itch.io/backpack-battles'],
['奶龙规则搬运工','grassCow','规则解谜','高','单关 2–5 分钟','strategy','推动规则牌，改变场景属性，再找到通关方法。','奶龙始终可控，草地牛、奶箱和门各有属性牌。','把“牛＝停止”改成“牛＝可推”，关卡与规则组合重新设计。','Baba Is You','https://www.nintendo.com/us/store/products/baba-is-you-switch/'],
['奶龙绳索救援','banana','物理解谜','中高','单关 1–3 分钟','strategy','切绳或切换支点，让奶瓶摆动到目标位置。','奶龙接奶瓶，骑士小猫守出口，香蕉猫形成摆动障碍。','有限切绳次数加可选奖励路线，形成一关多解。','','']
];
const routes=['bubble','jar','stopgo','bomber','stack','patrol','pegs','dice','tower','sokoban','territory','rhythm','memory','backpack','rules','ropes'];
const modes=['瞄准消除','物理合成','反应过关','迷宫生存','一键挑战','巡视躲藏','弹珠肉鸽','回合策略','路线防守','推箱解谜','闭环圈地','节奏挑战','记忆对战','装备策略','规则解谜','物理解谜'];
// Catalogue copy describes the playable core; each game's help is authoritative for its detailed rules.
const summaries=[
 '瞄准发射，同色三连消除，悬空泡泡掉落并转化为攻击。',
 '猫猫落入罐子，同类碰撞合并。控制落点，避免堆过警戒线。',
 '逐格躲开移动障碍；草地牛发出停止信号时立刻停步。',
 '放置炸弹、拆开奶箱、躲开十字爆炸，在迷宫里击败对手。',
 '点击落下移动平台，保留重叠部分。连续完美落点获得奖励。',
 '观察巡视预警，按住搬奶，松手躲藏，完成搬运目标。',
 '弹珠碰钉累积伤害，敌人回合反击；通关后选择强化。',
 '把骰子点数分配到攻击、防御和回复，和咕咕嘎嘎轮流交战。',
 '选择伙伴、布置防线、升级塔位，抵挡一波接一波的敌人。',
 '把奶箱推上目标格，留意草地牛换位，卡住时可以撤销重来。',
 '从安全区出发画线，闭合占领地面；别让敌人截断回程。',
 '盯住四条轨道，在拍点按键，用准确和连击赢得节奏挑战。',
 '和电脑轮流翻牌，配对五种猫猫表情，配对得分立即转成伤害。',
 '选择装备并整理网格背包，用相邻搭配影响接下来的自动战斗。',
 '推动文字规则，改变牛与门的属性，让始终可控的奶龙找到出口。',
 '观察奶瓶摆动，选准时机切绳，把补给送进目标区域。'
];
let filter='all';document.getElementById('labHero').innerHTML=MilkArt.svg('hero');
function render(){const items=ideas.map((a,i)=>({a,i})).filter(({a})=>filter==='all'||a[5]===filter);document.getElementById('ideaCount').textContent=`显示 ${items.length} / 16 款新作`;document.getElementById('ideaGrid').innerHTML=items.map(({a,i})=>`<article class="idea-card"><a class="idea-top ${a[5]}" href="../${routes[i]}/" aria-label="开始${a[0]}"><span class="idea-no">GAME ${String(i+8).padStart(2,'0')}</span><span class="idea-status"><i></i> 立即可玩</span><div class="idea-art">${MilkArt.svg(a[1])}</div><span class="idea-category">${a[2]}</span><span class="idea-hover">PLAY ↗</span></a><div class="idea-body"><h2>${a[0]}</h2><p>${summaries[i]}</p><div class="idea-meta"><span>${modes[i]}</span><span>手机 / 电脑</span></div><a class="idea-play game-link" href="../${routes[i]}/" data-name="${a[0]}">开始游戏 <span>↗</span></a><details><summary>玩法与灵感 <span>＋</span></summary><div class="idea-details"><b>本局角色</b><p>奶龙主场 · ${MilkArt.names[a[1]]||a[1]}登场</p><b>怎么开始</b><p>进入游戏后查看操作提示，点击“开始游戏”。需要休息时使用暂停按钮，再回来继续。</p>${a[9]?`<a href="${a[10]}" target="_blank" rel="noopener noreferrer">参考玩法 · ${a[9]} ↗</a>`:'<small>从经典小游戏规则出发的改编玩法</small>'}</div></details></div></article>`).join('')}
render();document.querySelectorAll('[data-lab-filter]').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.labFilter;document.querySelectorAll('[data-lab-filter]').forEach(el=>{el.classList.toggle('active',el===b);el.setAttribute('aria-pressed',String(el===b))});render()}));
document.addEventListener('click',e=>{const a=e.target.closest('.game-link');if(!a)return;try{localStorage.setItem('milkArcadeLast',JSON.stringify({url:a.getAttribute('href').replace('../',''),name:a.dataset.name}))}catch(error){}});
