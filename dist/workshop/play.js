(function(){
  'use strict';
  const $=id=>document.getElementById(id), dialog=$('dialog'), catalog=globalThis.WorkshopCatalog||[];
  const requested=new URLSearchParams(location.search).get('game'), item=catalog.find(x=>x.id===Number(requested??342));
  let game,history=[],lastLabel='',pending='',focused=null;
  function storage(key,value){try{if(value!==undefined)localStorage.setItem(key,String(value));else return localStorage.getItem(key);}catch{}return null;}
  function error(message){const status=$('load-state');status.hidden=false;status.textContent=message+'　';const a=document.createElement('a');a.href='../#games';a.textContent='返回游戏厅';status.append(a);}
  if(!item){error('没有找到这款游戏。');return;}
  globalThis.registerGame=g=>{if(g.id===item.id)game=g;};
  const savedKey='workshop-best-'+item.id;
  function modal(kind){
    pending=kind;
    if(!dialog.open)focused=document.activeElement;
    const isWin=kind==='win', isRules=kind==='rules', reset=kind==='reset';
    $('modal-section').textContent=game.title;
    $('modal-title').textContent=isWin?'挑战通过':isRules?'玩法说明':reset?'重新开始这局？':'已暂停';
    $('modal-text').textContent=isWin?'奶龙用 '+(history.length-1)+' 步完成挑战。个人最佳 '+(storage(savedKey)||history.length-1)+' 步。':isRules?game.goal+' '+game.rule:reset?'当前局面的步数将归零。':'当前局面和步数已保留。';
    const area=$('modal-actions');area.replaceChildren();
    function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;area.append(b);}
    if(isWin||reset)button(isWin?'再玩一次':'重新开始',()=>{dialog.close();restart();});
    if(isWin){const family=catalog.filter(g=>g.family===item.family);const following=family[(family.indexOf(item)+1)%family.length];const a=document.createElement('a');a.href='?game='+following.id;a.textContent='下一款';area.append(a);}
    else button(reset?'保留本局':'继续游戏',()=>dialog.close());
    if(!dialog.open)dialog.showModal();
  }
  dialog.addEventListener('close',()=>{pending='';if(focused&&focused.isConnected)focused.focus({preventScroll:true});});
  dialog.addEventListener('cancel',e=>{if(pending==='win'){e.preventDefault();dialog.close();}});
  function restart(){history=[structuredClone(game.initial)];lastLabel='';render();}
  function undo(){if(history.length<2||dialog.open)return;history.pop();lastLabel='已撤销一步';render();}
  function play(index){
    if(dialog.open||game.win(history.at(-1)))return;
    const move=MilkWorkshop.moves(game,history.at(-1))[index];if(!move?.next)return;
    history.push(move.next);lastLabel=move.name;render();
    if(game.win(move.next)){
      const old=Number(storage(savedKey));const n=history.length-1;if(!old||n<old)storage(savedKey,n);
      $('best').textContent=storage(savedKey)||n;modal('win');
    }
  }
  function render(){
    const state=history.at(-1), actions=MilkWorkshop.moves(game,state), won=game.win(state);
    const board=$('board');board.replaceChildren();
    if(item.id===633){
      ChromaStudio.rows(state).forEach(([name,value,ready])=>{const row=document.createElement('div'),label=document.createElement('span'),v=document.createElement('strong');row.className='inspection';row.dataset.ready=ready;label.textContent=name;v.textContent=value;row.append(label,v);board.append(row);});
    } else if(game.view){MilkWorkshop.show(game,state).forEach(line=>{const row=document.createElement('div');row.textContent=line;board.append(row);});}
    else game.labels.forEach((label,i)=>{const row=document.createElement('div'),name=document.createElement('span'),n=document.createElement('b');row.className='data-row';name.textContent=label;n.textContent=Array.isArray(state[i])?state[i].join(' '):String(state[i]??'—');row.append(name,n);board.append(row);});
    $('instrument').innerHTML=item.id===633?ChromaStudio.monitor(state):WorkshopPlate(item.id,state,game.labels,history);
    const holder=$('actions'),current=document.activeElement?.dataset?.action;holder.replaceChildren();
    actions.forEach((move,i)=>{const b=document.createElement('button');b.type='button';b.dataset.action=i;b.disabled=!move.next||won;b.onclick=()=>play(i);const name=document.createElement('span');name.textContent=item.id===633?ChromaStudio.actionLabel(i,state):move.name;b.append(name);if(i<9){const key=document.createElement('kbd');key.textContent=i+1;key.setAttribute('aria-hidden','true');b.append(key);}holder.append(b);});
    const firstEnabled=holder.querySelector('button:not(:disabled)');if(firstEnabled)firstEnabled.classList.add('primary');
    if(current!==undefined)holder.querySelector('[data-action="'+current+'"]:not(:disabled)')?.focus({preventScroll:true});
    $('steps').textContent=history.length-1;$('best').textContent=storage(savedKey)||'—';$('undo').disabled=history.length<2;$('feedback').textContent=lastLabel?'刚才 · '+lastLabel:'';
    $('panel-status').textContent=won?'挑战通过':actions.some(m=>m.next)?'可操作':'本局无路可走，可撤销或重新开始';
  }
  $('undo').onclick=undo;$('restart').onclick=()=>history.length>1?modal('reset'):restart();
  $('rules').onclick=()=>modal('rules');$('pause').onclick=()=>modal('pause');
  document.addEventListener('keydown',e=>{if(!game||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const k=e.key.toLowerCase();if(dialog.open){if(k==='p'&&pending==='pause'){e.preventDefault();dialog.close();}return;}if(k==='p'||k==='escape'){e.preventDefault();modal('pause');}else if(k==='z'){e.preventDefault();undo();}else if(/^[1-9]$/.test(k)){play(Number(k)-1);}});
  const loader=document.createElement('script');loader.src='packs/'+item.file;
  loader.onload=()=>{if(!game){error('规则文件未包含此游戏。');return;}document.body.dataset.game=String(item.id);document.title=game.title+' · 奶龙游戏厅';$('title').textContent=game.title;$('goal').textContent=game.goal;$('family').textContent=item.family;$('serial').textContent=String(item.id).padStart(4,'0');$('hint').textContent=game.rule;$('par').textContent=item.par;$('load-state').hidden=true;$('game').hidden=false;storage('milkArcadeLast',JSON.stringify({url:'workshop/?game='+item.id,name:item.title}));restart();};
  loader.onerror=()=>error('规则文件读取失败。');document.head.append(loader);
})();
