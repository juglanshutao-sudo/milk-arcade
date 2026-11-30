// Thirteen tabletop games. Board definitions supply legal moves and scoring;
// the shared turn loop runs the exact same moves for the player and the CPU.
(() => {
  'use strict';
  const P = 1, CPU = 2, other = x => 3 - x;
  const directions = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const cross = [[0,1],[1,0],[0,-1],[-1,0]];
  const diagonal = [[-1,-1],[-1,1],[1,-1],[1,1]];
  const hexDirs = [[0,1],[1,0],[0,-1],[-1,0],[-1,1],[1,-1]];
  const range = n => Array.from({length:n}, (_,i) => i);
  const sum = items => items.reduce((a,b) => a+b,0);
  const count = (items,v) => items.filter(x=>x===v).length;
  const pick = items => items[Math.floor(Math.random()*items.length)];
  const shuffled = items => {
    const out = items.slice();
    for (let i=out.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  const coord = (i,w) => String.fromCharCode(65+i%w)+(Math.floor(i/w)+1);
  const empty = n => Array(n).fill(0);
  const legal = (cells,w,r,c) => r>=0 && c>=0 && c<w && r<cells.length/w;
  const cell=(text,tone='muted',disabled=false,title='')=>({text,tone,disabled,title});
  const stone=(who,mark='●') => cell(who ? mark : '',who===P?'gold':who===CPU?'rust':'muted');
  const side = who => who===P?'奶龙':'对手';
  const winner = (a,b) => a===b?0:a>b?P:CPU;
  const meta = (id,name,foe,rule,controls) => ({id,name,type:'versus',foe,rule,controls});
  const clear = a => a.actions.replaceChildren();
  const boardGames=[];
  function board(def) {
    boardGames.push(def);
    registerGame({...def.meta,create(a){
      const s=Object.assign({turn:P,ply:0},def.initial());
      let selected=-1,mode='move',done=false,last='',busy=false;
      function result(position) { return def.out(position); }
      function grade(position) {
        const ended=result(position);
        if(ended!==undefined) return ended===CPU?100000:ended===P?-100000:0;
        return def.value(position);
      }
      function advance(position,m) {
        const who=position.turn;
        const again=def.apply(position,m,who);
        position.ply++;
        position.turn=again?who:other(who);
      }
      function cpuMove(choices) {
        if (def.ai) return def.ai(s,choices);
        let best=-Infinity,move=choices[0];
        for(const m of shuffled(choices)){
          const next=clone(s);advance(next,m);
          let quality=grade(next);
          if(def.reply && result(next)===undefined && next.turn===P){
            const threats=def.moves(next,P);
            if(threats.length) {
              let worst=Infinity;
              for(const reply of threats) {
                const next2=clone(next); advance(next2,reply);
                worst=Math.min(worst,grade(next2));
              }
              quality=.15*quality+.85*worst;
            }
          }
          if(quality>best){best=quality;move=m;}
        }
        return move;
      }
      function tick(){
        let w=result(s),choices=[];
        if(w===undefined){
          choices=def.moves(s,s.turn);
          if(!choices.length && def.pass && def.moves(s,other(s.turn)).length){
            last=side(s.turn)+'无子可走，跳过本回合。';
            s.turn=other(s.turn);
            choices=def.moves(s,s.turn);
          }
          if(!choices.length)w=def.noMoves?def.noMoves(s):other(s.turn);
        }
        clear(a);
        const isHuman=w===undefined && s.turn===P;
        const view={selected,mode,last,choices,isHuman,
          select(i){selected=selected===i?-1:i;tick();},
          setMode(next){mode=next;selected=-1;tick();},
          move(m){if(!done&&!busy&&isHuman&&choices.includes(m))play(m);}
        };
        const info=def.draw(a,s,view);
        if(w!==undefined){
          done=true;
          a.status(info);
          a.finish(w===0?null:w===P,(w===0?'本局平手。':side(w)+'获胜。')+' '+info);
          return;
        }
        a.status((isHuman?'轮到奶龙。':'对手思考中。')+info+(last?'　'+last:''));
        if(!isHuman && !busy){
          busy=true;
          a.after(420,()=>{
            if(done)return;
            const m=cpuMove(choices);
            busy=false;play(m);
          });
        }
      }
      function play(m) {
        last=def.describe?side(s.turn)+def.describe(m,s):'';
        advance(s,m);
        selected=-1;mode='move';
        tick();
      }
      tick();
    }});
  }

  // Othello, six by six.
  function flips(b,i,who){
    if(b[i])return [];
    const r=Math.floor(i/6),c=i%6,out=[];
    for(const [dr,dc] of directions){
      const line=[];
      let rr=r+dr,cc=c+dc;
      while(legal(b,6,rr,cc)&&b[rr*6+cc]===other(who)){line.push(rr*6+cc);rr+=dr;cc+=dc;}
      if(line.length&&legal(b,6,rr,cc)&&b[rr*6+cc]===who)out.push(...line);
    }
    return out;
  }
  board({
    meta:meta('reversi','奶龙翻转棋','niulai','把对方棋子夹在两枚己方棋之间即可翻面。双方都不能落子时，棋子多的一方获胜。','点带圆点的空位落子。金色属奶龙，红色属对手。'),
    initial(){const b=empty(36);b[14]=b[21]=P;b[15]=b[20]=CPU;return {b};},
    moves:(s,w)=>range(36).filter(i=>flips(s.b,i,w).length),
    apply(s,i,w){for(const j of flips(s.b,i,w))s.b[j]=w;s.b[i]=w;},
    pass:true,out:s=>s.b.includes(0)?undefined:winner(count(s.b,P),count(s.b,CPU)),
    noMoves:s=>winner(count(s.b,P),count(s.b,CPU)),
    value:s=>sum(s.b.map((w,i)=>(w===CPU?1:w===P?-1:0)*(1+([0,5,30,35].includes(i)?12:0)))),
    describe:i=>'落在 '+coord(i,6)+'。',
    draw(a,s,v){
      a.grid(6,s.b.map((w,i)=>w?{...stone(w),disabled:true}:cell(v.choices.includes(i)?'·':'','mint',!v.isHuman||!v.choices.includes(i),'落在 '+coord(i,6))),i=>v.move(i));
      return '棋子 '+count(s.b,P)+' 比 '+count(s.b,CPU)+'。';
    }
  });

  // Drop-four. Keep terminal checking and positional analysis on identical windows.
  const windows=[];
  for(let i=0;i<42;i++)for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
    const r=Math.floor(i/7),c=i%7;
    if(legal(empty(42),7,r+3*dr,c+3*dc))windows.push(range(4).map(k=>i+k*(7*dr+dc)));
  }
  board({
    meta:meta('connect4','奶龙四连坠','grassCow','棋子会掉到列底。先横向、纵向或斜向连成四枚即胜。','点未满的任意一列投下金子。'),
    initial:()=>({b:empty(42)}),moves:s=>range(7).filter(c=>!s.b[c]),
    apply(s,c,w){let i=c;while(i+7<42&&!s.b[i+7])i+=7;s.b[i]=w;},
    out(s){for(const ids of windows){const w=s.b[ids[0]];if(w&&ids.every(i=>s.b[i]===w))return w;}return s.b.includes(0)?undefined:0;},
    reply:true,value(s){return sum(windows.map(ids=>{const w=ids.map(i=>s.b[i]);const p=count(w,P),c=count(w,CPU);return p&&c?0:c?3**c:p?-(3**p):0;}));},
    describe:i=>'投在第 '+(i+1)+' 列。',
    draw(a,s,v){
      a.grid(7,s.b.map((w,i)=>({...stone(w,w?'●':'·'),text:w?'●':i<7?'↓':'·',disabled:!v.isHuman||!v.choices.includes(i%7),title:'投第 '+(i%7+1)+' 列'})),i=>v.move(i%7));
      return '四子连线，已投 '+s.ply+' 枚。';
    }
  });

  const millLines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function millMoves(s,w){
    const m=[];
    if(count(s.b,w)<3)return range(9).filter(i=>!s.b[i]).map(i=>({from:-1,to:i}));
    for(let i=0;i<9;i++)if(s.b[i]===w){
      for(const j of range(9))if(!s.b[j]&&millLines.some(line=>Math.abs(line.indexOf(i)-line.indexOf(j))===1&&line.includes(i)&&line.includes(j)))m.push({from:i,to:j});
    }
    return m;
  }
  board({
    meta:meta('mills','奶龙磨坊三连','knightCat','双方各放三枚棋。放完后沿横、竖或经过中心的对角线移动一格，先三子成线即胜。','放子时点空格。移子时先选自己的棋，再点高亮邻位。'),
    initial:()=>({b:empty(9),seen:{}}),moves:millMoves,
    apply(s,m,w){if(m.from>=0)s.b[m.from]=0;s.b[m.to]=w;const k=s.b.join('')+other(w);s.seen[k]=(s.seen[k]||0)+1;},
    out(s){for(const ids of millLines){const w=s.b[ids[0]];if(w&&ids.every(i=>s.b[i]===w))return w;}if(s.ply>=70||Object.values(s.seen).some(n=>n>=3))return 0;},
    value(s){return sum(millLines.map(ids=>{const w=ids.map(i=>s.b[i]);return w.includes(P)&&w.includes(CPU)?0:count(w,CPU)**2-count(w,P)**2;}));},reply:true,
    draw(a,s,v){
      const phase=count(s.b,s.turn)<3?'放子':'移子';
      a.grid(3,s.b.map((w,i)=>{
        const can=v.choices.some(m=>m.to===i&&(m.from===-1||m.from===v.selected));
        const source=v.choices.some(m=>m.from===i);
        return cell(w?w===P?'●':'◆':can?'＋':'·',i===v.selected?'blue':w===P?'gold':w===CPU?'rust':can?'mint':'muted',!v.isHuman||(!can&&!source),coord(i,3));
      }),i=>{if(s.b[i]===P&&v.choices.some(m=>m.from===i)){v.select(i);return;}const m=v.choices.find(m=>m.from===v.selected&&m.to===i);if(m)v.move(m);});
      return phase+'阶段 · 三次重复局面和棋。';
    }
  });

  // Twelve pits in a clockwise loop, two stores. P pits 0..4, store 5; CPU 6..10, store 11.
  const ownPit=(i,w)=>w===P?i>=0&&i<5:i>5&&i<11;
  const pits=w=>w===P?[0,1,2,3,4]:[6,7,8,9,10];
  const store=w=>w===P?5:11;
  board({
    meta:meta('mancala','奶龙播种盘','banana','从己方一坑取出所有籽，沿环逐坑放一颗，跳过对手仓。末籽入己仓再走，入己方原空坑可收对面籽。','点下排的金色籽坑。任一方五坑清空即收尾，仓内籽多者胜。'),
    initial:()=>({b:[3,3,3,3,3,0,3,3,3,3,3,0]}),moves:(s,w)=>pits(w).filter(i=>s.b[i]>0),
    apply(s,i,w){let n=s.b[i];s.b[i]=0;while(n){i=(i+1)%12;if(i===store(other(w)))continue;s.b[i]++;n--;}
      if(ownPit(i,w)&&s.b[i]===1&&s.b[10-i]>0){s.b[store(w)]+=1+s.b[10-i];s.b[i]=0;s.b[10-i]=0;}
      if([P,CPU].some(x=>pits(x).every(j=>s.b[j]===0))){
        for(const x of [P,CPU])for(const j of pits(x)){s.b[store(x)]+=s.b[j];s.b[j]=0;}
      }
      return i===store(w);
    },
    out:s=>s.b[5]+s.b[11]===30?winner(s.b[5],s.b[11]):undefined,
    value:s=>(s.b[11]-s.b[5])*4+(s.turn===CPU?1.5:0),reply:true,
    draw(a,s,v){const layout=[10,9,8,7,6,0,1,2,3,4];
      a.grid(5,layout.map(i=>cell(String(s.b[i]),i<5?'gold':'rust',!v.isHuman||!v.choices.includes(i),side(i<5?P:CPU)+'的籽坑，共 '+s.b[i]+' 颗')),i=>v.move(layout[i]));
      return '籽仓　奶龙 '+s.b[5]+' ∶ '+s.b[11]+' 对手。';
    }
  });

  board({
    meta:meta('nim','奶龙取星博弈','crisp100','每次只能从同一堆取任意颗星。拿到最后一颗的一方获胜。','先点一堆，再点要取的颗数。'),
    initial:()=>({b:shuffled([2,3,4,6])}),moves(s){return s.b.flatMap((n,i)=>range(n).map(j=>({i,n:j+1})));},
    apply(s,m){s.b[m.i]-=m.n;},out:s=>sum(s.b)===0?other(s.turn):undefined,
    ai(s,ls){const wins=ls.filter(m=>s.b.reduce((x,n,i)=>x^(i===m.i?n-m.n:n),0)===0);return pick(wins.length?wins:ls);},
    describe:m=>'从第 '+(m.i+1)+' 堆拿了 '+m.n+' 星。',
    draw(a,s,v){
      a.grid(4,s.b.map((n,i)=>cell((i+1)+' 堆 · '+n+' ★',i===v.selected?'blue':n?'gold':'muted',!n||!v.isHuman)),i=>v.select(i));
      if(v.isHuman&&v.selected>=0)for(const m of v.choices.filter(x=>x.i===v.selected))a.button('取 '+m.n+' 颗',()=>v.move(m));
      return '桌面剩余 '+sum(s.b)+' 颗星。';
    }
  });

  function hexCost(b,w){
    const costs=Array(25).fill(100),seen=new Set();
    for(let k=0;k<5;k++){const i=w===P?k:k*5;if(b[i]!==other(w))costs[i]=b[i]===w?0:1;}
    for(let k=0;k<25;k++){
      let at=-1;for(let i=0;i<25;i++)if(!seen.has(i)&&costs[i]<100&&(at<0||costs[i]<costs[at]))at=i;
      if(at<0)break;seen.add(at);
      const r=Math.floor(at/5),c=at%5;
      for(const [dr,dc] of hexDirs){const nr=r+dr,nc=c+dc;if(!legal(b,5,nr,nc))continue;const i=nr*5+nc;if(b[i]!==other(w))costs[i]=Math.min(costs[i],costs[at]+(b[i]===w?0:1));}
    }
    return Math.min(...range(5).map(k=>costs[w===P?20+k:k*5+4]));
  }
  board({
    meta:meta('hex','奶龙六邻连桥','grassCow','奶龙连通上边和下边，对手连通左边和右边。每格连接左右、上下、右上和左下共六格。','点空格落一枚金棋。先连通自己的两侧就获胜。'),
    initial:()=>({b:empty(25)}),moves:s=>range(25).filter(i=>!s.b[i]),
    apply(s,i,w){s.b[i]=w;},out(s){if(!hexCost(s.b,P))return P;if(!hexCost(s.b,CPU))return CPU;},
    value:s=>hexCost(s.b,P)-hexCost(s.b,CPU),reply:true,
    draw(a,s,v){
      a.grid(5,s.b.map((w,i)=>cell(w===P?'●':w===CPU?'◆':'⬡',w===P?'gold':w===CPU?'rust':'mint',!!w||!v.isHuman,'六边格 '+coord(i,5))),i=>v.move(i));
      // Skew alternating rows to make the two extra diagonal neighbors visible.
      const buttons = a.board.querySelectorAll('button');
      buttons.forEach((el,i)=>{el.style.transform='translateX('+Math.floor(i/5)*3+'%)';el.style.borderRadius='38%';});
      return '奶龙连上下 ↕　对手连左右 ↔。';
    }
  });

  // A 4x4 field of dots leaves nine boxes to claim.
  const centers=range(49).filter(i=>Math.floor(i/7)%2===1 && i%7%2===1);
  const edges=range(49).filter(i=>Math.floor(i/7)%2!==i%7%2);
  const border=i=>[i-7,i+7,i-1,i+1];
  const boxScore=(b,w)=>centers.filter(i=>b[i]===w).length;
  board({
    meta:meta('dotsboxes','奶龙圈地格','niulai','轮流在两点之间画边。封上一个格子的最后一边就占领该格，并再走一次。九格填满后比归属。','点两点之间的虚线。金格是奶龙领地。'),
    initial:()=>({b:empty(49)}),
    moves:s=>edges.filter(i=>!s.b[i]),
    apply(s,i,w){
      s.b[i]=w;
      let won=false;
      for(const c of centers)if(!s.b[c]&&border(c).includes(i)&&border(c).every(k=>s.b[k])){s.b[c]=w;won=true;}
      return won;
    },
    out(s){if(centers.every(i=>s.b[i]))return winner(boxScore(s.b,P),boxScore(s.b,CPU));},
    value(s){
      const ripe=centers.filter(c=>!s.b[c]&&border(c).filter(k=>s.b[k]).length===3).length;
      return 10*(boxScore(s.b,CPU)-boxScore(s.b,P))+(s.turn===CPU?1:-1)*ripe*3;
    },
    draw(a,s,v){
      a.grid(7,s.b.map((w,i)=>{
        if(centers.includes(i))return cell(w===P?'龙':w===CPU?'敌':'',w===P?'gold':w===CPU?'rust':'muted',true,'领地');
        if(!edges.includes(i))return cell('•','dark',true,'圆点');
        const h=Math.floor(i/7)%2===0;
        return cell(w?(h?'━':'┃'):(h?'┄':'┊'),w===P?'gold':w===CPU?'rust':'mint',!v.isHuman||!!w,'连边 '+coord(i,7));
      }),i=>v.move(i));
      return '奶龙 '+boxScore(s.b,P)+' 格　对手 '+boxScore(s.b,CPU)+' 格。';
    }
  });

  const suits=['♠','♥','♣','♦'];
  const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const cardName=k=>ranks[k%13]+suits[Math.floor(k/13)];
  function total(hand){
    const vals=hand.map(k=>k%13===0?11:Math.min(k%13+1,10));
    let score=sum(vals),aces=count(vals,11);
    while(score>21&&aces-->0)score-=10;
    return score;
  }
  registerGame({...meta('blackjack','奶龙二十一点','niulai','与庄家各取两张。A 可算 1 或 11，花牌算 10。超过 21 即爆；庄家不到 17 必须补牌。起手 A 加十分牌优先获胜。','查看明牌后选「要牌」或「停牌」。'),create(a){
    const deck=shuffled(range(52)),you=[deck.pop(),deck.pop()],cpu=[deck.pop(),deck.pop()];
    let done=false,revealed=false;
    function draw(){
      clear(a);
      const rows=[cell('奶龙','gold',true),...you.map(k=>cell(cardName(k),'gold',true)),cell('庄家','rust',true),...cpu.map((k,i)=>cell(i===1&&!revealed?'背面':cardName(k),i===1&&!revealed?'dark':'rust',true))];
      a.grid(4,rows,()=>{});
      a.status('奶龙 '+total(you)+' 点　庄家 '+(revealed?total(cpu)+' 点':'明牌 '+cardName(cpu[0]))+'。');
      if(!done&&!revealed){
        a.button('要牌',()=>{if(revealed||done)return;you.push(deck.pop());if(total(you)>21)end(false,'奶龙爆牌。');else if(total(you)===21)stand();else draw();});
        a.button('停牌',stand);
      }
    }
    function end(win,reason){
      done=true;revealed=true;draw();
      a.finish(win,reason+' 奶龙 '+total(you)+' 点，庄家 '+total(cpu)+' 点。');
    }
    function stand(){
      if(done||revealed)return;
      revealed=true;draw();
      function next(){
        if(total(cpu)<17){cpu.push(deck.pop());draw();a.after(360,next);return;}
        const comparison=winner(total(you),total(cpu));
        end(total(cpu)>21?true:comparison===0?null:comparison===P,total(cpu)>21?'庄家爆牌。':comparison===0?'双方同点。':'比牌结束。');
      }
      a.after(400,next);
    }
    if(total(you)===21||total(cpu)===21){
      // Reveal both natural hands together after the opening deal.
      revealed=true;draw();
      a.after(500,()=>end(total(you)===total(cpu)?null:total(you)===21,'起手二十一点。'));
    }else draw();
  }});

  // The open draft rewards both matching and diverse collections.
  const guilds=['月','叶','星','羽'];
  const sigil=k=>guilds[Math.floor(k/4)]+(k%4+1);
  function draftScore(hand){
    const groups=guilds.map((_,i)=>hand.filter(k=>Math.floor(k/4)===i).length);
    return sum(hand.map(k=>k%4+1))+sum(groups.map(n=>n*(n-1)))+5*Math.min(...groups);
  }
  registerGame({...meta('draft','奶龙徽章轮抽','knightCat','共四包，每包四枚，轮流各取一枚直到取完，下一包换先手。面值即基础分。每对同纹加 2 分，每集齐四种纹样再加 5 分。','点本包的一枚徽章。数值和已有纹样共同决定得分。'),create(a){
    const deck=shuffled(range(16)),hands=[[],[],[]];
    let stock=[],round=0,turn=P,done=false,last='';
    function pack(){round++;stock=deck.splice(0,4);turn=round%2?P:CPU;}
    function take(i){
      const card=stock.splice(i,1)[0];hands[turn].push(card);last=side(turn)+'选了'+sigil(card)+'。';
      turn=other(turn);
      if(!stock.length&&deck.length)pack();
      if(!stock.length)done=true;
      draw();
    }
    function draw(){
      clear(a);
      const choices=stock.map(k=>cell(sigil(k),['blue','mint','gold','rust'][Math.floor(k/4)],turn!==P));
      const rows=[...choices,...Array.from({length:choices.length?4-choices.length:0},()=>cell('','muted',true))];
      for(const w of [P,CPU])rows.push(cell(side(w)+'藏品',w===P?'gold':'rust',true),...hands[w].map(k=>cell(sigil(k),w===P?'gold':'rust',true)));
      a.grid(4,rows,i=>{if(!done&&turn===P&&i<stock.length)take(i);});
      const scores=[draftScore(hands[P]),draftScore(hands[CPU])];
      a.status('第 '+round+' / 4 包　'+side(turn)+'选牌。 奶龙 '+scores[0]+' 分，对手 '+scores[1]+' 分。'+last);
      if(done){const w=winner(...scores);a.finish(w===0?null:w===P,'徽章计分：奶龙 '+scores[0]+'，对手 '+scores[1]+'。');}
      else if(turn===CPU)a.after(420,()=>{
        const options=shuffled(range(stock.length)).map(i=>({i,score:draftScore([...hands[CPU],stock[i]])-scores[1]+.32*(draftScore([...hands[P],stock[i]])-scores[0])}));
        take(options.sort((x,y)=>y.score-x.score)[0].i);
      });
    }
    pack();draw();
  }});

  registerGame({...meta('warbid','奶龙暗标夺星','grassCow','双方各有 1 至 7 的手牌。每轮暗出一张，出价高者拿走奖星，用过的牌作废。平手奖池滚入下轮，末轮平手各分一半。','看奖池大小，点一张未用的牌。对手在你出牌前就已选好。'),create(a){
    const prizes=shuffled(range(7).map(i=>i+1)),mine=range(7).map(i=>i+1),theirs=mine.slice();
    let pot=0,r=0,ai=0,me=0,them=0,last='',locked=false;
    function next(){
      pot+=prizes[r];locked=false;
      const target=pot>=7?.89:pot<=2?.13:(pot-1)/7;
      ai=theirs[Math.round(Math.min(1,Math.max(0,target+(Math.random()-.5)*.5))*(theirs.length-1))];
      render();
    }
    function render(){
      clear(a);
      a.grid(7,range(7).map(i=>cell(String(i+1),mine.includes(i+1)?'gold':'muted',locked||!mine.includes(i+1),'出价 '+(i+1))),i=>{
        const bid=i+1;
        if(locked||!mine.includes(bid))return;
        locked=true;mine.splice(mine.indexOf(bid),1);theirs.splice(theirs.indexOf(ai),1);
        last='亮牌 '+bid+' 比 '+ai+'。';
        if(bid!==ai){if(bid>ai)me+=pot;else them+=pot;last+=(bid>ai?'奶龙':'对手')+'拿走 '+pot+' 星。';pot=0;}
        else last+='平标。';
        if(r===6&&pot){me+=pot/2;them+=pot/2;pot=0;}
        render();
        if(r===6)a.finish(me===them?null:me>them,'总星数 奶龙 '+me+'，对手 '+them+'。 '+last);
        else a.after(550,()=>{r++;next();});
      });
      a.status('第 '+(r+1)+' / 7 标　奖牌 '+prizes[r]+'　奖池 '+pot+'。 奶龙 '+me+' 星，对手 '+them+' 星。 '+last);
    }
    next();
  }});

  function atLeast(n,k){
    if(k<=0)return 1;if(k>n)return 0;
    return atLeast(n-1,k-1)/6+atLeast(n-1,k)*5/6;
  }
  registerGame({...meta('liardice','奶龙骰盅质疑','banana','双方各三颗骰子。轮流猜两盅合计至少有几个同点骰。后报必须数量更大，或同数量而点数更大。质疑后开盅，猜错的一方少一骰。','点格子报价，或对上一口点「开盅质疑」。1 点按本身点数计算。'),create(a){
    const sizes=[0,3,3],dice=[[],[],[]];let turn=P,bid=-1,locked=false,done=false,recap='';
    const qty=b=>Math.floor(b/6)+1,face=b=>b%6+1,read=b=>qty(b)+'个'+face(b)+'点';
    function round(){
      bid=-1;locked=false;
      for(const w of [P,CPU])dice[w]=range(sizes[w]).map(()=>1+Math.floor(Math.random()*6));
      draw();
    }
    function challenge(){
      if(bid<0||locked||done)return;
      const real=count([...dice[P],...dice[CPU]],face(bid)),loser=real>=qty(bid)?turn:other(turn);
      recap='开盅 · 奶龙 '+dice[P].join('、')+' / 对手 '+dice[CPU].join('、')+'；实际 '+real+' 个'+face(bid)+'点，'+side(loser)+'失一骰。';
      sizes[loser]--;locked=true;turn=loser;
      if(!sizes[loser])done=true;
      clear(a);a.grid(2,[cell('奶龙 '+dice[P].join('·'),'gold',true),cell('对手 '+dice[CPU].join('·'),'rust',true)],()=>{});
      a.status(recap);
      if(done)a.finish(loser===CPU,recap);
      else a.button('下一盅',round);
    }
    function call(i){bid=i;turn=other(turn);draw();}
    function draw(){
      clear(a);
      const limit=(sizes[P]+sizes[CPU])*6;
      a.grid(6,range(limit).map(i=>cell(qty(i)+'×'+face(i),i>bid?'mint':'muted',turn!==P||i<=bid,'至少'+read(i))),i=>{if(!locked&&!done&&turn===P&&i>bid)call(i);});
      const hidden=dice[P].join('、');
      a.status('你的骰子 '+hidden+'　对手 '+sizes[CPU]+' 颗。'+(bid<0?' 本盅首报。':' 上一口 '+read(bid)+'。')+' '+side(turn)+'行动。');
      if(turn===P&&bid>=0)a.button('开盅质疑',challenge);
      if(turn===CPU)a.after(520,()=>{
        const prob=i=>atLeast(sizes[P],qty(i)-count(dice[CPU],face(i)));
        const options=shuffled(range(limit)).filter(i=>i>bid);
        if(bid>=0&&(!options.length||prob(bid)<.30+Math.random()*.34)){challenge();return;}
        let next=options[0],best=-Infinity;
        for(const i of options){const val=prob(i)-.007*(i-bid)+Math.random()*.12;if(val>best){best=val;next=i;}}
        call(next);
      });
    }
    round();
  }});

  // A wall has two segments meeting at an interior intersection.
  const row=i=>Math.floor(i/5),col=i=>i%5;
  const between=(i,n,lim)=>i>=0&&i<lim&&n>=0&&n<lim;
  function blocked(s,i,j){
    const r=Math.min(row(i),row(j)),c=Math.min(col(i),col(j));
    if(row(i)!==row(j))return [c-1,c].some(x=>between(r,x,4)&&s.h.includes(r*4+x));
    return [r-1,r].some(y=>between(y,c,4)&&s.v.includes(y*4+c));
  }
  function stepFrom(s,i,dr,dc){
    const r=row(i)+dr,c=col(i)+dc,j=r*5+c;
    return between(r,c,5)&&!blocked(s,i,j)?j:-1;
  }
  function route(s,w){
    const goal=w===P?0:4,q=[s.pos[w]],dist=Array(25).fill(999);
    dist[q[0]]=0;
    for(let k=0;k<q.length;k++){
      const i=q[k];if(row(i)===goal)return dist[i];
      for(const [dr,dc] of cross){
        const j=stepFrom(s,i,dr,dc);if(j<0||dist[j]<999)continue;
        dist[j]=dist[i]+1;q.push(j);
      }
    }
    return 999;
  }
  function validFence(s,kind,i){
    const anchors=s[kind],r=Math.floor(i/4),c=i%4;
    if(s.h.includes(i)||s.v.includes(i))return false;
    if(anchors.some(j=>kind==='h'?(Math.floor(j/4)===r&&Math.abs(j%4-c)===1):(j%4===c&&Math.abs(Math.floor(j/4)-r)===1)))return false;
    anchors.push(i);
    const ok=route(s,P)<999&&route(s,CPU)<999;
    anchors.pop();return ok;
  }
  function raceMoves(s,w){
    const moves=[],foe=s.pos[other(w)];
    for(const [dr,dc] of cross){
      const first=stepFrom(s,s.pos[w],dr,dc);
      if(first<0)continue;
      if(first!==foe){moves.push({kind:'move',i:first});continue;}
      const jump=stepFrom(s,first,dr,dc);
      if(jump>=0){moves.push({kind:'move',i:jump});continue;}
      for(const sign of [-1,1]){
        const j=stepFrom(s,first,dc*sign,dr*sign);
        if(j>=0)moves.push({kind:'move',i:j});
      }
    }
    if(s.stock[w])for(const kind of ['h','v'])for(const i of range(16))if(validFence(s,kind,i))moves.push({kind,i});
    return moves;
  }
  board({
    meta:meta('quoridor','奶龙阻路竞走','grassCow','奶龙从底边出发，先到对面底线即胜。双方各有两堵墙，每堵跨两格，不能封死路线。迎面遇敌可直跳，后方被挡可斜绕。','默认点金色落脚点走棋；选择横墙或竖墙后，点两格之间的十字路口安墙。'),
    initial:()=>({pos:[-1,22,2],h:[],v:[],stock:[0,2,2]}),
    moves:raceMoves,
    apply(s,m,w){if(m.kind==='move')s.pos[w]=m.i;else{s[m.kind].push(m.i);s.stock[w]--;}},
    out(s){if(row(s.pos[P])===0)return P;if(row(s.pos[CPU])===4)return CPU;if(s.ply>=120)return 0;},
    value:s=>3*(route(s,P)-route(s,CPU))+.7*(s.stock[CPU]-s.stock[P]),
    describe:m=>m.kind==='move'?'走到 '+coord(m.i,5)+'。':'放了一道'+(m.kind==='h'?'横':'竖')+'墙。',
    draw(a,s,v){
      const entries=range(81).map(k=>{
        const r=Math.floor(k/9),c=k%9,small=Math.floor(r/2)*5+Math.floor(c/2),anchor=Math.floor(r/2)*4+Math.floor(c/2);
        if(r%2===0&&c%2===0){
          const available=v.mode==='move'&&v.choices.some(m=>m.kind==='move'&&m.i===small);
          return cell(s.pos[P]===small?'龙':s.pos[CPU]===small?'敌':available?'○':'·',s.pos[P]===small?'gold':s.pos[CPU]===small?'rust':available?'mint':'muted',!v.isHuman||!available,'走到 '+coord(small,5));
        }
        if(r%2&&c%2){
          const available=v.mode!=='move'&&v.choices.some(m=>m.kind===v.mode&&m.i===anchor);
          return cell(s.h.includes(anchor)?'━':s.v.includes(anchor)?'┃':'+',s.h.includes(anchor)||s.v.includes(anchor)?'rust':available?'mint':'muted',!v.isHuman||!available,'墙位 '+coord(anchor,4));
        }
        const occupied=blocked(s,small,small+(r%2?5:1));
        return cell(occupied?(r%2?'━':'┃'):'',occupied?'rust':'muted',true,'墙段');
      });
      a.grid(9,entries,k=>{
        const r=Math.floor(k/9),c=k%9,i=Math.floor(r/2)*(v.mode==='move'?5:4)+Math.floor(c/2);
        const m=v.choices.find(x=>x.kind===v.mode&&x.i===i);if(m)v.move(m);
      });
      if(v.isHuman){
        a.button((v.mode==='move'?'✓ ':'')+'走棋',()=>v.setMode('move'));
        if(s.stock[P])for(const [k,label] of [['h','横墙'],['v','竖墙']])a.button((v.mode===k?'✓ ':'')+label,()=>v.setMode(k));
      }
      return '剩余围墙　奶龙 '+s.stock[P]+' 道　对手 '+s.stock[CPU]+' 道。';
    }
  });

  // Six-by-six short-king draughts, with compulsory jumps and chained captures.
  const owner=n=>n?(n-1)%2+1:0;
  function draughtMoves(s,w,jumps=false){
    const leaps=[],steps=[];
    for(const f of range(36)){
      const piece=s.b[f];if(owner(piece)!==w||s.chain>=0&&f!==s.chain)continue;
      const r=Math.floor(f/6),c=f%6;
      for(const [dr,dc] of diagonal){
        if(piece<3&&dr!==(w===P?-1:1))continue;
        const rr=r+dr,cc=c+dc,mid=rr*6+cc;
        if(!legal(s.b,6,rr,cc))continue;
        if(!s.b[mid]){if(!jumps&&s.chain<0)steps.push({f,t:mid,take:-1});continue;}
        const r2=rr+dr,c2=cc+dc,t=r2*6+c2;
        if(owner(s.b[mid])!==w&&legal(s.b,6,r2,c2)&&!s.b[t])leaps.push({f,t,take:mid});
      }
    }
    return leaps.length?leaps:steps;
  }
  board({
    meta:meta('checkers','奶龙王冠跳棋','knightCat','普通棋斜向前移，隔一枚敌棋跳过即可吃子。有吃必吃，能连跳时必须走同一枚。到达底线升王，之后可向后走和吃。','先选金色棋，再点可达的圆点。对方无棋可走即胜，连续 60 步未吃子或升王则和棋。'),
    initial:()=>({b:range(36).map(i=>(Math.floor(i/6)+i%6)%2===1?(i<12?CPU:i>=24?P:0):0),chain:-1,quiet:0}),
    moves:draughtMoves,
    apply(s,m,w){
      const old=s.b[m.f],crowned=old<=2&&Math.floor(m.t/6)===(w===P?0:5);
      s.b[m.f]=0;s.b[m.t]=crowned?w+2:old;
      if(m.take>=0)s.b[m.take]=0;
      s.chain=-1;s.quiet=m.take>=0||crowned?0:s.quiet+1;
      if(m.take>=0&&!crowned){s.chain=m.t;if(draughtMoves(s,w,true).length)return true;s.chain=-1;}
    },
    out(s){
      if(!s.b.some(x=>owner(x)===P))return CPU;
      if(!s.b.some(x=>owner(x)===CPU))return P;
      if(!draughtMoves(s,s.turn).length)return other(s.turn);
      if(s.quiet>=60)return 0;
    },
    value:s=>sum(s.b.map((n,i)=>{
      if(!n)return 0;const w=owner(n),advance=w===P?5-Math.floor(i/6):Math.floor(i/6);
      return (w===CPU?1:-1)*(n>2?19:10+advance*.7);
    })),reply:true,
    describe:m=>(m.take>=0?'跳吃到 ':'走到 ')+coord(m.t,6)+'。',
    draw(a,s,v){
      const current=s.chain>=0?s.chain:v.selected,allowed=v.choices.filter(m=>m.f===current);
      a.grid(6,s.b.map((n,i)=>{
        const w=owner(n),canSelect=v.choices.some(m=>m.f===i),dest=allowed.some(m=>m.t===i);
        return cell(n?(n>2?'♛':'●'):dest?'○':'',i===current?'blue':w===P?'gold':w===CPU?'rust':dest?'mint':(Math.floor(i/6)+i%6)%2?'dark':'muted',!v.isHuman||!canSelect&&!dest,coord(i,6));
      }),i=>{const m=allowed.find(x=>x.t===i);if(m)v.move(m);else if(v.choices.some(x=>x.f===i))v.select(i);});
      return '棋子　奶龙 '+s.b.filter(x=>owner(x)===P).length+'　对手 '+s.b.filter(x=>owner(x)===CPU).length+'。'+(s.chain>=0?' 继续连跳。':'');
    }
  });
})();
