// Turn-based workshops. Each register entry owns its state for one playthrough.
(() => {
  'use strict';
  const cell = (text, tone = 'mint', title = text, disabled = false) => ({text, tone, title, disabled});
  const add = (id, name, foe, rule, controls, create) =>
    registerGame({id, name, type: 'strategy', foe, rule, controls, create});
  // A number or location in a drawing always follows the same order as its controls.
  const pine = '#214e41', orange = '#ab4928', tan = '#f2d078', mint = '#9fc5a4', paper = '#f5efd8';
  function figure(a, content, label) {
    const node = document.createElement('div');
    node.setAttribute('aria-label', label);
    node.style.cssText = 'grid-column:1/-1;width:100%;line-height:0;margin:0 auto 8px;max-width:640px';
    node.innerHTML = '<svg aria-hidden="true" viewBox="0 0 560 108" style="width:100%;max-height:122px;background:' + paper + ';border-radius:5px" xmlns="http://www.w3.org/2000/svg">' + content + '</svg>';
    // Some hosts put CSS grid directly on board; a full-span row keeps the diagram above the cells.
    a.board.prepend(node);
  }
  const rect = (x,y,w,h,fill) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+fill+'"/>';
  const line = (x,y,u,v,color,width=4) => '<path d="M'+x+' '+y+'L'+u+' '+v+'" fill="none" stroke="'+color+'" stroke-linecap="round" stroke-width="'+width+'"/>';
  const dot = (x,y,r,color) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
  const label = (x,y,t,color=pine,size=15) => '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" font-weight="700" fill="'+color+'" font-family="system-ui,sans-serif">'+t+'</text>';
  function controls(a, choices) {
    a.actions.replaceChildren();
    for (const [name,click,disabled] of choices) { const b = a.button(name,click); b.disabled = !!disabled; }
  }

  add('harvest','奶龙的轮作田','grassCow',
    '8 天内交齐 4 捆麦子和 3 筐浆果。麦子长 2 天，浆果长 3 天。原地连种同一种会多等 2 天。',
    '选种子，点空田播种。按「过一天」推进生长，成熟后点田收获。',
    a => {
      const crop = ['麦子','浆果'], need = [4,3], qty = [0,0];
      let day = 1, seed = 0;
      const fields = Array.from({length:4},()=>({plant:-1,last:-1,ready:0}));
      function render(note='') {
        a.grid(2, fields.map((f,i)=>cell('田 '+(i+1)+'　'+(f.plant<0?'播种':day>=f.ready?'收 '+crop[f.plant]:crop[f.plant]+' · 剩 '+(f.ready-day)+' 天'),f.plant<0?'muted':day>=f.ready?'gold':'mint')),i=>{
          const f = fields[i];
          if (f.plant<0) {
            f.plant=seed; f.ready=day+2+seed+(f.last===seed?2:0);
            render(f.last===seed?'连种，多等 2 天。':'已经播种。');
          } else if (day>=f.ready) {
            qty[f.plant]++; f.last=f.plant; f.plant=-1;
            if (qty.every((n,k)=>n>=need[k])) return a.finish(true,'奶龙收齐了麦子和浆果，赶在草地牛封路前交了货。');
            render('已装入订单。');
          } else render('这块田还没成熟。');
        });
        const art = fields.map((f,i)=>{
          const x=24+i*131;
          let patch=rect(x,62,116,25,'#926c45');
          for (let j=0;j<3;j++) {
            const xx=x+28+j*28, height=f.plant===-1?0:Math.max(9,35-(f.ready-day)*6);
            if (height) patch+=line(xx,64,xx,64-height,pine,3)+dot(xx+3,62-height,day>=f.ready?7:4,f.plant===1?orange:tan);
          }
          return patch+label(x+58,100,'田 '+(i+1));
        }).join('');
        figure(a,art,'四块田的生长状态');
        controls(a,[...crop.map((c,i)=>[(seed===i?'已选 · ':'')+c,()=>{seed=i;render();}]),['过一天',()=>{
          if(day===8)return a.finish(false,'最后的送货车走了。下次可提早给浆果留两块田。');
          day++; render();
        }]]);
        a.status('第 '+day+'/8 天　麦子 '+qty[0]+'/4　浆果 '+qty[1]+'/3'+(note?'　'+note:''));
      }
      render();
    });

  add('kitchen','奶龙双灶食堂','kangaroo',
    '负手袋鼠催单，奶龙要在 10 分钟内端出四份餐。煎台和汤锅可以同时开火，最后都要用同一张装盘台 1 分钟。',
    '点订单，让它进入下一道空闲工位。开好几个工位后，点「过一分钟」。',
    a => {
      const jobs=[0,1,0,1].map(type=>({type,stage:0,at:-1,left:0}));
      const dishes=['薄饼','玉米汤'], stations=['煎台','汤锅','装盘台'];
      let clock=0;
      function render(note='') {
        a.grid(2,jobs.map((j,i)=>cell((i+1)+'号 '+dishes[j.type]+' · '+(j.stage===2?'已出餐':j.at>=0?stations[j.at]+' '+j.left+'分':j.stage===1?'待装盘':'待开火'),j.stage===2?'gold':j.at>=0?'rust':'mint')),i=>{
          const j=jobs[i]; if(j.stage===2||j.at>=0)return;
          const dest=j.stage===1?2:j.type;
          if(jobs.some(other=>other.at===dest))return render(stations[dest]+'正在使用。');
          j.at=dest;j.left=dest===2?1:dest===0?2:3; render();
        });
        figure(a,stations.map((s,i)=>{
          const x=15+181*i, j=jobs.find(j=>j.at===i);
          return rect(x,20,166,62,j?mint:'#d9d9c6')+label(x+83,44,s)+label(x+83,68,j?dishes[j.type]+'  '+j.left+' 分':'空闲',j?orange:pine);
        }).join(''),'三个工位');
        controls(a,[['过一分钟',()=>{
          clock++;
          jobs.forEach(j=>{if(j.at>=0&&--j.left===0){j.at=-1;j.stage++;}});
          if(jobs.every(j=>j.stage===2))return a.finish(true,clock+' 分钟全部出餐。');
          if(clock>=10)return a.finish(false,'打烊了，还有订单没端上桌。');
          render();
        }]]);
        a.status('营业 '+clock+'/10 分钟　已出餐 '+jobs.filter(j=>j.stage===2).length+'/4'+(note?'　'+note:''));
      }
      render();
    });

  add('railway','奶龙三岔信号所','penguin',
    '咕咕嘎嘎抢占轨道前，送出 7 列车，至少 6 列到对站。列车先过总岔，下一拍再过支岔。同一拍可能有两列车同时过岔。',
    '点三个道岔切换方向。看清下一列和正在支线的列车后，点「放行一拍」。',
    a => {
      const itinerary=[0,3,1,2,0,1,3], names=['麦田','山麓','河湾','海港'];
      const switches=[0,0,0];let sent=0, transit=null,hit=0, delivered=0;
      function render(note='') {
        function open(index){switches[index]=1-switches[index];render();}
        a.grid(3,[cell('总岔 · '+(switches[0]?'南线':'北线'),'blue'),cell('北岔 · '+names[switches[1]],'mint'),cell('南岔 · '+names[2+switches[2]],'gold')],open);
        let scene=line(30,54,160,54,pine);
        for(let branch=0;branch<2;branch++){
          const y=branch?80:28;
          scene+=line(160,54,290,y,switches[0]===branch?orange:'#a3b5a5')+dot(290,y,5,pine);
          for(let bit=0;bit<2;bit++){
            const endY=branch*50+14+bit*25;
            scene+=line(290,y,442,endY,switches[branch+1]===bit?orange:'#a3b5a5')+label(488,endY+5,names[branch*2+bit]);
          }
        }
        if(transit)scene+=dot(253,transit.branch?75:32,9,orange);
        if(sent<itinerary.length)scene+=rect(68,40,37,16,tan);
        figure(a,scene,'铁路道岔和站点');
        controls(a,[['放行一拍',()=>{
          let report='';
          if(transit){const dest=transit.branch*2+switches[transit.branch+1];delivered++;if(dest===transit.target)hit++;
            report=dest===transit.target?'到站正确。':'误入'+names[dest]+'。';}
          transit=sent<itinerary.length?{branch:switches[0],target:itinerary[sent++]}:null;
          if(!transit)return a.finish(hit>=6,'正确送达 '+hit+'/7 列车。');
          render(report);
        }]]);
        const next=sent<7?names[itinerary[sent]]:'无';
        a.status('下一列 → '+next+'　支线列车 → '+(transit?names[transit.target]:'无')+'　正确 '+hit+'/'+delivered+(note?'　'+note:''));
      }
      render();
    });

  add('ferry','奶龙单舱摆渡','banana',
    '香蕉猫的泪水正淹向渡口，9 航次内运过三件货。没有奶龙看管的岸上，清水会弄坏糖画，也会泡开泡腾片。',
    '选本岸一件货随船过去，或点「空船返航」。空船也能向任一岸行驶。',
    a => {
      const cargo=['糖画','清水','泡腾片'];let position=[0,0,0], boat=0, trips=0;
      function cross(i){
        if(i>=0&&position[i]!==boat)return;
        if(i>=0)position[i]=1-boat;
        boat=1-boat;trips++;
        if(position[1]!==boat&&(position[0]===position[1]||position[2]===position[1])){
          return a.finish(false,'无人看管的清水弄坏了同岸的货。先安排清水过河试试。');
        }
        if(position.every(v=>v===1))return a.finish(true,trips+' 航次，三件货全部完好。');
        if(trips>=9)return a.finish(false,'潮水上涨，渡口关闭。');
        render();
      }
      function render(){
        a.grid(3,cargo.map((s,i)=>cell(s+'　'+(position[i]?'东岸':'西岸'),position[i]===boat?'gold':'muted',s,position[i]!==boat)),cross);
        const sideText=s=>position.map((v,i)=>v===s?cargo[i]:'').filter(Boolean).join('、')||'无货';
        figure(a,rect(0,0,150,108,mint)+rect(150,0,260,108,'#9fc5bc')+rect(410,0,150,108,mint)+
          label(75,32,'西岸')+label(485,32,'东岸')+label(75,66,sideText(0),pine,13)+label(485,66,sideText(1),pine,13)+
          rect(boat?325:163,55,74,13,orange)+label(boat?362:200,46,'奶龙'), '两岸货物与船的位置');
        controls(a,[['空船返航',()=>cross(-1)]]);
        a.status('船在'+(boat?'东岸':'西岸')+'　已航行 '+trips+'/9 次');
      }
      render();
    });

  add('powergrid','奶龙配电夜班','grassCow',
    '草地牛同时启动了一批大电器，把两批负荷分进三条支线。每条线都有额定容量。过载会烧断保险，总共只有两枚保险。',
    '点一条支线接入队首负荷。也可以撤回最近一次接线，重排当前批次。',
    a=>{
      const caps=[6,7,8], names=['冰柜','磨坊','灯塔'];
      const waves=[[4,4,3,3,3,4],[5,4,4,3,3,2]];
      let wave=0, fuses=2, wires=[];
      function render(note=''){
        const waveLoads=waves[wave], used=[0,0,0]; wires.forEach((bus,i)=>used[bus]+=waveLoads[i]);
        a.grid(3,names.map((s,i)=>cell(s+'　'+used[i]+'/'+caps[i],['blue','gold','mint'][i])),bus=>{
          const load=waveLoads[wires.length];
          if(used[bus]+load>caps[bus]){
            if(--fuses===0)return a.finish(false,'两枚保险均已断开。先为较大的负荷预留容量。');
            return render('过载，保险断了一枚。此单仍在队首。');
          }
          wires.push(bus);
          if(wires.length===waveLoads.length){
            if(++wave===waves.length)return a.finish(true,'两批订单都亮灯了。');
            wires=[];return render('第一批交付，开始第二批。');
          }
          render();
        });
        figure(a,used.map((v,i)=>{
          const x=18+182*i;return rect(x,33,157,25,'#d7d9c0')+rect(x,33,157*v/caps[i],25,[mint,tan,'#9bbfbf'][i])+label(x+78,82,names[i]+'　余 '+(caps[i]-v));
        }).join(''),'支线负荷与剩余容量');
        controls(a,[['撤回接线',()=>{wires.pop();render();},!wires.length]]);
        a.status('第 '+(wave+1)+'/2 批　待接 '+waveLoads.slice(wires.length).join(' → ')+'　保险 '+fuses+(note?'　'+note:''));
      } render();
    });

  add('factory','奶龙泡棉流水线','crisp100',
    '妙脆角猫出了两批难单。安装工位，让每批两根泡棉经过同一套工序后都达到指定长度。第一批最多 3 个工位，第二批最多 4 个。试车失败三次即停工。',
    '点工序装入流水线，顺序从左到右。按「启动试车」，再按「前进一步」逐段检查长度。',
    a=>{
      const machines=['压双 ×2','拼接 +3','切边 −1'];
      const batches=[{input:[2,4],target:[9,13],size:3},{input:[2,5],target:[9,21],size:4}];
      let batch=0, fails=0, program=[], active=false, step=0, values=[];
      function render(note=''){
        const b=batches[batch];
        a.grid(3,machines.map((name,i)=>cell(name,['blue','gold','rust'][i],name,active||program.length===b.size)),i=>{
          if(active||program.length===b.size)return;
          program.push(i);render();
        });
        const width=520/b.size;
        figure(a,Array.from({length:b.size},(_,i)=>{
          const x=16+i*width;return rect(x,26,width-8,50,i<program.length?(active&&i<step?tan:mint):'#d7d9c0')+label(x+(width-8)/2,56,program[i]===undefined?'空位':machines[program[i]]);
        }).join(''),'依次排列的加工工位');
        controls(a,active?[['前进一步',()=>{
          const op=program[step++]; values=values.map(v=>op===0?v*2:op===1?v+3:v-1);
          if(step===program.length){
            active=false;
            if(values.every((v,i)=>v===b.target[i])){
              if(++batch===batches.length)return a.finish(true,'两批泡棉都在指定长度通过了质检。');
              program=[];return render('首批合格。下一批订单已到。');
            }
            if(++fails===3)return a.finish(false,'试车次数用完，两根泡棉没有同时达标。');
            return render('结果 '+values.join('、')+'，可以撤下工位调整。');
          }render();
        }]]:[['撤下末站',()=>{program.pop();render();},!program.length],['启动试车',()=>{active=true;step=0;values=[...b.input];render();},!program.length]]);
        a.status('订单 '+(batch+1)+'/2　长度 '+(active?values:b.input).join('、')+' → '+b.target.join('、')+'　余 '+(3-fails)+' 次试错'+(note?'　'+note:''));
      }render();
    });

  add('market','奶龙赶集货车','kangaroo',
    '带着 18 枚币和 4 格货厢跑集，在 6 段路程内把现金赚到 32 枚。村口麦子便宜，码头盐便宜，路费每次 1 枚。',
    '点货物买入或卖出一件。装好车后点「驶往」换市场，价签显示当地买价与卖价。',
    a=>{
      const places=['村口','码头'],goods=['麦子','海盐'];
      const quotes=[[[2,1],[6,5]],[[6,5],[2,1]]];
      let place=0, trips=0, cash=18, stock=[0,0];
      function render(note=''){
        const q=quotes[place], occupied=stock[0]+stock[1], cells=[];
        goods.forEach((g,i)=>{
          cells.push(cell('买 '+g+'　−'+q[i][0],'gold',g,occupied===4||cash<q[i][0]));
          cells.push(cell('卖 '+g+'　+'+q[i][1],'mint',g,stock[i]===0));
        });
        a.grid(2,cells,n=>{
          const i=Math.floor(n/2), selling=n%2;
          if(selling&&stock[i]>0){stock[i]--;cash+=q[i][1];}
          if(!selling&&occupied<4&&cash>=q[i][0]){stock[i]++;cash-=q[i][0];}
          if(cash>=32)return a.finish(true,'奶龙带回 '+cash+' 枚现金。');
          render();
        });
        figure(a,rect(75,35,335,38,mint)+rect(410,42,70,31,orange)+dot(128,77,13,pine)+dot(439,77,13,pine)+
          Array.from({length:4},(_,i)=>rect(92+i*75,40,63,27,i<stock[0]?tan:i<occupied?'#c7dcdf':'#d5dfc6')+label(123+i*75,59,i<stock[0]?'麦子':i<occupied?'海盐':'空位',pine,12)).join(''),'货车的四个货位');
        controls(a,[['驶往'+places[1-place]+'　−1',()=>{
          if(trips>=6||cash<1)return a.finish(false,'车队收摊了，现金 '+cash+' 枚。');
          cash--;trips++;place=1-place;render(trips===6?'最后一站，请卖货结账。':'已抵达。');
        }],['收摊结账',()=>a.finish(cash>=32,'本次赶集带回 '+cash+' 枚现金。')]]);
        a.status(places[place]+'　现金 '+cash+'/32　载货 '+occupied+'/4　已走 '+trips+'/6 段'+(note?'　'+note:''));
      }render();
    });

  add('expedition','奶龙山径测绘','grassCow',
    '走完六段山径并取得至少 2 枚测绘章。每段都能看到两条路线的代价。口粮不能为负，体力必须至少剩 1 点。',
    '看清每条路线对口粮、体力、测绘章的影响，再点选下一段山径。',
    a=>{
      const roads=[
        [['登瞭望台',-2,-1,1],['沿河扎营',1,0,0]],
        [['走栈道',-1,0,0],['绕道果林',2,-1,0]],
        [['测风口',-2,-1,1],['到泉边休息',-1,1,0]],
        [['抄近路',-1,0,0],['测峡谷',-3,-1,1]],
        [['补给小屋',1,1,0],['测岩壁',-2,-1,1]],
        [['过木桥',-2,0,0],['翻山顶',-3,-1,1]]
      ];
      let turn=0,food=8,hp=3,stamps=0;
      const signed=v=>v>0?'+'+v:String(v);
      function render(){
        a.grid(2,roads[turn].map(([name,f,h,s])=>cell(name+'　粮'+signed(f)+' 体'+signed(h)+(s?'　章+1':''),s?'gold':'mint')),i=>{
          const [,f,h,s]=roads[turn][i];food+=f;hp=Math.min(3,hp+h);stamps+=s;turn++;
          if(food<0||hp<=0)return a.finish(false,'奶龙折返回营，途中耗尽了'+(food<0?'口粮。':'体力。'));
          if(turn===roads.length)return a.finish(stamps>=2,'走完六段山径，带回 '+stamps+' 枚测绘章。');
          render();
        });
        figure(a,line(40,54,520,54,'#929d83',5)+Array.from({length:7},(_,i)=>dot(40+i*80,54,i===turn?12:8,i<=turn?orange:mint)+label(40+i*80,86,i===0?'营地':i===6?'终点':String(i))).join(''),'山径进度');
        controls(a,[]);a.status('第 '+(turn+1)+'/6 段　口粮 '+food+'　体力 '+hp+'/3　测绘章 '+stamps+'/2');
      }render();
    });

  add('bridgebuild','奶龙桁架施工队','knightCat',
    '骑士小猫要推重车过桥。两张订单每张最多用 9 枚铆钉。每跨普通梁承重 3、耗 1 枚，双梁承重 6、耗 3 枚。给相邻两跨加斜撑，耗 1 枚、两跨各增承重 2。',
    '点桥跨切换普通梁和双梁，点对应位置安装或拆除斜撑。所有跨都达到目标承重后验收。',
    a=>{
      const orders=[[4,6,5,4],[6,4,7,4]];
      let round=0,tested=0, beams=[0,0,0,0], braces=[0,0,0];
      function render(note=''){
        const cost=4+beams.reduce((s,v)=>s+2*v,0)+braces.reduce((s,v)=>s+v,0);
        const strengths=beams.map((v,i)=>3+3*v+2*((braces[i-1]||0)+(braces[i]||0)));
        const req=orders[round];
        a.grid(2,beams.map((v,i)=>cell('第'+(i+1)+'跨　'+(v?'双梁':'普通梁')+'　'+strengths[i]+'/'+req[i],strengths[i]>=req[i]?'mint':'rust')),i=>{
          beams[i]=1-beams[i];render();
        });
        let art=rect(0,79,560,29,'#a9c6c1');
        for(let i=0;i<4;i++){
          const x=24+i*128;
          art+=line(x,56,x+128,56,pine,beams[i]?11:5)+line(x,61,x,93,'#94866f',6)+label(x+64,35,'第'+(i+1)+'跨');
          if(i<3&&braces[i])art+=line(x+64,56,x+128,13,orange)+line(x+128,13,x+192,56,orange);
        }
        figure(a,art,'桥梁与已安装的桁架');
        controls(a,[...braces.map((v,i)=>[(v?'拆':'装')+'斜撑 '+(i+1)+'—'+(i+2),()=>{braces[i]=1-v;render();}]),['验收',()=>{
          const weak=strengths.findIndex((v,i)=>v<req[i]);
          if(cost>9||weak>=0){
            const why=cost>9?'使用 '+cost+' 枚铆钉，超过预算。':'第 '+(weak+1)+' 跨承重不足。';
            if(++tested===3)return a.finish(false,why+' 验收次数用完。');
            return render(why);
          }
          if(++round===2)return a.finish(true,'两座桥都通过载重验收。');
          beams=[0,0,0,0];braces=[0,0,0];render('首桥通车。新订单的载重分布已更新。');
        }]]);
        a.status('订单 '+(round+1)+'/2　已用铆钉 '+cost+'/9　余 '+(3-tested)+' 次试错'+(note?'　'+note:''));
      }render();
    });

  add('auction','奶龙钟楼拍卖行','kangaroo',
    '五场公开竞价中集齐铃、印、徽三样藏品。奶龙带 18 枚币，负手袋鼠也有预算。重复拍品可以直接让给对方。',
    '每次举牌至少比当前叫价多 1 枚。若袋鼠加价，可以继续竞价或退出本场。',
    a=>{
      const lots=[['铜铃',3],['邮印',4],['徽章',6],['铜铃',2],['邮印',3]];
      let turn=0,cash=18,rival=16,price=0;const bag=new Set();
      function settle(won,paid){
        const [item]=lots[turn];
        if(won){cash-=paid;bag.add(item);}else rival-=paid;
        if(bag.size===3)return a.finish(true,'奶龙集齐三件藏品，还剩 '+cash+' 枚币。');
        if(++turn===lots.length)return a.finish(false,'拍卖结束，奶龙收到了 '+bag.size+'/3 种藏品。');
        price=0;render((won?'奶龙拍下':'奶龙让出')+item+'。');
      }
      function render(note=''){
        const [item,ceiling]=lots[turn], next=price+1;
        a.grid(3,['铜铃','邮印','徽章'].map(k=>cell(k+(bag.has(k)?'　入藏':'　待收'),bag.has(k)?'gold':'muted',k,true)),()=>{});
        figure(a,rect(195,27,170,58,tan)+label(280,64,item,pine,26)+label(94,56,'奶龙 '+cash+' 币')+label(468,56,'袋鼠 '+rival+' 币'),'拍品和双方预算');
        controls(a,[['举牌 '+next+' 枚',()=>{
          if(cash<next)return;
          if(next+1<=ceiling&&next+1<=rival){price=next+1;render('袋鼠跟价，现在由它领先。');}
          else settle(true,next);
        },cash<next],['退出本场',()=>settle(false,price||Math.min(1,rival))]]);
        a.status('第 '+(turn+1)+'/5 拍　估价 '+Math.max(1,ceiling-1)+'–'+(ceiling+1)+'　'+(price?'袋鼠叫价 '+price:'起拍 1 枚')+'　藏品 '+bag.size+'/3'+(note?'　'+note:''));
      }render();
    });

  add('beacon','奶龙雾港灯标','penguin',
    '咕咕嘎嘎放出浓雾，用 4 座灯标照亮整张 5×5 港图。每座灯标照亮本格和紧邻的横、竖、斜格。四角彼此很远，各需一盏灯照到。',
    '点格子架灯，再点同一格可拆灯。用完四盏仍可调整位置，确认后点「开港」。',
    a=>{
      const lamps=new Set();
      function render(note=''){
        const lit=Array.from({length:25},(_,i)=>[...lamps].some(k=>Math.max(Math.abs(i%5-k%5),Math.abs(Math.floor(i/5)-Math.floor(k/5)))<=1));
        a.grid(5,lit.map((on,i)=>cell(lamps.has(i)?'灯':on?'亮':'雾',lamps.has(i)?'gold':on?'mint':'muted',(Math.floor(i/5)+1)+' 行 '+(i%5+1)+' 列')),i=>{
          if(lamps.has(i))lamps.delete(i);else if(lamps.size<4)lamps.add(i);else return render('灯已用完，先拆一盏。');
          render();
        });
        controls(a,[['开港',()=>{
          const count=lit.filter(Boolean).length;
          a.finish(count===25,count===25?'奶龙用最少的四座灯标照亮了全部航道。':'仍有 '+(25-count)+' 格在雾中，船队无法通行。');
        }],['重排灯标',()=>{lamps.clear();render();},!lamps.size]]);
        a.status('灯标 '+lamps.size+'/4　可通航 '+lit.filter(Boolean).length+'/25 格'+(note?'　'+note:''));
      }render();
    });

  add('colony','奶龙雪岭工坊','grassCow',
    '草地牛封了山路。6 天内建成至少 2 间雪屋，最后余粮、余柴均至少 4。菜农每天产粮 3，伐木工产柴 2，每个木工耗柴 2 建一间屋。营地每天消耗粮 4、柴 2。',
    '点四张工牌，把当班岗位在菜农、伐木工和木工之间切换。排好后点「收工一天」。',
    a=>{
      const roles=['菜农','伐木工','木工'];const team=[0,0,1,1];
      let day=1,food=5,wood=5,houses=0;
      function render(){
        const counts=roles.map((_,i)=>team.filter(r=>r===i).length);
        a.grid(2,team.map((role,i)=>cell((i+1)+' 号工牌　'+roles[role],['mint','gold','blue'][role])),i=>{team[i]=(team[i]+1)%3;render();});
        figure(a,roles.map((name,i)=>{
          const x=16+180*i;return rect(x,18,163,69,['#c4d5ae','#ebd499','#acc4bd'][i])+label(x+82,44,name)+label(x+82,69,counts[i]+' 人');
        }).join(''),'本日岗位分配');
        controls(a,[['收工一天',()=>{
          food+=3*counts[0]-4;wood+=2*counts[1]-2;
          if(food<0||wood<0)return a.finish(false,'营地断了'+(food<0?'口粮。':'柴火。'));
          const born=Math.min(counts[2],Math.floor(wood/2));wood-=2*born;houses+=born;
          if(day===6)return a.finish(houses>=2&&food>=4&&wood>=4,'寒潮到达。雪屋 '+houses+' 间，余粮 '+food+'、余柴 '+wood+'。');
          day++;render();
        }]]);
        a.status('第 '+day+'/6 天　粮 '+food+'　柴 '+wood+'　雪屋 '+houses+'/2　今日净粮 '+(3*counts[0]-4)+'、建屋前净柴 '+(2*counts[1]-2));
      }render();
    });
})();
