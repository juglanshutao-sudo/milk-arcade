(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const catalog = globalThis.MilkFestivalCatalog;
  const id = new URLSearchParams(location.search).get('game');
  if (!id) { location.replace((location.protocol==='file:'?'../index.html':'../')+'?type=festival#games'); return; }
  const meta = catalog.find(g => g.id === id);
  if (!meta) { get('missing').hidden = false; return; }
  let game, session;
  const board = get('board'), actions = get('actions'), cover = get('cover');
  const text = (id, value) => { get(id).textContent = value; };
  const picture = (id, key) => { get(id).innerHTML = MilkArt.svg(key); };
  const foe = MilkArt.names[meta.foe] || '梗怪';
  get('main').hidden = false;
  document.title = meta.name + ' · 奶龙游戏厅';
  text('title', meta.name); text('family', meta.familyName); text('number', String(meta.no).padStart(3,'0') + ' / 100');
  text('rule', meta.rule); text('controls', meta.controls); text('foeName', foe);
  picture('heroArt','hero'); picture('foeArt',meta.foe); picture('portrait','hero');
  const siblings = catalog.filter(g => g.family === meta.family);
  const next = siblings[(siblings.indexOf(meta) + 1) % siblings.length];
  get('next').href = '?game=' + next.id;
  text('next','下一款 · ' + next.name);
  function remember() {
    try { localStorage.setItem('milkArcadeLast', JSON.stringify({url:'festival/?game=' + id,name:meta.name})); } catch {}
  }
  function overlay(title,detail,label,mainAction,showRestart=false) {
    board.inert = true; actions.inert = true; cover.hidden = false;
    text('coverTitle', title); text('coverText', detail); text('primary', label);
    get('primary').onclick = mainAction; get('secondary').hidden = !showRestart;
  }
  function playSurface() {
    board.inert = false; actions.inert = false; cover.hidden = true;
    get('pause').hidden = false; text('light','挑战进行中'); board.focus({preventScroll:true});
  }
  function start() {
    if (!game) return;
    session?.dispose(); board.replaceChildren(); actions.replaceChildren(); text('status','');
    const run = { phase:'playing', keys:new Set(), hooks:[], jobs:new Set(), frames:[], holds:new Set(), last:performance.now(), raf:0 };
    session = run;
    const active = () => session === run && run.phase === 'playing';
    function release() { run.keys.clear(); for (const reset of run.holds) reset(); }
    run.dispose = () => { run.phase = 'closed'; cancelAnimationFrame(run.raf); release(); run.jobs.clear(); run.frames.length=0; };
    function finish(won, message) {
      if (!active()) return;
      run.phase = 'done'; release(); run.jobs.clear(); cancelAnimationFrame(run.raf); get('pause').hidden=true;
      const title = won === null ? '双方平局' : won ? '奶龙挑战成功！' : '这回惜败';
      text('light','本局结束'); overlay(title,message,'再玩一局',start); get('primary').focus({preventScroll:true});
    }
    run.pause = () => {
      if (!active()) return;
      run.phase = 'paused'; release(); cancelAnimationFrame(run.raf); get('pause').hidden=true;
      text('light','已暂停'); overlay('挑战已暂停','准备好了就接着玩。','继续挑战',() => {
        run.phase='playing'; run.last=performance.now(); playSurface(); run.raf=requestAnimationFrame(tick);
      },true); get('primary').focus({preventScroll:true});
    };
    run.dispatch = event => { if(active()) for (const fn of run.hooks) { if (!active()) break; fn(event); } };
    function schedule(delay, callback, repeat) {
      const period = Math.max(1,Number(delay)||1), job = {left:period,period,callback,repeat};
      run.jobs.add(job); return () => run.jobs.delete(job);
    }
    function tick(now) {
      if (!active()) return;
      const elapsed = Math.min(150,Math.max(0,now-run.last)); run.last=now;
      for (const job of Array.from(run.jobs)) {
        if (!active()) return;
        if (!run.jobs.has(job)) continue;
        job.left-=elapsed;
        if(job.left<=0) {
          if(job.repeat) job.left+=job.period; else run.jobs.delete(job);
          job.callback();
        }
      }
      for (const fn of run.frames) { if (!active()) return; fn(Math.min(.06,elapsed/1000)); }
      if (active()) run.raf=requestAnimationFrame(tick);
    }
    function button(label, fn) {
      const btn=document.createElement('button'); btn.type='button'; btn.textContent=label;
      btn.addEventListener('click',event=>{
        if(!active()) return;
        const keepFocus = !event.detail && document.activeElement === btn;
        const at = keepFocus ? Array.from(actions.children).indexOf(btn) : -1;
        fn(event);
        if(keepFocus && active() && !actions.contains(btn)) {
          const buttons = Array.from(actions.children);
          const replacement = buttons.find(b=>!b.disabled && b.textContent===label) || buttons[at];
          if(replacement && !replacement.disabled) replacement.focus({preventScroll:true});
        }
      }); actions.append(btn); return btn;
    }
    function hold(label,code) {
      const btn=button(label,()=>{}); btn.className='hold'; let pointer=null;
      function up() { pointer=null; run.keys.delete(code); btn.classList.remove('held'); }
      run.holds.add(up);
      function hit() {
        run.keys.add(code); btn.classList.add('held');
        run.dispatch(new KeyboardEvent('keydown',{code,key:code === 'Space'?' ':code,bubbles:false}));
      }
      btn.addEventListener('pointerdown',e=>{ if(!active()||pointer!==null)return; e.preventDefault(); pointer=e.pointerId;btn.setPointerCapture?.(pointer);hit(); });
      for(const name of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(name,up);
      btn.addEventListener('click',e=>{if(!e.detail&&active()){hit();schedule(120,up,false);}});
      return btn;
    }
    function grid(cols, cells, onCell) {
      const prior=board.contains(document.activeElement)?document.activeElement.dataset.cell:undefined;
      const wrap=document.createElement('div'); wrap.className='puzzle-grid';
      wrap.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))'; wrap.style.setProperty('--grid-max',Math.min(640,Math.max(225,cols*62))+'px');
      cells.forEach((raw,i)=>{
        const cell=raw!=null&&typeof raw==='object'?raw:{text:raw};
        const tile=document.createElement('button');tile.type='button';tile.dataset.cell=i;
        tile.textContent=cell.text??''; tile.className='t-'+(cell.tone||'plain');tile.disabled=!!cell.disabled;
        const name=cell.title||String(cell.text||'空格'); tile.title=name;
        tile.setAttribute('aria-label',(Math.floor(i/cols)+1)+' 行 '+(i%cols+1)+' 列，'+name);
        tile.addEventListener('click',()=>{if(active())onCell?.(i);});
        wrap.append(tile);
      });
      board.replaceChildren(wrap);
      if(prior!==undefined)wrap.children[Number(prior)]?.focus({preventScroll:true});
      return wrap;
    }
    const api={board,actions,keys:run.keys,status:value=>{if(active()&&get('status').textContent!==String(value))text('status',value);},finish,button,grid,hold,
      onKey:fn=>run.hooks.push(fn),after:(ms,fn)=>schedule(ms,fn,false),every:(ms,fn)=>schedule(ms,fn,true),frame:fn=>run.frames.push(fn),
      canvas:(w=600,h=360)=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;canvas.setAttribute('aria-label',meta.name+'游戏场地');board.replaceChildren(canvas);return {canvas,ctx:canvas.getContext('2d')};},
      art:(ctx,key,x,y,w,h)=>MilkArt.draw(ctx,key,x,y,w,h)
    };
    playSurface(); remember(); game.create(api); if(active())run.raf=requestAnimationFrame(tick);
  }
  get('pause').onclick=()=>session?.pause(); get('secondary').onclick=start;
  window.addEventListener('keydown',event=>{
    if(session?.phase!=='playing'||event.ctrlKey||event.metaKey||event.altKey||['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;
    if(event.code==='Escape'){event.preventDefault();session.pause();return;}
    if(event.code==='Space'&&event.target.closest?.('button')) return;
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(event.code))event.preventDefault();
    session.keys.add(event.code);session.dispatch(event);
  });
  window.addEventListener('keyup',e=>session?.keys.delete(e.code));
  window.addEventListener('blur',()=>session?.pause());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)session?.pause();});
  window.addEventListener('pagehide',()=>session?.pause());
  window.registerGame = entry => {if(entry.id===id)game=entry;};
  get('primary').disabled=true;
  overlay(meta.name,meta.rule,'开始挑战',start);
  const script=document.createElement('script');script.src='pack-'+meta.family+'.js';
  script.onload=()=>{get('primary').disabled=!game;if(!game)script.onerror();};
  script.onerror=()=>{get('primary').disabled=false;overlay('游戏暂时没有载入','请检查网络后重试。','重新载入',()=>location.reload());};
  document.head.append(script);
})();
