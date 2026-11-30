'use strict';
const $=id=>document.getElementById(id),game=new MilkMerge.Game(),board=$('board');
const forms=[
 {name:'奶蛋',key:'egg',bg:'#fff0bc',digit:'#86611c'},
 {name:'香蕉猫',key:'banana',bg:'#f9edac',digit:'#786119'},
 {name:'奶豆',key:'bean',bg:'#d9ecce',digit:'#43794f'},
 {name:'野生狗奶',key:'dogMilk',bg:'#d2e8f2',digit:'#3e718f'},
 {name:'骑士小猫',key:'knightCat',bg:'#e0ddf5',digit:'#6e5c95'},
 {name:'负手袋鼠',key:'kangaroo',bg:'#f5d9c1',digit:'#a1653c'},
 {name:'草地牛',key:'grassCow',bg:'#dce6ba',digit:'#637332'},
 {name:'奶蛙',key:'frog',bg:'#f0d29a',digit:'#996c29'},
 {name:'妙脆角猫',key:'crisp100',bg:'#e2d3ef',digit:'#84529b'},
 {name:'咕咕嘎嘎',key:'penguin',bg:'#c5e2e1',digit:'#387974'},
 {name:'王者奶龙',key:'hero',bg:'#f1c05a',digit:'#775418'}
];
function form(value){return forms[Math.min(10,Math.max(0,Math.round(Math.log2(value))-1))]}
let best=0,locked=false,lockTimer=0,modalKind='',lastFocus=null,toastTimer=0,gesture=null,sound=false,audio=null;
try{const stored=Number(localStorage.getItem('milkFamilyMergeBest'));if(Number.isFinite(stored)&&stored>0)best=stored}catch(e){}
$('hero').innerHTML=MilkArt.svg('hero');
function announce(text){$('announce').textContent=text}
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2100)}
function beep(tier=1){if(!sound)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.value=380+Math.min(tier,10)*60;osc.type='sine';gain.gain.setValueAtTime(.045,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.14);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.15)}catch(e){}}
function render(animated=false,direction=''){
 const highest=Math.max(...game.grid),stage=Math.min(11,Math.log2(highest));
 board.dataset.direction=direction;board.innerHTML=game.grid.map((v,i)=>{if(!v)return '<div class="cell" aria-label="空格"></div>';const f=form(v),idx=Math.log2(v),cls=animated?(game.last.merged.includes(i)?' pop':i===game.last.fresh?' born':' moving'):'';return `<div class="cell tile${cls}" style="--bg:${f.bg};--digit:${f.digit}" aria-label="${v}，${f.name}"><div class="sprite">${MilkArt.svg(f.key)}</div>${idx>=7?'<i class="crown">✦</i>':''}<strong>${v}</strong><span>${v>2048?'传奇奶龙':f.name}</span></div>`}).join('');
 $('score').textContent=game.score.toLocaleString();$('moves').textContent=game.moves;$('undoCount').textContent=`剩余 ${game.undos} 次`;$('undo').disabled=!game.undos||!game.history.length;
 if(game.score>best){best=game.score;try{localStorage.setItem('milkFamilyMergeBest',String(best))}catch(e){}}
 $('best').textContent=best.toLocaleString();$('maxValue').textContent=highest;$('nextArt').innerHTML=MilkArt.svg(form(Math.min(2048,highest*2)).key);$('nextName').textContent=highest>=2048?'王者奶龙已集结':form(highest*2).name;$('nextValue').textContent=highest>=2048?'继续冲刺更高数字':`下一目标 · ${highest*2}`;$('maxName').textContent=highest>2048?'传奇奶龙':form(highest).name;$('progressText').textContent=highest>2048?'突破极限！':`${stage} / 11 阶`;$('progress').style.width=stage/11*100+'%';
 const empty=game.grid.filter(v=>!v).length;$('hostLine').innerHTML=highest>=2048?'王者奶龙已就位！<br>继续向更高的数字冲刺。':empty<=2?'空间有点挤啦！<br>先找机会空出几格。':highest>=256?'这股奶力，有点意思！<br>别急，留好你的最大块。':highest>=32?'合成越来越顺手了。<br>下一位伙伴，就快来了！':'先让两颗奶蛋碰一碰，<br>好戏才刚刚开始。';
 const entries=Array.from({length:11},(_,i)=>2**(i+1));$('evolutionList').innerHTML=entries.map(v=>`<div class="evo ${highest>=v?'unlocked':''}"><div>${MilkArt.svg(form(v).key)}</div><span>${form(v).name}</span><small>${v}</small><i>${highest>=v?'已集结':'待解锁'}</i></div>`).join('');
}
function modal(kind,html){modalKind=kind;lastFocus=document.activeElement;$('dialog').innerHTML=html;$('dialogLayer').classList.remove('hidden');setTimeout(()=>$('dialog').querySelector('button')?.focus(),0)}
function closeModal(){modalKind='';$('dialogLayer').classList.add('hidden');lastFocus?.focus?.({preventScroll:true})}
function move(direction){if(modalKind||locked)return;const r=game.move(direction);if(!r.changed){if(game.over)end('loss');return}locked=true;clearTimeout(lockTimer);render(true,direction);if(r.score){$('scoreGain').textContent='+'+r.score;$('scoreGain').classList.remove('show');void $('scoreGain').offsetWidth;$('scoreGain').classList.add('show');beep(Math.log2(Math.max(...game.grid)));announce(`合成增加 ${r.score} 分，当前 ${game.score} 分`)}lockTimer=setTimeout(()=>{locked=false;if(game.won&&!game.continuing)end('win');else if(game.over)end('loss')},150)}
function reset(){clearTimeout(lockTimer);locked=false;game.reset();closeModal();render();$('scoreGain').textContent='';board.focus({preventScroll:true});toast('新一局开始，先合成两颗奶蛋吧')}
function undo(){if(locked)return;if(!game.undo()){toast('本局暂时不能撤回');return}closeModal();render();toast(`已退回一步，还剩 ${game.undos} 次撤回`);announce('已退回一步')}
function end(kind){const win=kind==='win';modal(kind,`<div class="dialog-tag">${win?'MILK POWER · LEVEL UP':'A LITTLE MILK BREAK'}</div><div class="modal-art">${MilkArt.svg(win?'hero':'egg')}</div><h2 id="dialogTitle">${win?'王者奶龙，合成成功！':'这块地，有点挤。'}</h2><p>${win?'2048 达成！你的奶家族已经进化到王者。<br>还可以继续挑战更高数字。':'已经没有可移动或合并的方块。<br>换个思路，再养一只更厉害的奶龙。'}</p><div class="result-stats"><div><b>${game.score}</b><span>本局得分</span></div><div><b>${Math.max(...game.grid)}</b><span>最高合成</span></div><div><b>${game.moves}</b><span>有效步数</span></div></div>${win?'<button class="primary" id="keep">继续向上合成 →</button>':game.undos&&game.history.length?'<button class="primary" id="saveUndo">撤回一步，救一下 ↶</button>':'<button class="primary" id="newGame">再来一局 ↻</button>'}${win||game.undos&&game.history.length?'<button class="secondary" id="newGame">重新开局</button>':''}`);if($('keep'))$('keep').onclick=()=>{game.continue();closeModal();board.focus({preventScroll:true});if(game.over)end('loss')};if($('saveUndo'))$('saveUndo').onclick=undo;$('newGame').onclick=reset;announce(win?'2048 达成，合成王者奶龙！':'棋盘已满，游戏结束')}
$('restart').onclick=()=>{if(!game.moves){reset();return}modal('restart','<div class="dialog-tag">A NEW BEGINNING</div><h2 id="dialogTitle">再养一只奶龙？</h2><p>重新开局会清空当前棋盘和得分，<br>你的个人最佳会保留。</p><button id="confirmReset" class="primary">重新开局 ↻</button><button id="cancelReset" class="secondary">继续这一局</button>');$('confirmReset').onclick=reset;$('cancelReset').onclick=closeModal};
$('undo').onclick=undo;$('help').onclick=()=>{if(modalKind)return;modal('help',`<div class="dialog-tag">HOW TO MERGE</div><h2 id="dialogTitle">让相同的奶家族碰一碰。</h2><ul><li><b>移动：</b>方向键、WASD、屏幕方向按钮，或在棋盘上滑动，所有方块一起移动。</li><li><b>合成：</b>两个相同数字相撞会合成双倍数字，每块每步最多参与一次合成。合成后的数字就是增加的分数。</li><li><b>新方块：</b>每次有效移动后，随机空格会出现一个 2 或 4。无效移动不会新增方块。</li><li><b>目标：</b>合成 2048 王者奶龙即可获胜，也可以继续向更高数字挑战。无空位且无法合并时结束。</li><li><b>撤回：</b>每局最多撤回 3 次，回到上一步的棋盘和得分。个人最佳记录不会因撤回而下降。</li></ul><button class="primary" id="closeHelp">奶龙懂了，开始合成 ✓</button>`);$('closeHelp').onclick=closeModal};
$('sound').onclick=()=>{sound=!sound;$('sound').textContent='♫ 音效'+(sound?'开':'关');beep(2)};
document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>move(b.dataset.dir));
document.addEventListener('keydown',e=>{if(modalKind){if(e.key==='Escape'&&['help','restart'].includes(modalKind)){e.preventDefault();closeModal();return}if(e.key==='Tab'){const bs=[...$('dialog').querySelectorAll('button')];if(e.shiftKey&&document.activeElement===bs[0]){e.preventDefault();bs.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===bs.at(-1)){e.preventDefault();bs[0]?.focus()}}return}const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};const dir=keys[e.key]||keys[e.key.toLowerCase()];if(dir){e.preventDefault();move(dir)}});
board.addEventListener('pointerdown',e=>{if(modalKind)return;gesture={x:e.clientX,y:e.clientY,id:e.pointerId};board.setPointerCapture?.(e.pointerId)});
board.addEventListener('pointerup',e=>{if(!gesture)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;e.preventDefault();move(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up')});board.addEventListener('pointercancel',()=>gesture=null);
render();
