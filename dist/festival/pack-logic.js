(() => {
  'use strict';

  const choose = items => items[Math.floor(Math.random() * items.length)];
  const seq = n => Array.from({ length: n }, (_, i) => i);
  const words = ['一', '二', '三', '四'];
  function shuffled(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function cell(text, tone = 'muted', title = '', disabled = false) {
    return { text: String(text), tone, title, disabled };
  }
  const neighbours = (i, side) => [
    i >= side ? i - side : -1, i % side !== side - 1 ? i + 1 : -1,
    i < side * (side - 1) ? i + side : -1, i % side !== 0 ? i - 1 : -1
  ];
  function add(id, name, foe, rule, controls, create) {
    registerGame({ id, name, foe, type: 'puzzle', rule, controls, create });
  }
  function bands(bits) {
    const result = [];
    let run = 0;
    for (const bit of [...bits, false]) {
      if (bit) run++;
      else if (run) { result.push(run); run = 0; }
    }
    return result.join('·') || '0';
  }

  add('lights', '奶龙熄灯巡线', 'penguin', '点一盏灯会翻转自己和上下左右四邻。把所有亮灯一起熄灭。', '点灯翻转；可撤销上一步。', a => {
    const board = Array(16).fill(false), history = [];
    const flip = index => [index, ...neighbours(index, 4)].filter(i => i >= 0).forEach(i => { board[i] = !board[i]; });
    shuffled(seq(16)).slice(0, 4 + Math.floor(Math.random() * 4)).forEach(flip);
    if (!board.some(Boolean)) flip(5);
    function draw() {
      a.status('亮灯 ' + board.filter(Boolean).length + ' / 16　·　已走 ' + history.length + ' 步');
      a.grid(4, board.map((v, i) => cell(v ? '✦' : '·', v ? 'gold' : 'dark', '第 ' + (i + 1) + ' 格' + (v ? '亮' : '暗'))), i => {
        history.push(i); flip(i); draw();
        if (!board.some(Boolean)) a.finish(true, '奶龙用 ' + history.length + ' 步熄灭了整面灯墙。');
      });
    }
    a.button('撤销', () => { if (history.length) { flip(history.pop()); draw(); } });
    draw();
  });

  add('slide8', '奶龙八格挪移', 'niulai', '借用唯一空格，把滑块排成 1 至 8，空格留在右下。', '点空格旁的数字滑动；可以撤销。', a => {
    const board = [1,2,3,4,5,6,7,8,0], history = [];
    let hole = 8, previous = -1;
    function slide(index) { [board[hole], board[index]] = [board[index], 0]; hole = index; }
    function sorted() { return board.every((v,i) => v === (i + 1) % 9); }
    for (let n = 0; n < 34; n++) {
      const next = choose(neighbours(hole,3).filter(i => i >= 0 && i !== previous));
      previous = hole; slide(next);
    }
    if (sorted()) slide(7);
    function draw() {
      a.status('目标 1–8 顺排　·　移动 ' + history.length + ' 步');
      a.grid(3, board.map((v,i) => cell(v || '空', !v ? 'dark' : v === i + 1 ? 'mint' : 'gold', v ? '滑块 ' + v : '空格', !v)), i => {
        if (!neighbours(hole,3).includes(i)) { a.status('只能滑动紧贴空格的数字。'); return; }
        history.push(hole); slide(i); draw();
        if (sorted()) a.finish(true, '奶龙恢复了顺序，共移动 ' + history.length + ' 步。');
      });
    }
    a.button('撤销', () => { if (history.length) { slide(history.pop()); draw(); } }); draw();
  });

  add('nonogram', '奶龙像素密信', 'crisp100', '边缘数字表示这一行或列连续墨块的长度。两段墨块之间至少留一格，填出密信。', '点格填墨或擦除；切换「标空」可打叉。', a => {
    const target = choose([
      ['01110','10001','10101','10001','01110'],
      ['00100','01110','11111','00100','00100'],
      ['10001','11011','11111','01110','00100'],
      ['11000','11000','00100','00011','00011']
    ]).map(row => [...row].map(c => c === '1'));
    const rowClues = target.map(bands), colClues = seq(5).map(x => bands(target.map(row => row[x])));
    const marks = Array(25).fill(0);
    let mode = 1;
    function draw() {
      a.status('当前工具：' + (mode === 1 ? '填墨' : '标空') + '　·　线索从左到右、从上到下阅读');
      const cells = seq(36).map(i => {
        const x = i % 6 - 1, y = Math.floor(i/6) - 1;
        if (x < 0 || y < 0) return cell(x < 0 && y < 0 ? '↘' : x < 0 ? rowClues[y] : colClues[x], 'blue', '线索', true);
        const v = marks[y * 5 + x];
        return cell(v === 1 ? '■' : v === 2 ? '×' : '·', v === 1 ? 'dark' : v === 2 ? 'mint' : 'muted', '第 ' + (y+1) + ' 行第 ' + (x+1) + ' 列');
      });
      a.grid(6,cells,i => {
        const x = i % 6 - 1, y = Math.floor(i / 6) - 1;
        if (x < 0 || y < 0) return;
        const j = y*5+x; marks[j] = marks[j] === mode ? 0 : mode; draw();
        const ok = seq(5).every(k => bands(seq(5).map(x => marks[k*5+x] === 1)) === rowClues[k] &&
          bands(seq(5).map(y => marks[y*5+k] === 1)) === colClues[k]);
        if (ok) a.finish(true,'每一条横纵线索都已吻合，密信解开了。');
      });
    }
    a.button('填墨', () => { mode=1; draw(); }); a.button('标空', () => { mode=2; draw(); }); draw();
  });

  add('pipe', '奶龙接通奶渠', 'banana', '转动管节，让奶从左上角的西侧入口，连续流到右下角的东侧出口。', '点管节顺时针旋转；绿色标出已接通的管道。', a => {
    const route = choose([[0,1,5,4,8,9,10,6,2,3,7,11,15],[0,4,8,12,13,9,5,1,2,6,10,11,15],[0,1,2,6,5,4,8,12,13,9,10,14,15]]);
    const N=1,E=2,S=4,W=8, board=seq(16).map(()=>choose([N|S,E|S]));
    const turn = bits => ((bits << 1) & 15) | (bits >> 3);
    const toward = (i,j) => ({1:E,'-1':W,4:S,'-4':N})[j-i];
    route.forEach((i,k) => { board[i]=(k ? toward(i,route[k-1]) : W) | (k < route.length-1 ? toward(i,route[k+1]) : E); });
    board.forEach((_,i) => { for(let n=Math.floor(Math.random()*4);n>0;n--) board[i]=turn(board[i]); });
    while(board[0]&W) board[0]=turn(board[0]);
    const glyph={3:'└',5:'│',6:'┌',9:'┘',10:'─',12:'┐'};
    function connected() {
      const seen=new Set(), queue=[];
      if(board[0]&W){queue.push(0);seen.add(0);}
      for(let k=0;k<queue.length;k++) {
        const i=queue[k];
        neighbours(i,4).forEach((j,d) => {
          if(j>=0 && !seen.has(j) && (board[i]&(1<<d)) && (board[j]&(1<<((d+2)%4)))) {seen.add(j);queue.push(j);}
        });
      } return seen;
    }
    let turns=0;
    function draw() {
      const wet=connected(); a.status('入口 ↦ 左上　·　右下 ↦ 出口　·　已通 ' + wet.size + ' 节');
      a.grid(4,board.map((b,i)=>cell(glyph[b],wet.has(i)?'mint':i===15?'gold':'dark','旋转第 ' +(i+1)+' 节')),i=>{
        board[i]=turn(board[i]);turns++;draw();
        if(connected().has(15) && (board[15]&E))a.finish(true,'奶渠全线贯通。共旋转 '+turns+' 次。');
      });
    } draw();
  });

  add('queens','奶龙五塔哨阵','knightCat','放下五座哨塔。任意两塔都不能在同一行、同一列或同一条对角线上。','点空格建塔，再点撤塔；带旗的固定哨不能搬动。',a=>{
    const fixedRow=choose(seq(5)),fixed=fixedRow*5+(fixedRow*2+choose(seq(5)))%5;
    const towers=new Set([fixed]);
    const clash=(i,j)=>Math.floor(i/5)===Math.floor(j/5)||i%5===j%5||Math.abs(i%5-j%5)===Math.abs(Math.floor(i/5)-Math.floor(j/5));
    function draw() {
      const bad=new Set([...towers].filter(i=>[...towers].some(j=>j!==i&&clash(i,j))));
      a.status('已布 '+towers.size+' / 5 座　·　'+(bad.size ? bad.size+' 座视线相撞' : '视线安全'));
      a.grid(5,seq(25).map(i=>cell(i===fixed?'旗':towers.has(i)?'塔':'·',bad.has(i)?'rust':towers.has(i)?'gold':(i+Math.floor(i/5))%2?'mint':'muted',i===fixed?'固定哨塔':'放置或撤销哨塔',i===fixed)),i=>{
        if(i===fixed)return;
        if(towers.has(i))towers.delete(i);else if(towers.size<5)towers.add(i);else{a.status('先撤掉一座冲突的塔，再选择空位。');return;}
        draw();
      });
      if(towers.size===5&&!bad.size)a.finish(true,'五座哨塔互不干扰，奶龙安全通过。');
    } draw();
  });

  add('codebreak','奶龙四色破译','kangaroo','八次内猜出四位密码，可有重复符号。「对位」表示符号和位置都对，「错位」表示符号对、位置错。','用下方符号键输入四位，再验证；退一位可改动。',a=>{
    const symbols=['月','火','叶','雨'],colors=['gold','rust','mint','blue'];
    const secret=seq(4).map(()=>choose([0,1,2,3])),history=[];
    let guess=[];
    function count(hit,v){return hit.filter(x=>x===v).length;}
    function draw(){
      const cells=[];
      for(const line of history)cells.push(...line.guess.map(v=>cell(symbols[v],colors[v],'已猜密码',true)),cell(line.hit+'正 '+line.near+'偏','dark','对位和错位数',true));
      cells.push(...seq(4).map(i=>cell(guess[i]===undefined?'·':symbols[guess[i]],guess[i]===undefined?'muted':colors[guess[i]],'输入第 '+(i+1)+' 位',true)),cell('本轮','dark','本轮猜测',true));
      a.grid(5,cells,()=>{});a.status('第 '+Math.min(history.length+1,8)+' / 8 轮　·　正＝对位，偏＝错位');
    }
    symbols.forEach((label,v)=>a.button(label,()=>{if(guess.length<4){guess.push(v);draw();}}));
    a.button('退一位',()=>{guess.pop();draw();});
    a.button('验证',()=>{
      if(guess.length!==4){a.status('还差 '+(4-guess.length)+' 位。');return;}
      const hit=guess.filter((v,i)=>secret[i]===v).length;
      const near=seq(4).reduce((n,v)=>n+Math.min(count(secret,v),count(guess,v)),0)-hit;
      history.push({guess,hit,near});guess=[];draw();
      if(hit===4)a.finish(true,'密码正确！奶龙用了 '+history.length+' 轮。');
      else if(history.length===8)a.finish(false,'密码是 '+secret.map(v=>symbols[v]).join(' · ')+'。');
    });draw();
  });

  add('bridges','奶龙群岛架桥','grassCow','岛上数字是所需桥数。桥只能水平或竖直连接相邻小岛，每对最多两座，不能相交，最后所有岛都要连通。','先后点两座岛，在零、一、两座桥之间切换。',a=>{
    const islands=[0,2,4,14,24,22,20,10];
    const pairs=islands.map((n,i)=>[n,islands[(i+1)%8]]).concat([[10,14],[2,22]]);
    const channels=pairs.map(([u,v])=>{
      const step=u%5===v%5?5:1;
      const first=Math.min(u,v),last=Math.max(u,v),inside=[];
      for(let k=first+step;k<last;k+=step)inside.push(k);
      return inside;
    });
    const solution=pairs.map((_,i)=>i<8?choose([1,1,2]):0);
    solution[choose(seq(8))]=0; solution[choose([8,9])]=choose([1,2]);
    const bridges=Array(10).fill(0), history=[];
    const degree=(values,i)=>pairs.reduce((sum,p,j)=>sum+(p.includes(i)?values[j]:0),0);
    const goals=new Map(islands.map(i=>[i,degree(solution,i)]));
    let selected=-1;
    function joined(){
      const linked=new Set([0]),todo=[0];
      for(let k=0;k<todo.length;k++)pairs.forEach(([u,v],j)=>{
        if(!bridges[j]||u!==todo[k]&&v!==todo[k])return;
        const other=u===todo[k]?v:u;
        if(!linked.has(other)){linked.add(other);todo.push(other);}
      });
      return linked.size===islands.length;
    }
    function draw(note=''){
      const done=islands.filter(i=>degree(bridges,i)===goals.get(i)).length;
      a.status(note||('配齐 '+done+' / 8 岛　·　'+(selected<0?'选择第一座岛':'选择它要连接的小岛')));
      a.grid(5,seq(25).map(i=>{
        if(goals.has(i)){
          const used=degree(bridges,i),target=goals.get(i);
          return cell(target,i===selected?'gold':used===target?'mint':used>target?'rust':'blue','需要 '+target+' 座，已接 '+used+' 座');
        }
        const j=channels.findIndex((ch,e)=>bridges[e]&&ch.includes(i));
        if(j<0)return cell('·','muted','水面',true);
        const vertical=pairs[j][0]%5===pairs[j][1]%5;
        return cell((vertical?['','│','║']:['','─','═'])[bridges[j]],'dark','桥面',true);
      }),i=>{
        if(!goals.has(i))return;
        if(selected<0||selected===i){selected=selected===i?-1:i;draw();return;}
        const j=pairs.findIndex(p=>p.includes(selected)&&p.includes(i));
        if(j<0){selected=i;draw('两岛之间须为直线且不能隔岛；已重新选岛。');return;}
        if((j===8&&bridges[9]||j===9&&bridges[8])&&!bridges[j]){selected=-1;draw('这条桥会与已有桥交叉。');return;}
        history.push([j,bridges[j]]);bridges[j]=(bridges[j]+1)%3;selected=-1;draw();
        if(islands.every(k=>degree(bridges,k)===goals.get(k))){
          if(joined())a.finish(true,'奶龙把八座岛连成了一片。');
          else a.status('桥数都齐了，还有岛群未通，请调整。');
        }
      });
    }
    a.button('撤销架桥',()=>{if(history.length){const [j,old]=history.pop();bridges[j]=old;selected=-1;draw();}});draw();
  });

  add('latin','奶龙四宫数独','feidudu','每一行、每一列、每一个 2×2 小宫都要填上 1 至 4，且不能重复。','先选下方数字，再点浅色格填入；深色数字为题目线索。',a=>{
    const symbols=shuffled([1,2,3,4]), template=[1,2,3,4,3,4,1,2,2,1,4,3,4,3,2,1];
    const given=new Set(choose([[0,3,5,6,8,11,13,14],[0,2,5,7,8,10,13,15],[1,2,4,7,8,11,13,14]]));
    const board=template.map((v,i)=>given.has(i)?symbols[v-1]:0);
    const box=i=>Math.floor(i/8)*2+Math.floor(i%4/2);
    const clash=(i,j)=>i%4===j%4||Math.floor(i/4)===Math.floor(j/4)||box(i)===box(j);
    let pen=1;
    function draw(){
      const conflicts=new Set(seq(16).filter(i=>board[i]&&board.some((v,j)=>i!==j&&v===board[i]&&clash(i,j))));
      a.status('当前工具 '+(pen||'擦除')+'　·　空格 '+board.filter(v=>!v).length+'　·　冲突格 '+conflicts.size);
      a.grid(4,board.map((v,i)=>cell(v||'·',conflicts.has(i)?'rust':given.has(i)?'dark':v?'gold':box(i)%3===0?'blue':'mint','第 '+(Math.floor(i/4)+1)+' 行，第 '+(i%4+1)+' 列，第 '+(box(i)+1)+' 宫',given.has(i))),i=>{
        if(!given.has(i)){board[i]=pen;draw();}
      });
      if(!conflicts.size&&board.every(Boolean))a.finish(true,'四个小宫全部解开，奶龙抢先交卷。');
    }
    [1,2,3,4,0].forEach(v=>a.button(v?String(v):'擦除',()=>{pen=v;draw();}));draw();
  });

  add('hanoi','奶龙搬盘塔','niulai','把左柱的四个圆盘搬到右柱。每次只搬最上面一盘，小盘上面不能放大盘。','点来源柱，再点目标柱；三根柱子的任意一格都能点击。',a=>{
    const stacks=[[4,3,2,1],[],[]],history=[],labels=['左','中','右'];
    let chosen=-1;
    function draw(note=''){
      a.status(note||('已搬 '+history.length+' 步　·　'+(chosen<0?'选一根来源柱':'从'+labels[chosen]+'柱搬到哪里？')));
      a.grid(3,seq(15).map(i=>{
        const t=i%3,row=Math.floor(i/3),v=stacks[t][3-row];
        if(row===4)return cell(labels[t]+'柱',t===chosen?'gold':'dark',labels[t]+'柱');
        return cell(v?'━'.repeat(v):'│',v?(t===chosen?'gold':v%2?'blue':'mint'):'muted',labels[t]+'柱'+(v?'，第 '+v+' 号盘':'空位'));
      }),i=>{
        const to=i%3;
        if(chosen<0){if(stacks[to].length)chosen=to;draw();return;}
        if(chosen===to){chosen=-1;draw();return;}
        const v=stacks[chosen].at(-1),top=stacks[to].at(-1);
        if(top!==undefined&&top<v){draw('大盘不能压在小盘上；请另选一柱。');return;}
        const from=chosen;stacks[to].push(stacks[from].pop());history.push([from,to]);chosen=-1;draw();
        if(stacks[2].length===4)a.finish(true,'四盘在右柱团聚，共搬 '+history.length+' 步。最短是 15 步。');
      });
    }
    a.button('撤销搬运',()=>{if(history.length){const [from,to]=history.pop();stacks[from].push(stacks[to].pop());chosen=-1;draw();}});draw();
  });

  add('waterjug','奶龙量奶挑战','kangaroo','手边只有 3 升和 5 升的两只无刻度杯。通过装满、倒空或互倒，在大杯中量出 4 升。','点下方操作；互倒时会一直倒到源杯空或目标杯满。',a=>{
    const cap=[3,5],amount=[0,0],history=[];
    function draw(){
      a.status('小杯 '+amount[0]+' / 3 升　·　大杯 '+amount[1]+' / 5 升　·　已操作 '+history.length+' 次');
      a.grid(2,seq(12).map(i=>{
        const t=i%2,level=5-Math.floor(i/2);
        if(!level)return cell((t?'大杯 ':'小杯 ')+amount[t]+' L','dark','当前存量',true);
        return cell(level>cap[t]?' ':amount[t]>=level?'≈':'·',level>cap[t]?'muted':amount[t]>=level?'blue':'mint','容量刻度',true);
      }),()=>{});
    }
    function run(i,action){
      const old=[...amount],j=1-i;
      if(action==='fill')amount[i]=cap[i];
      else if(action==='empty')amount[i]=0;
      else{const v=Math.min(amount[i],cap[j]-amount[j]);amount[i]-=v;amount[j]+=v;}
      if(old.some((v,k)=>v!==amount[k]))history.push(old);
      draw();if(amount[1]===4)a.finish(true,'奶龙量出了正好 4 升，用了 '+history.length+' 次操作。');
    }
    ['小','大'].forEach((name,i)=>{
      a.button('装满'+name+'杯',()=>run(i,'fill'));a.button('倒空'+name+'杯',()=>run(i,'empty'));
      a.button(name+'杯 → '+(i?'小':'大')+'杯',()=>run(i,'pour'));
    });
    a.button('撤销',()=>{if(history.length){const old=history.pop();amount[0]=old[0];amount[1]=old[1];draw();}});draw();
  });

  add('mirrors','奶龙折光迷宫','knightCat','光从第四行左侧射入。转动镜面，让光从第五行右侧出口射出；岩石会挡光。','点镜子改变斜向；发亮格显示当前光路。',a=>{
    const mirrors=new Map([[16,1],[6,choose([0,1])],[8,choose([0,1])],[23,choose([0,1])],[2,choose([0,1])],[19,choose([0,1])]]);
    const rocks=new Set([9,10,21]),arrows=['↑','→','↓','←'];
    let turns=0;
    function trace(){
      let pos=15,dir=1;const lit=new Map(),seen=new Set();
      while(!seen.has(pos*4+dir)&&!rocks.has(pos)){
        seen.add(pos*4+dir);
        if(mirrors.has(pos))dir=(mirrors.get(pos)?[3,2,1,0]:[1,0,3,2])[dir];
        lit.set(pos,dir);
        const next=neighbours(pos,5)[dir];
        if(next<0)return {lit,won:pos===24&&dir===1};
        pos=next;
      }
      return {lit,won:false};
    }
    function draw(){
      const {lit,won}=trace();
      a.status('入口 第四行左侧　·　出口 第五行右侧　·　旋镜 '+turns+' 次');
      a.grid(5,seq(25).map(i=>{
        if(mirrors.has(i))return cell(mirrors.get(i)?'╲':'╱',lit.has(i)?'gold':'blue','旋转镜面');
        if(rocks.has(i))return cell('▧','dark','岩石',true);
        if(i===24)return cell('出',won?'mint':'rust','右侧出口',true);
        return cell(lit.has(i)?arrows[lit.get(i)]:'·',lit.has(i)?'mint':'muted',i===15?'左侧入口':'光路',true);
      }),i=>{if(mirrors.has(i)){mirrors.set(i,1-mirrors.get(i));turns++;draw();}});
      if(won)a.finish(true,'光束穿过镜阵，点亮了出口。');
    }draw();
  });

  add('pegsingle','奶龙独跳棋','dog','每次让一枚棋沿直线跳过紧邻棋子，落进其后的空洞；被跳过的棋子移除。把十四枚减到一枚。','点棋选中，再点亮起的落点。走进死局时可撤销。',a=>{
    const sites=seq(25).filter(i=>i%5<=Math.floor(i/5)),pegs=new Set(sites.filter(i=>i!==0)),history=[];
    const jumps=new Map(sites.map(i=>{
      const r=Math.floor(i/5),c=i%5,options=[];
      for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1]]){
        const tr=r+dr*2,tc=c+dc*2;
        if(tr>=0&&tr<5&&tc>=0&&tc<=tr)options.push([i+dr*5+dc,tr*5+tc]);
      }return [i,options];
    }));
    let selected=-1;
    const moves=i=>pegs.has(i)?jumps.get(i).filter(([mid,end])=>pegs.has(mid)&&!pegs.has(end)):[];
    function draw(){
      const possible=new Map(moves(selected).map(([mid,end])=>[end,mid]));
      const stuck=pegs.size>1&&![...pegs].some(i=>moves(i).length);
      a.status('剩余 '+pegs.size+' / 14 枚　·　'+(stuck?'没有合法跳法，可撤销重新布局。':selected<0?'选择跳子':'选择亮起的落点'));
      a.grid(5,seq(25).map(i=>!jumps.has(i)?cell(' ','muted','边界外',true):cell(pegs.has(i)?'●':possible.has(i)?'◎':'○',i===selected?'gold':possible.has(i)?'mint':pegs.has(i)?'blue':'dark',pegs.has(i)?'棋子':'空洞')),i=>{
        if(!jumps.has(i))return;
        if(possible.has(i)){
          const mid=possible.get(i);pegs.delete(selected);pegs.delete(mid);pegs.add(i);history.push([selected,mid,i]);selected=-1;draw();
          if(pegs.size===1)a.finish(true,'十三次越子后，棋盘上只剩奶龙的最后一枚棋。');return;
        }
        selected=pegs.has(i)&&i!==selected?i:-1;draw();
      });
    }
    a.button('撤销跳棋',()=>{if(history.length){const [from,mid,to]=history.pop();pegs.delete(to);pegs.add(mid);pegs.add(from);selected=-1;draw();}});draw();
  });

  add('flowpair','奶龙四色引流','crisp100','在同色、同符号的两个端点之间画连续线，线只能横竖走，互不交叉。四条线必须盖满整盘。','点端点起笔，再逐格点相邻空格。点本线旧格可回退，重点端点可重画。',a=>{
    const makeOrder=(x,y)=>{let u=x,v=y;for(let i=0;i<rotation;i++)[u,v]=[4-v,u];return v*5+(reflect?4-u:u);};
    const rotation=choose(seq(4)),reflect=choose([false,true]);
    const snake=seq(25).map(i=>{const y=Math.floor(i/5),x=y%2===0?i%5:4-i%5;return makeOrder(x,y);});
    let offset=0;
    const ends=choose([[7,5,8,5],[4,8,7,6],[8,6,5,6]]).map(len=>{const first=snake[offset];offset+=len;return [first,snake[offset-1]];});
    const paths=[[],[],[],[]],colors=['gold','blue','rust','mint'],icons=['◆','▲','♥','✚'];
    const owner=i=>ends.findIndex(pair=>pair.includes(i));
    const complete=k=>paths[k].length>=2&&ends[k].includes(paths[k][0])&&ends[k].includes(paths[k].at(-1));
    let active=-1;
    function draw(note=''){
      const filled=new Set([...ends.flat(),...paths.flat()]),done=seq(4).filter(complete).length;
      a.status(note||('接通 '+done+' / 4　·　铺满 '+filled.size+' / 25　·　'+(active<0?'选择起点':icons[active]+' 正在画线')));
      a.grid(5,seq(25).map(i=>{
        const endpoint=owner(i),k=endpoint>=0?endpoint:paths.findIndex(p=>p.includes(i));
        return k<0?cell('·','muted','空格'):cell(endpoint>=0?icons[k]:icons[k]+'·',colors[k],endpoint>=0?'端点 '+icons[k]:'线路 '+icons[k]);
      }),i=>{
        const k=owner(i),path=paths[active];
        if(active>=0&&k===active&&path[0]!==i&&neighbours(path.at(-1),5).includes(i)){
          path.push(i);active=-1;draw();return;
        }
        if(k>=0){active=k;paths[k]=[i];draw();return;}
        if(!path){draw('先点一个有符号的端点。');return;}
        const at=path.indexOf(i);
        if(at>=0){path.splice(at+1);draw();return;}
        if(!neighbours(path.at(-1),5).includes(i)||paths.some(p=>p.includes(i))){draw('只可进入相邻空格；其他颜色的路线不能穿越。');return;}
        path.push(i);draw();
      });
      if(done===4&&filled.size===25)a.finish(true,'四条线路都已接通，整块场地没有留下空格。');
    }
    a.button('清空线路',()=>{paths.forEach(p=>p.length=0);active=-1;draw();});draw();
  });
})();
