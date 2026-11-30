(() => {
  'use strict';
  const seq = n => Array.from({ length: n }, (_, i) => i);
  const pick = n => Math.floor(Math.random() * n);
  const cap = (v, min, max) => Math.min(max, Math.max(min, v));
  function shuffled(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function add(id, name, type, foe, rule, controls, create) {
    registerGame({ id, name, type, foe, rule, controls, create });
  }
  const cell = (text, tone, title = '', disabled = false) => ({ text, tone, title, disabled });
  const tones = ['gold', 'blue', 'mint', 'rust'];
  function ink(c, text, x, y, size = 19, color = '#faebc8', align = 'center') {
    c.fillStyle = color;
    c.font = '700 ' + size + 'px system-ui, sans-serif';
    c.textAlign = align;
    c.fillText(text, x, y);
  }
  function surface(c, w, h) {
    c.fillStyle = '#183c3e';
    c.fillRect(0, 0, w, h);
  }
  function canvasPoint(e, el) {
    const r = el.getBoundingClientRect();
    return [(e.clientX - r.left) * el.width / r.width, (e.clientY - r.top) * el.height / r.height];
  }
  function line(c, pts, color, width) {
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke();
  }
  function disc(c, x, y, r, color) {
    c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = color; c.fill();
  }

  add('simon', '奶龙回声剧场', 'puzzle', 'penguin',
    '跟着发光顺序敲回四面鼓。记谱从三拍开始，完成三段乐句得胜。',
    '观察 → 按原顺序点鼓或按 1–4。每段可以重听。', a => {
      const pads = ['☀ 日鼓', '☂ 雨鼓', '◆ 石鼓', '☾ 月鼓'];
      let melody = seq(3).map(() => pick(4)), at = 0, playing = true, generation = 0, ended = false;
      function draw(lit = -1) {
        a.grid(2, pads.map((name, i) => cell((i === lit ? '▶ ' : '') + (i + 1) + ' ' + name,
          i === lit ? 'gold' : 'muted', i === lit ? '正在发光' : name, playing)), hit);
      }
      function replay() {
        if (ended) return;
        const token = ++generation;
        playing = true; at = 0; draw(); a.status('看鼓面 · 第 ' + (melody.length - 2) + '/3 段，共 ' + melody.length + ' 拍');
        melody.forEach((n, i) => {
          a.after(300 + i * 650, () => { if (token === generation) draw(n); });
          a.after(760 + i * 650, () => { if (token === generation) draw(); });
        });
        a.after(350 + melody.length * 650, () => {
          if (token !== generation) return;
          playing = false; draw(); a.status('轮到奶龙 · 从第一拍开始复奏');
        });
      }
      function hit(i) {
        if (playing || ended) return;
        if (i !== melody[at]) {
          playing = true; draw(); a.status('这拍不同，再听一次这段乐句。'); a.after(850, replay); return;
        }
        at++; draw(i);
        a.status('复奏 ' + at + '/' + melody.length);
        if (at < melody.length) return;
        if (melody.length === 5) { ended = true; a.finish(true, '三段回声全部准确，咕咕嘎嘎认输了。'); }
        else { playing = true; melody.push(pick(4)); a.after(550, replay); }
      }
      a.button('重听本段', () => { if (!playing) replay(); });
      a.onKey(e => { if (!e.repeat && /^[1-4]$/.test(e.key)) hit(Number(e.key) - 1); });
      replay();
    });

  add('oddity', '异形糖纸', 'action', 'crisp80',
    '一盘糖纸里，只有一张图案不同。四盘中找出全部异样糖纸，允许误点两次。',
    '逐格比对符号，点击不同的一张。', a => {
      const pairs = shuffled([['◇', '◆'], ['↗', '↘'], ['◧', '◨'], ['♧', '♤'], ['⊕', '⊗'], ['⌊', '⌈']]);
      let stage = 0, lives = 3, odd = 0, done = false;
      function round(hint = '') {
        const n = stage < 2 ? 4 : 5;
        odd = pick(n * n);
        a.grid(n, seq(n * n).map(i => cell(pairs[stage][i === odd ? 1 : 0], 'mint', '第 ' + (i + 1) + ' 张')), hit);
        a.status(hint + '第 ' + (stage + 1) + '/4 盘 · 失误余量 ' + (lives - 1));
      }
      function hit(i) {
        if (done) return;
        if (i !== odd) {
          lives--;
          if (!lives) { done = true; a.finish(false, '三次看走眼，妙脆角猫藏好了最后一张。'); }
          else a.status('这一张和大多数相同，继续找。剩余失误余量 ' + (lives - 1));
          return;
        }
        if (++stage === 4) { done = true; a.finish(true, '四张异样糖纸全部找到。'); }
        else round('找到了！');
      }
      round();
    });

  const masks = [
    ['香蕉猫', c => {
      c.moveTo(-10,-81); c.lineTo(7,-86); c.lineTo(12,-60);
      c.bezierCurveTo(92,-13,63,72,30,70); c.lineTo(18,79); c.lineTo(2,77); c.lineTo(0,69);
      c.lineTo(-19,71); c.lineTo(-23,78); c.lineTo(-37,76); c.lineTo(-33,60);
      c.bezierCurveTo(-73,7,-46,-32,-6,-61); c.closePath();
      c.moveTo(-42,-6); c.bezierCurveTo(-71,12,-76,42,-81,54); c.lineTo(-71,57); c.bezierCurveTo(-63,33,-58,19,-42,12);
      c.moveTo(46,-5); c.bezierCurveTo(68,12,78,38,77,54); c.lineTo(67,54); c.bezierCurveTo(64,32,54,19,44,12);
    }],
    ['骑士小猫', c => {
      c.moveTo(-30,-22); c.lineTo(-31,-50); c.lineTo(-12,-38); c.quadraticCurveTo(0,-44,14,-37); c.lineTo(33,-51); c.lineTo(30,-22);
      c.quadraticCurveTo(38,0,18,10); c.lineTo(66,63); c.lineTo(28,53); c.lineTo(27,72); c.lineTo(9,73); c.lineTo(4,53); c.lineTo(-6,54); c.lineTo(-10,73);
      c.lineTo(-27,73); c.lineTo(-25,42); c.lineTo(-37,28); c.lineTo(-49,28); c.lineTo(-48,37); c.lineTo(-55,37); c.lineTo(-55,12); c.lineTo(-67,12); c.lineTo(-67,6);
      c.lineTo(-55,6); c.lineTo(-55,-75); c.lineTo(-50,-89); c.lineTo(-46,-75); c.lineTo(-46,6); c.lineTo(-36,6); c.lineTo(-35,11); c.lineTo(-19,9); c.quadraticCurveTo(-37,-1,-30,-22);
    }],
    ['草地牛', c => {
      c.moveTo(-35,-41); c.quadraticCurveTo(-51,-60,-55,-47); c.quadraticCurveTo(-57,-34,-40,-27);
      c.lineTo(-68,-35); c.quadraticCurveTo(-59,-14,-37,-18); c.quadraticCurveTo(-45,-1,-34,12);
      c.lineTo(-65,30); c.lineTo(-58,47); c.lineTo(-46,37); c.lineTo(-48,30); c.lineTo(-30,24);
      c.lineTo(-45,56); c.lineTo(-44,73); c.lineTo(-30,74); c.lineTo(-22,54); c.quadraticCurveTo(0,63,23,54);
      c.lineTo(32,74); c.lineTo(45,73); c.lineTo(45,56); c.lineTo(30,24); c.lineTo(48,30); c.lineTo(46,37); c.lineTo(58,47); c.lineTo(65,30); c.lineTo(34,12);
      c.quadraticCurveTo(45,-1,37,-18); c.quadraticCurveTo(59,-14,68,-35); c.lineTo(40,-27); c.quadraticCurveTo(57,-34,55,-47); c.quadraticCurveTo(51,-60,35,-41);
      c.quadraticCurveTo(0,-61,-35,-41);
    }],
    ['肥嘟嘟', c => {
      c.moveTo(-26,-39); c.bezierCurveTo(-41,-103,-18,-108,-9,-48);
      c.bezierCurveTo(11,-107,45,-100,16,-43); c.quadraticCurveTo(43,-24,31,2);
      c.quadraticCurveTo(23,14,16,16); c.lineTo(29,29); c.quadraticCurveTo(51,37,38,47); c.lineTo(25,41);
      c.lineTo(29,68); c.quadraticCurveTo(35,81,15,80); c.lineTo(7,61); c.lineTo(-8,61); c.lineTo(-13,78); c.lineTo(-32,79); c.lineTo(-24,42);
      c.quadraticCurveTo(-48,48,-44,32); c.lineTo(-25,16); c.quadraticCurveTo(-48,14,-49,-2); c.quadraticCurveTo(-60,-26,-38,-29); c.lineTo(-26,-39);
    }]
  ];

  add('shadow', '幕布后的梗敌', 'puzzle', 'knightCat',
    '看剪影的外轮廓，认出藏在幕布后的对手。连闯四幕。',
    '观察耳朵、服装和道具，在四个名字里选择。', a => {
      const { ctx: c } = a.canvas(600, 300);
      const queue = shuffled(seq(masks.length));
      let round = 0, misses = 0, done = false;
      function draw() {
        surface(c,600,300); disc(c,300,148,120,'#f7d892'); disc(c,300,148,109,'#f8e5b8');
        c.save(); c.translate(300,151); c.beginPath(); masks[queue[round]][1](c); c.fillStyle='#273a41'; c.fill(); c.restore();
        a.status('第 ' + (round + 1) + '/4 幕 · 轮廓里藏着谁？');
      }
      function choose(i) {
        if (done) return;
        if (i !== queue[round]) {
          if (++misses === 3) { done = true; a.finish(false, '三次猜错，敌人从幕后溜走了。'); }
          else a.status('再观察耳尖和手边的东西。还能猜错 ' + (2 - misses) + ' 次。');
        } else if (++round === queue.length) { done = true; a.finish(true, '奶龙认出了全部四个剪影。'); }
        else draw();
      }
      shuffled(seq(masks.length)).forEach(i => a.button(masks[i][0], () => choose(i)));
      draw();
    });

  add('cipher', '奶龙换字电台', 'puzzle', 'kangaroo',
    '每个密字符号始终对应一个汉字。用两条已知电报作字典，译出三条新指令。',
    '逐个点选汉字组成译文。可以撤回，再按核对。', a => {
      const chars = ['云','门','东','开','灯','北'], symbols = shuffled(['●','▲','◆','★','☾','✚']);
      const messages = shuffled([[2,0,1],[3,5,1],[5,1,4],[3,2,4]]).slice(0,3);
      const {ctx:c} = a.canvas(600,290);
      let round = 0, word = [], done = false;
      function draw(note = '') {
        surface(c,600,290);
        const packet = ids => ids.map(i => symbols[i]).join('  ');
        ink(c,'截获的对照电报',300,37,19,'#e8c274');
        ink(c,packet([0,1,2])+'  =  云 门 东',300,80,24);
        ink(c,packet([3,4,5])+'  =  开 灯 北',300,120,24);
        line(c,[[60,151],[540,151]],'#527270',2);
        ink(c,packet(messages[round]),300,205,32,'#ffda83');
        ink(c,seq(3).map(i=>word[i] === undefined ? '＿' : chars[word[i]]).join('　'),300,252,26);
        a.status(note || '第 '+(round+1)+'/3 封 · 按字典译出下方三个符号');
      }
      shuffled(seq(6)).forEach(i => a.button(chars[i], () => { if (!done && word.length < 3) { word.push(i); draw(); } }));
      a.button('撤回一字', () => { if (!done) { word.pop(); draw(); } });
      a.button('核对译文', () => {
        if (done) return;
        if (!messages[round].every((v,i) => word[i] === v)) { draw('译文尚不吻合，可撤回修改。'); return; }
        if (++round === 3) { done = true; a.finish(true,'三份指令全部破译。'); }
        else { word=[]; draw('译文正确，下一份电报已抵达。'); }
      });
      draw();
    });

  add('balance', '九枚星币', 'puzzle', 'crisp100',
    '九枚星币中，恰有一枚更轻。天平只能称两次，找出它。',
    '点币在「桌面→左盘→右盘→桌面」间切换，两盘同数才能称。结束后点可疑币，再指认。', a => {
      const light=pick(9), history=[];
      let sides=Array(9).fill(0), guess=-1, guessing=false, done=false;
      function draw(hint='') {
        a.grid(3, sides.map((side,i) => cell((i+1)+'号 '+(guessing ? (i===guess?'✓ 指认':'星币') : ['桌面','← 左盘','右盘 →'][side]), guessing ? (i===guess?'gold':'muted') : ['muted','mint','rust'][side])), i=>{
          if(done)return;
          if(guessing)guess=i;else sides[i]=(sides[i]+1)%3;
          draw();
        });
        a.status([hint, ...history, guessing?'选中一枚，再按「确认指认」。':'剩余称量 '+(2-history.length)+' 次'].filter(Boolean).join(' ｜ '));
      }
      a.button('称一次',()=>{
        if(done || guessing)return;
        const left=seq(9).filter(i=>sides[i]===1), right=seq(9).filter(i=>sides[i]===2);
        if(!left.length || left.length!==right.length){draw('两盘各放相同数量，至少一枚。');return;}
        const outcome=left.includes(light)?'左轻':right.includes(light)?'右轻':'等重';
        history.push(left.map(i=>i+1).join('、')+' 对 '+right.map(i=>i+1).join('、')+' → '+outcome);
        sides=Array(9).fill(0); if(history.length===2)guessing=true; draw();
      });
      a.button('进入指认',()=>{if(!done){guessing=true;draw();}});
      a.button('确认指认',()=>{
        if(done)return;
        if(!guessing || guess<0){draw('进入指认后请先点一枚星币。');return;}
        done=true; a.finish(guess===light,(light+1)+'号是轻币。'+(guess===light?'奶龙找到了它。':'本次指认未中。'));
      });
      draw();
    });

  add('tuning', '双轨调频室', 'puzzle', 'penguin',
    '用旋钮调整蓝色波形，让它的周期和振幅都和金色参考轨吻合。调准两台接收机。',
    '频率改变波峰数量，振幅改变波峰高度。用视觉即可校准，也可点试听。', a=>{
      const {ctx:c}=a.canvas(600,300);
      let round=0, freq=1, amp=1, tf=2+pick(4), ta=2+pick(3), done=false;
      function wave(y,f,v,color) {
        line(c,[[45,y],[555,y]],'#546d68',1);
        line(c,seq(301).map(i=>[45+i*1.7,y-Math.sin(i/300*Math.PI*2*f)*v*10]),color,3);
      }
      function draw(note='') {
        surface(c,600,300); ink(c,'目标轨',300,28,18,'#f6ce7a');wave(83,tf,ta,'#f4c767');
        ink(c,'你的接收机',300,172,18,'#95dfdf');wave(230,freq,amp,'#83dfe6');
        a.status((note?note+' ｜ ':'')+'第 '+(round+1)+'/2 台 · 频率 '+freq+' · 振幅 '+amp);
      }
      function knob(df,da){if(!done){freq=cap(freq+df,1,6);amp=cap(amp+da,1,4);draw();}}
      [['频率 −',-1,0],['频率 +',1,0],['振幅 −',0,-1],['振幅 +',0,1]].forEach(([label,df,da])=>a.button(label,()=>knob(df,da)));
      function sound(f,v) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if(!Audio){draw('此设备可直接看波形校准');return;}
        try {
          const audio=new Audio(), oscillator=audio.createOscillator(),gain=audio.createGain();
          oscillator.frequency.value=170+f*60;
          gain.gain.setValueAtTime(.0001,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.015*v,audio.currentTime+.03);
          gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.34);
          oscillator.connect(gain);gain.connect(audio.destination);oscillator.start();oscillator.stop(audio.currentTime+.35);
          oscillator.onended=()=>audio.close().catch(()=>{});
        }catch{draw('请看波形校准');}
      }
      a.button('试听目标',()=>{if(!done)sound(tf,ta);});a.button('试听当前',()=>{if(!done)sound(freq,amp);});
      a.button('锁定波形',()=>{
        if(done)return;
        if(freq!==tf||amp!==ta){draw(freq!==tf?'数数金色轨道有几个波峰':'波峰数已对齐，再比较高度');return;}
        if(++round===2){done=true;a.finish(true,'两台接收机均已锁定。');return;}
        tf=(tf%5)+1; ta=(ta%4)+1;draw('首台校准成功');
      });
      draw();
    });

  add('tangram', '奶龙拼板工坊', 'puzzle', 'knightCat',
    '用方砖、弯钩、反钩和长条四块拼板，正好铺满四乘四轮廓。',
    '选一块，按「旋转」调整预览。点击轮廓放置，或按方向键移动白框、空格放置。用 Tab 切换按钮，回车操作。选中已放的块可重放。', a=>{
      const pieces=[
        [[0,0],[1,0],[0,1],[1,1]],
        [[0,0],[0,1],[0,2],[1,2]],
        [[1,0],[1,1],[1,2],[0,2]],
        [[0,0],[1,0],[2,0],[3,0]]
      ];
      const labels=['方砖','弯钩','反钩','长条'], colors=['#ebca76','#83d2c8','#ed9d85','#aad1ed'];
      const positions=pieces.map(()=>null), turns=[0,0,0,0];
      const {canvas,ctx:c}=a.canvas(600,330);
      let sel=0,done=false;
      let col=0,row=0;
      canvas.tabIndex=0;
      const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      function shape(i) {
        let points=pieces[i];
        for(let turn=0;turn<turns[i];turn++){
          const rotated=points.map(([x,y])=>[-y,x]);
          const ox=Math.min(...rotated.map(p=>p[0])), oy=Math.min(...rotated.map(p=>p[1]));
          points=rotated.map(([x,y])=>[x-ox,y-oy]);
        }
        return points;
      }
      function draw(note=''){
        surface(c,600,330);
        for(let y=0;y<4;y++)for(let x=0;x<4;x++){c.fillStyle='#416462';c.fillRect(28+x*69,26+y*69,65,65);}
        positions.forEach((points,i)=>points?.forEach(([x,y])=>{
          c.fillStyle=colors[i];c.fillRect(28+x*69,26+y*69,65,65);ink(c,String(i+1),60+x*69,68+y*69,20,'#243f40');
        }));
        const left=30+col*69,top=28+row*69;
        const border=[[left,top],[left+61,top],[left+61,top+61],[left,top+61],[left,top]];
        line(c,border,'#1a383c',7);
        line(c,border,'#fffdf0',3);
        ink(c,'待放拼板',449,61,19);
        const preview=shape(sel), x0=384, y0=100;
        preview.forEach(([x,y])=>{c.fillStyle=colors[sel];c.fillRect(x0+x*32,y0+y*32,29,29);});
        ink(c,labels[sel],448,257,25,colors[sel]);
        ink(c,'以预览框左上角定位',448,291,15,'#c2d5c7');
        const progress='已铺 '+positions.filter(Boolean).length+'/4 块 · '+labels[sel]+' · 第 '+(row+1)+' 行 '+(col+1)+' 列';
        a.status(note ? note+'　'+progress : progress);
      }
      labels.forEach((label,i)=>a.button(label,()=>{
        if(done)return;
        sel=i;positions[i]=null;draw();
      }));
      a.button('旋转 ↻',()=>{if(!done){positions[sel]=null;turns[sel]=(turns[sel]+1)%4;draw();}});
      a.button('清空轮廓',()=>{if(!done){positions.fill(null);sel=0;draw();}});
      function place() {
        if(done)return;
        const proposed=shape(sel).map(([dx,dy])=>[col+dx,row+dy]);
        if(proposed.some(([nx,ny])=>nx>3||ny>3||positions.some((p,i)=>i!==sel&&p?.some(([u,v])=>u===nx&&v===ny)))){
          draw('这里超出边框或压住了别的拼板，试试旋转。');return;
        }
        positions[sel]=proposed;
        const next=positions.findIndex(p=>!p);
        if(next===-1){draw('轮廓已填满');done=true;a.finish(true,'十六格全部拼好，四块拼板严丝合缝。');}
        else {sel=next;draw();}
      }
      canvas.addEventListener('pointerdown',e=>{
        const [px,py]=canvasPoint(e,canvas),x=Math.floor((px-28)/69),y=Math.floor((py-26)/69);
        if(done||x<0||x>3||y<0||y>3)return;
        col=x;row=y;
        canvas.focus({preventScroll:true});
        place();
      });
      a.onKey(e=>{
        if(done)return;
        const step=directions[e.code];
        if(step) {
          e.preventDefault();
          col=cap(col+step[0],0,3);row=cap(row+step[1],0,3);
          canvas.focus({preventScroll:true});
          draw();
        } else if(e.code==='Space'&&!e.repeat&&!e.target?.closest?.('button, a')) {
          e.preventDefault();
          place();
        }
      });
      draw();
    });

  add('constellation','奶龙一笔星图','puzzle','crisp40',
    '沿星间虚线走完七条边，每条边只走一次。星星可以重复经过。',
    '先点起点，再点相邻星星。任选画面内的星，或用下方字母按钮。',a=>{
      const {canvas,ctx:c}=a.canvas(600,340);
      const p=[[130,145],[300,43],[470,145],[470,278],[130,278],[300,208]];
      const edges=[[0,1],[1,2],[2,3],[3,4],[4,0],[0,5],[5,2]];
      // A and C have odd degree. Starting from either permits an Euler trail.
      let path=[],used=new Set(),done=false;
      function draw(note=''){
        surface(c,600,340);
        edges.forEach(([u,v],i)=>{
          c.setLineDash(used.has(i)?[]:[7,7]);
          line(c,[p[u],p[v]],used.has(i)?'#f5cc72':'#93a9a1',used.has(i)?5:3);
        });
        c.setLineDash([]);
        p.forEach(([x,y],i)=>{disc(c,x,y,20,i===path[path.length-1]?'#f8cc6d':'#b3ddd1');ink(c,String.fromCharCode(65+i),x,y+7,19,'#163d3b');});
        a.status((note?note+' ｜ ':'')+'已走 '+used.size+'/7 条边');
      }
      function connect(i){
        if(done)return;
        if(!path.length){path.push(i);draw('从 '+String.fromCharCode(65+i)+' 星起笔');return;}
        const tail=path[path.length-1], idx=edges.findIndex(([u,v])=>(u===tail&&v===i)||(v===tail&&u===i));
        if(idx<0||used.has(idx)){draw('请选择仍有虚线通向的相邻星');return;}
        path.push(i);used.add(idx);draw();
        if(used.size===edges.length){done=true;a.finish(true,'星图一笔点亮。');}
        else if(edges.every(([u,v],j)=>used.has(j)||(u!==i&&v!==i)))draw('这个端点走不下去了，可以退一步');
      }
      canvas.addEventListener('pointerdown',e=>{
        const [x,y]=canvasPoint(e,canvas);const i=p.findIndex(([u,v])=>Math.hypot(x-u,y-v)<32);if(i!==-1)connect(i);
      });
      p.forEach((_,i)=>a.button(String.fromCharCode(65+i),()=>connect(i)));
      a.button('退一步',()=>{
        if(done||!path.length)return;
        const last=path.pop(), tail=path[path.length-1];
        const idx=edges.findIndex(([u,v])=>(u===last&&v===tail)||(v===last&&u===tail));
        used.delete(idx);draw();
      });
      a.button('提示',()=>draw('先数分叉，奇数条线相连的 A 或 C 适合做起点')); draw();
    });

  add('hourglass','七分钟沙钟','puzzle','kangaroo',
    '手边只有三分钟和五分钟沙漏。从零开始，准确在第七分钟鸣铃。',
    '翻转会交换上下两侧的沙。按「等到漏尽」跳到下一只沙漏见底，时刻只在等待时推进。',a=>{
      const {ctx:c}=a.canvas(600,300);
      const capacity=[3,5]; let left=[0,0],time=0,done=false;
      function draw(note=''){
        surface(c,600,300);
        capacity.forEach((total,i)=>{
          const x=187+i*226,top=63,mid=147,bot=231,width=54;
          const upper=left[i]/total,lower=1-upper;
          const triangle=(p,fill)=>{c.beginPath();p.forEach(([u,v],j)=>j?c.lineTo(u,v):c.moveTo(u,v));c.closePath();c.fillStyle=fill;c.fill();};
          const h1=Math.sqrt(upper)*(mid-top),h2=(1-Math.sqrt(1-lower))*(bot-mid);
          triangle([[x,mid],[x-width*h1/(mid-top),mid-h1],[x+width*h1/(mid-top),mid-h1]],'#f5c46a');
          const side=width*(1-h2/(bot-mid));
          triangle([[x-width,bot],[x-side,bot-h2],[x+side,bot-h2],[x+width,bot]],'#f5c46a');
          line(c,[[x-width,top],[x+width,top],[x-width,bot],[x+width,bot],[x-width,top]],'#d0e4d5',3);
          ink(c,total+' 分钟漏',x,39);ink(c,'上层剩 '+left[i]+' 分',x,271,18,'#ead493');
        });
        a.status((note?note+' ｜ ':'')+'已过 '+time+' 分钟 · 目标 7 分钟');
      }
      function reset(){time=0;left=[0,0];draw();}
      capacity.forEach((n,i)=>a.button('翻 '+n+' 分钟漏',()=>{if(!done){left[i]=n-left[i];draw();}}));
      a.button('等到漏尽',()=>{
        if(done)return;
        const running=left.filter(v=>v>0);
        if(!running.length){draw('先翻转一只沙漏');return;}
        const dt=Math.min(...running);time+=dt;left=left.map(v=>Math.max(0,v-dt));
        draw(time>7?'时间已过，可重新计时':'一只沙漏刚刚见底');
      });
      a.button('鸣铃',()=>{
        if(done)return;
        if(time===7){done=true;a.finish(true,'正好七分钟，奶龙准点鸣铃。');}
        else draw(time<7?'还没到七分钟':'已过七分钟，重新计时再试');
      });
      a.button('重新计时',()=>{if(!done)reset();}); draw();
    });

  add('trace','云海走线笔','action','banana',
    '让奶龙沿弯曲导线向前，一直走到右端。离开线槽会回到最近点亮的路标。',
    '按住笔尖向右拖，或用方向键移动。点亮沿线五个路标后抵达终点。',a=>{
      const {canvas,ctx:c}=a.canvas(600,310);canvas.style.touchAction='none';
      const start=45,end=555,markers=[135,230,325,420,505,555],radius=20;
      const curve=x=>155+58*Math.sin((x-start)/65)+27*Math.sin((x-start)/29);
      const points=seq(256).map(i=>[start+(end-start)*i/255,curve(start+(end-start)*i/255)]);
      let x=start,y=curve(start),check=0,drag=false,target=null,pointer=null,done=false;
      function draw(){
        surface(c,600,310);line(c,points,'#718f82',radius*2);line(c,points,'#315e59',radius*2-5);
        c.setLineDash([4,8]);line(c,points,'#779889',2);c.setLineDash([]);
        markers.forEach((m,i)=>{disc(c,m,curve(m),i===5?11:7,i<check?'#f4bc63':'#9bb9a2');});
        disc(c,x,y,12,'#ffe09a');disc(c,x,y,5,'#6a503d');
      }
      function move(nx,ny){
        const dist=Math.hypot(nx-x,ny-y), steps=Math.max(1,Math.ceil(dist/4));
        const sx=x,sy=y;
        for(let i=1;i<=steps;i++){
          const ux=sx+(nx-sx)*i/steps,uy=sy+(ny-sy)*i/steps;
          const inLane=points.some(([px,py])=>(px-ux)**2+(py-uy)**2<radius**2);
          if(!inLane){
            x=check?markers[check-1]:start;y=curve(x);drag=false;target=null;
            a.status('滑出线槽，回到已点亮的路标 '+check+'/5。');return;
          }
          x=ux;y=uy;
          if(check<markers.length&&Math.hypot(x-markers[check],y-curve(markers[check]))<15){
            check++;
            if(check===6){done=true;draw();a.finish(true,'奶龙把云海导线接到了终点。');return;}
            a.status('路标 '+check+'/5 已点亮');
          }
        }
      }
      canvas.addEventListener('pointerdown',e=>{
        const p=canvasPoint(e,canvas);
        if(!done&&Math.hypot(p[0]-x,p[1]-y)<37){pointer=e.pointerId;drag=true;target=p;canvas.setPointerCapture?.(pointer);}
      });
      canvas.addEventListener('pointermove',e=>{if(drag&&pointer===e.pointerId)target=canvasPoint(e,canvas);});
      ['pointerup','pointercancel'].forEach(name=>canvas.addEventListener(name,e=>{if(pointer===e.pointerId){pointer=null;drag=false;}}));
      a.frame(dt=>{
        if(done)return;
        if(target){const p=target;target=null;move(p[0],p[1]);}
        else {
          const dx=Number(a.keys.has('ArrowRight'))-Number(a.keys.has('ArrowLeft')),dy=Number(a.keys.has('ArrowDown'))-Number(a.keys.has('ArrowUp'));
          if(dx||dy){const v=Math.min(dt,.08)*125/Math.hypot(dx,dy);move(x+dx*v,y+dy*v);}
        }
        if(!done)draw();
      });
      a.status('从左端亮点出发 · 路标 0/5');draw();
    });

  add('camera','云岸追焦手','action','grassCow',
    '让移动的草地牛落入镜框中央，拍下三张清晰照片。对焦框变金时即可拍摄。',
    '移动左右镜框或点画布定位，也可等待目标经过。拍照用快门或空格。',a=>{
      const {canvas,ctx:c}=a.canvas(600,320);
      let clock=0,cx=300,stage=0,done=false,flash=0;
      const poses=[0,1.8,3.5];
      const subject=()=>[300+210*Math.sin(clock*(.89+stage*.19)+poses[stage]),151+37*Math.sin(clock*1.63+poses[stage])];
      const aligned=()=>{const [u,v]=subject();return Math.abs(u-cx)<35&&Math.abs(v-155)<29;};
      function shot(){
        if(done)return;
        if(!aligned()){a.status('主体偏离中心，等对焦框变金再拍。');return;}
        if(++stage===3){done=true;a.finish(true,'三张草地牛近景全部拍清，奶龙完成取景。');return;}
        flash=.12;a.status('清晰照片 '+stage+'/3 · 目标加快了脚步');
      }
      function draw(){
        surface(c,600,320);
        c.fillStyle='#477b6b';c.fillRect(0,174,600,146);c.fillStyle='#759b76';c.fillRect(0,224,600,96);
        for(let i=0;i<8;i++){line(c,[[i*82-6,250],[i*82,234],[i*82+6,249]],'#a1b889',2);}
        const [u,v]=subject();a.art(c,'grassCow',u-30,v-30,60,60);
        const color=aligned()?'#ffd665':'#e8eee0',w=58,h=51;
        for(const dx of [-1,1])for(const dy of [-1,1])line(c,[[cx+dx*(w-15),155+dy*h],[cx+dx*w,155+dy*h],[cx+dx*w,155+dy*(h-15)]],color,4);
        line(c,[[cx-7,155],[cx+7,155]],color,2);line(c,[[cx,148],[cx,162]],color,2);
        ink(c,aligned()?'● 已合焦':'◎ 追焦中',300,32,18,color);ink(c,stage+' / 3',546,291,20);
        if(flash>0){c.fillStyle='rgba(255,255,235,.72)';c.fillRect(0,0,600,320);}
      }
      canvas.addEventListener('pointerdown',e=>{if(!done)cx=cap(canvasPoint(e,canvas)[0],58,542);});
      a.hold('◀ 镜框','ArrowLeft');a.button('按快门',shot);a.hold('镜框 ▶','ArrowRight');
      a.onKey(e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();shot();}});
      a.frame(dt=>{if(done)return;clock+=dt;flash=Math.max(0,flash-dt);cx=cap(cx+230*dt*(Number(a.keys.has('ArrowRight'))-Number(a.keys.has('ArrowLeft'))),58,542);draw();});
      a.status('草地牛进入镜头 · 清晰照片 0/3');draw();
    });

  add('synthesis','奶龙配方逆推','puzzle','dog',
    '按三种原液的检测刻度和目标读数，反推各需几滴。配出两批样品。',
    '加减三种原液，对照实时总量、糖度和荧光读数，全部吻合后提交。',a=>{
      const {ctx:c}=a.canvas(600,335);
      const names=['云糖','星盐','夜露'],colors=['#f4c56d','#a4cfc4','#bea9dd'];
      const recipes=shuffled([[1,3,2],[2,1,3],[3,2,1],[2,3,2],[3,1,1],[1,2,3]]).slice(0,2);
      let round=0,values=[0,0,0],done=false;
      const readings=([s,t,u])=>[s+t+u,2*s+t,t+2*u+s];
      function draw(note=''){
        const desired=readings(recipes[round]),current=readings(values);
        surface(c,600,335);ink(c,'每滴的检测刻度',300,32,20);
        ink(c,'原液',75,69,16,'#c8ddce');ink(c,'糖度',190,69,16,'#c8ddce');ink(c,'荧光',305,69,16,'#c8ddce');ink(c,'已添加',482,69,16,'#c8ddce');
        const sugar=[2,1,0],glow=[1,1,2];
        names.forEach((n,i)=>{const y=105+36*i;ink(c,n,75,y,19,colors[i]);ink(c,String(sugar[i]),190,y);ink(c,String(glow[i]),305,y);ink(c,values[i]+' 滴',482,y,19,colors[i]);});
        line(c,[[28,202],[572,202]],'#597a70',2);
        ['总滴数','糖度','荧光'].forEach((name,i)=>{
          const x=105+i*195;ink(c,name,x,245,17,'#c4d7c9');ink(c,current[i]+' / '+desired[i],x,292,26,current[i]===desired[i]?'#9ee1af':'#f4cc80');
        });
        a.status((note?note+' ｜ ':'')+'第 '+(round+1)+'/2 批 · 下方读数为「当前 / 目标」');
      }
      names.forEach((n,i)=>[-1,1].forEach(delta=>a.button(n+(delta===1?' +':' −'),()=>{
        if(!done){values[i]=cap(values[i]+delta,0,8);draw();}
      })));
      a.button('提交配方',()=>{
        if(done)return;
        const cur=readings(values),want=readings(recipes[round]);
        const first=cur.findIndex((v,i)=>v!==want[i]);
        if(first!==-1){
          const gap=want[first]-cur[first];
          draw(['总滴数','糖度','荧光'][first]+'还要'+(gap>0?'增加':'减少')+Math.abs(gap)+' 格');return;
        }
        if(++round===2){done=true;a.finish(true,'两批原液都通过了三项检测。');}
        else{values=[0,0,0];draw('第一批合格，第二批目标已更新');}
      });
      draw();
    });
})();
