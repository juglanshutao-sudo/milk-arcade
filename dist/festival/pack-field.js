// Thirteen action cartridges. The host owns timing, pausing, hotkeys, and the result screen.
(() => {
  'use strict';
  const W = 600, H = 360;
  const ink = '#21473e', cream = '#fff4d2', honey = '#f6c849', bark = '#92583d', coral = '#df7153';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const distance = (x,y,X,Y) => Math.hypot(x-X, y-Y);
  const circle = (g,x,y,r,color) => {
    g.fillStyle=color; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
  };
  function line(g,x,y,X,Y,col,width=2) {
    g.strokeStyle=col; g.lineWidth=width; g.beginPath(); g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  }
  function rect(g,x,y,w,h,color) { g.fillStyle=color;g.fillRect(x,y,w,h); }
  function label(g,s,x,y,size=17,color=ink,align='center') {
    g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.font='700 '+size+'px system-ui,sans-serif';g.fillText(s,x,y);
  }
  function star(g,x,y,r=9) {
    g.beginPath();
    for(let i=0;i<10;i++){
      const a=-Math.PI/2+i*Math.PI/5, d=i%2?r*.48:r;
      if(i===0)g.moveTo(x+d*Math.cos(a),y+d*Math.sin(a));else g.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
    }
    g.closePath();g.fillStyle=honey;g.fill();g.strokeStyle=bark;g.lineWidth=1.5;g.stroke();
  }
  function hills(g,offset=0,high=false) {
    rect(g,0,0,W,H,high?'#d7eced':'#efe8cf');
    circle(g,495,66,36,high?'#f7e4a4':'#f1bd6f');
    for(const [base,height,col,speed] of [[250,58,'#c1d3b2',.12],[300,63,'#90b6a0',.23],[356,57,'#70977b',.4]]) {
      g.beginPath();g.moveTo(0,H);
      for(let x=0;x<=W;x+=6)g.lineTo(x,base-height*Math.sin((x+offset*speed)/130));
      g.lineTo(W,H);g.closePath();g.fillStyle=col;g.fill();
    }
  }
  function night(g) {
    rect(g,0,0,W,H,'#1d3847');
    for(let n=0;n<54;n++)circle(g,(n*237+58)%W,(n*113+31)%H,n%4===0?1.6:1,n%3===0?'#efd68f':'#a5c5bc');
  }
  function surface(a) {
    const {canvas,ctx:g}=a.canvas(W,H);
    canvas.setAttribute('aria-label','互动游戏场地，操作按钮位于画面下方');
    let finished=false, lastText='';
    const end=(won,msg)=>{if(!finished){finished=true;a.finish(won,msg);}};
    const run=fn=>a.frame(dt=>{if(!finished)fn(Math.min(.05,Math.max(0,dt)));});
    const status=str=>{if(lastText!==str){lastText=str;a.status(str);}};
    const fig=(key,x,y,size)=>a.art(g,key,x-size/2,y-size/2,size,size);
    return {g,canvas,end,run,status,fig};
  }
  const bindings=new WeakMap();
  function trigger(a,button,codes,fire) {
    a.button(button,fire);
    if(!bindings.has(a)){
      const map=new Map();
      bindings.set(a,map);
      a.onKey(e=>{const run=map.get(e.code);if(run&&!e.repeat){e.preventDefault?.();run();}});
    }
    const map=bindings.get(a);
    for(const code of codes)map.set(code,fire);
  }
  function steer(a) {
    for(const [caption,code] of [['←','ArrowLeft'],['→','ArrowRight']])a.hold(caption,code);
  }
  function directions(a, change) {
    for(const [text,code,dx,dy] of [['←','ArrowLeft',-1,0],['↑','ArrowUp',0,-1],['↓','ArrowDown',0,1],['→','ArrowRight',1,0]])
      trigger(a,text,[code],()=>change(dx,dy));
  }
  const axis=(a,neg,pos)=>Number(a.keys.has(pos))-Number(a.keys.has(neg));
  function add(id,name,foe,rule,controls,create){registerGame({id,name,foe,type:'action',rule,controls,create});}

  add('snake','奶龙星星长龙','banana','吃满 8 颗星星。每颗星星都会让队尾多一节，碰墙或咬到自己就结束。','方向键或屏下箭头转弯，不能直接掉头。',a=>{
    const {g,end,run,status,fig}=surface(a), cols=18, rows=10, cell=30, ox=30,oy=29;
    let body=[[5,5],[4,5],[3,5]],dx=1,dy=0,nx=1,ny=0,score=0,timer=0,started=false,food=[9,5];
    directions(a,(x,y)=>{if(x!==-dx||y!==-dy){nx=x;ny=y;started=true;}});
    run(dt=>{
      timer+=started?dt:0;
      if(timer>=Math.max(.135,.24-score*.01)){
        timer=0;dx=nx;dy=ny;const [hx,hy]=body[0],x=hx+dx,y=hy+dy,eat=x===food[0]&&y===food[1];
        if(x<0||x>=cols||y<0||y>=rows||body.some(([bx,by],i)=>(eat||i<body.length-1)&&bx===x&&by===y))return end(false,'长队撞上障碍');
        body.unshift([x,y]);if(!eat)body.pop();else{
          if(++score===8)return end(true,'奶龙吃下八颗星星');let free=[];
          for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)if(!body.some(([bx,by])=>bx===i&&by===j))free.push([i,j]);
          food=free[Math.floor(Math.random()*free.length)];
        }
      }
      rect(g,0,0,W,H,ink);
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)rect(g,ox+x*cell,oy+y*cell,cell-1,cell-1,(x+y)%2?'#c3d8ae':'#d0ddb0');
      star(g,ox+food[0]*cell+15,oy+food[1]*cell+15,12);
      body.slice().reverse().forEach(([x,y],i)=>circle(g,ox+x*cell+15,oy+y*cell+15,10+i*.22,honey));
      fig('hero',ox+body[0][0]*cell+15,oy+body[0][1]*cell+14,32);
      status(started?'已吃到 '+score+' / 8 颗星':'按任一可行方向，长龙才会前进');
    });
  });

  add('flap','奶龙拍翼过峡','penguin','飞过六道峡谷门，碰到石柱或飞出画面就会折返。','点「拍翼」或空格向上抬升，松开后自然下落。',a=>{
    const {g,end,run,status,fig}=surface(a);
    let y=176,vy=0,flight=false,t=0,score=0;
    const gates=Array.from({length:6},(_,i)=>({x:400+i*232,cy:170+Math.sin(i*1.8)*59,passed:false}));
    trigger(a,'拍翼',['Space','ArrowUp'],()=>{flight=true;vy=-194;});
    run(dt=>{
      if(flight){t+=dt;vy+=465*dt;y+=vy*dt;if(y<13||y>347)return end(false,'奶龙离开了航道');}
      hills(g,t*125,true);
      gates.forEach(q=>{
        const x=q.x-t*116;rect(g,x,0,43,q.cy-70,'#497366');rect(g,x,q.cy+70,43,H-q.cy-70,'#497366');
        rect(g,x-4,q.cy-78,51,8,'#e5cb78');rect(g,x-4,q.cy+70,51,8,'#e5cb78');
        if(flight&&x<163&&x+43>137&&(y-11<q.cy-70||y+11>q.cy+70))end(false,'碰到峡谷门了');
        if(!q.passed&&x+43<138){q.passed=true;score++;if(score===6)end(true,'连续穿越六道山门');}
      });
      g.save();g.translate(150,y);g.rotate(clamp(vy/700,-.35,.55));fig('hero',0,0,35);g.restore();
      status(flight?'过门 '+score+' / 6':'点一下拍翼起飞');
    });
  });

  add('lander','月面奶龙着陆器','niulai','把飞船停在黄色平台内。落地时水平速度不超过 25，下降速度不超过 33，燃料有限。','按住点火抵抗重力，左右喷嘴控制横移。方向键左、右、上也可操作。',a=>{
    const {g,end,run,status,fig}=surface(a);steer(a);a.hold('点火 ↑','ArrowUp');
    let x=152,y=70,vx=25,vy=0,fuel=104,active=false;const px=343,pw=147;
    run(dt=>{
      const side=axis(a,'ArrowLeft','ArrowRight'),up=a.keys.has('ArrowUp');
      if(side||up)active=true;
      if(active){const powered=fuel>0;vx+=side*(powered?55:0)*dt;vx*=Math.exp(-.14*dt);
        vy+=(20-(powered&&up?50:0))*dt;fuel=Math.max(0,fuel-dt*(up?4:0)-Math.abs(side)*dt);
        x+=vx*dt;y+=vy*dt;if(x<10||x>590||y<-30)return end(false,'着陆器偏离了月面航线');
        if(y>=296){const good=x>px+12&&x<px+pw-12&&Math.abs(vx)<=25&&Math.abs(vy)<=33;
          return end(good,good?'平稳降落在月台':'着陆未稳：提前刹车并对准黄线');}}
      night(g);rect(g,0,315,W,45,'#6c8181');rect(g,px,308,pw,7,honey);
      for(const edge of [px,px+pw]){line(g,edge,309,edge,278,cream);circle(g,edge,278,4,coral);}
      label(g,'降落区',px+pw/2,332,17,cream);fig('hero',x,y-5,35);
      line(g,x-12,y+8,x-18,y+15,cream,3);line(g,x+12,y+8,x+18,y+15,cream,3);
      if(up&&fuel>0)circle(g,x,y+13,6+Math.random()*2,coral);
      status(active?'水平 '+Math.round(vx)+'　下降 '+Math.round(vy)+'　燃料 '+Math.ceil(fuel):'向右修正航线，接近黄台时点火减速');
    });
  });

  add('orbit','奶龙双轨星环','crisp100','奶龙沿星环公转。切入带星星的轨道收集 7 颗，避开停在另一轨的陨石。','空格或「切换内外轨」换轨，观察前方星星位置。',a=>{
    const {g,end,run,status,fig}=surface(a);const r=[85,137],cx=300,cy=178;
    let track=0,angle=-Math.PI*.5,target=angle+1.3,good=1,score=0,lives=3;
    trigger(a,'切换内外轨',['Space','ArrowUp'],()=>{track=1-track;});
    run(dt=>{
      angle+=dt*(.78+score*.033);
      if(angle>=target){if(track===good)score++;else lives--;if(score===7)return end(true,'七颗轨道星全部入袋');if(!lives)return end(false,'被陨石挡住了星环');
        target+=1.23+Math.random()*.63;good=Math.random()<.5?0:1;}
      night(g);circle(g,cx,cy,35,'#db995b');
      r.forEach(radius=>{g.beginPath();g.arc(cx,cy,radius,0,Math.PI*2);g.strokeStyle='#6d978e';g.lineWidth=3;g.stroke();});
      for(let i=0;i<2;i++){const x=cx+Math.cos(target)*r[i],y=cy+Math.sin(target)*r[i];if(i===good)star(g,x,y,14);else{circle(g,x,y,13,coral);label(g,'×',x,y,17,ink);}}
      const x=cx+Math.cos(angle)*r[track],y=cy+Math.sin(angle)*r[track];fig('hero',x,y,40);
      status('星星 '+score+' / 7　护盾 '+lives+'　当前'+(track?'外轨':'内轨'));
    });
  });

  add('grapple','奶龙吊索渡河','knightCat','在三个吊点间荡过河。向右摆动时松索，飞到下一站黄圈附近再次抓索，最后落上右岸。','空格或「抓索 / 松索」；黄圈亮起时可抓。',a=>{
    const {g,end,run,status,fig}=surface(a);
    const anchors=[120,295,470];let at=0,connected=true,x=76,y=174,vx=0,vy=0,ang=-.43,omega=0,t=0;
    const ay=55,len=132;let hint='';
    const tip=()=>anchors.findIndex((ax,i)=>i>at&&distance(x,y,ax,ay)<=len+39);
    trigger(a,'抓索 / 松索',['Space','ArrowUp'],()=>{
      if(connected){connected=false;vx=Math.cos(ang)*omega*len+52;vy=-Math.sin(ang)*omega*len-63;}
      else{const next=tip();if(next>=0){at=next;connected=true;ang=Math.atan2(x-anchors[at],y-ay);omega=clamp((vx*Math.cos(ang)-vy*Math.sin(ang))/len,-1.9,2);}}
    });
    run(dt=>{
      t+=dt;if(connected){omega+=(-3.3*Math.sin(ang)+.63)*dt;omega*=Math.exp(-.06*dt);ang+=omega*dt;x=anchors[at]+Math.sin(ang)*len;y=ay+Math.cos(ang)*len;}
      else{vy+=270*dt;x+=vx*dt;y+=vy*dt;
        if(x>578&&y<249){x=578;vx=0;}
        if(x>=520&&y>=239&&y<280)return end(true,'奶龙稳稳落到右岸');
        if(y>325||x<0||x>625)return end(false,'落水了，向右摆动时再松索');}
      hills(g,t*9);rect(g,0,285,W,75,'#67aaad');rect(g,0,258,72,27,ink);rect(g,520,251,80,34,ink);rect(g,520,246,80,6,honey);
      line(g,582,246,582,46,bark,5);line(g,582,54,599,64,honey,8);
      for(let yy=75;yy<230;yy+=16)line(g,582,yy,599,yy+13,'#a1b797',2);
      anchors.forEach((ax,i)=>{line(g,ax,0,ax,ay,'#627f6d',4);circle(g,ax,ay,12,i===tip()&&!connected?honey:cream);circle(g,ax,ay,4,bark);});
      if(connected)line(g,anchors[at],ay,x,y,ink,4);fig('hero',x,y,38);
      hint=connected?'第 '+(at+1)+' 根索 · '+(omega>.3?'正在向右摆':'等待摆向右方'):tip()>=0?'现在可抓下一根索':'空中 · 靠近下一根再抓';
      status(hint);
    });
  });

  add('dashlane','奶龙三道超车','grassCow','变道超越十辆梗怪车。连续刹车会损失路程，留意前车的横向位置。','点左右箭头换道，空格或「刹车」可短暂降低车流速度。',a=>{
    const {g,end,run,status,fig}=surface(a);let lane=1,sx=300,dist=0,passed=0,brake=0,cd=0;
    trigger(a,'← 换道',['ArrowLeft'],()=>lane=Math.max(0,lane-1));trigger(a,'刹车',['Space'],()=>{if(cd<=0){brake=.8;cd=2;}});
    trigger(a,'换道 →',['ArrowRight'],()=>lane=Math.min(2,lane+1));
    const roadX=[192,300,408], cars=Array.from({length:10},(_,i)=>({lane:Math.floor(Math.random()*3),z:-125-i*125,passed:false}));
    run(dt=>{
      brake-=dt;cd-=dt;dist+=(brake>0?50:115+passed*4)*dt;sx+=(roadX[lane]-sx)*Math.min(1,dt*13);
      rect(g,0,0,W,H,'#9bb58b');rect(g,133,0,334,H,ink);for(let l=0;l<2;l++)for(let i=-1;i<9;i++)rect(g,245+l*108,((dist*.8)%48)+i*48,3,25,'#c4c8a6');
      cars.forEach((c,i)=>{const y=c.z+dist;if(y>-50&&y<H+40){rect(g,roadX[c.lane]-19,y-20,38,42,'#d88a63');fig(i%2?'niulai':'grassCow',roadX[c.lane],y,36);}if(Math.abs(y-279)<31&&Math.abs(roadX[c.lane]-sx)<32)end(false,'前车封住了这条道');
        if(y>323&&!c.passed){c.passed=true;passed++;if(passed===10)end(true,'十辆梗怪车已被甩在身后');}});
      rect(g,sx-21,262,42,44,honey);fig('hero',sx,277,44);status('超车 '+passed+' / 10　刹车'+(cd>0?'冷却 '+Math.ceil(cd)+' 秒':'就绪'));
    });
  });

  add('fishing','奶龙水库拉锯','banana','等鱼咬钩才收线，把距离拉到零。张力超过红线会断线，完全松弛也会脱钩。钓上两条过关。','按住空格或「收线」，松开即可放线降张力。',a=>{
    const {g,end,run,status,fig}=surface(a);a.hold('按住收线','Space');
    let count=0,lives=3,t=0,wait=2.1,hooked=false,tension=.38,away=1,early=false;
    function next(){hooked=false;wait=rand(1.4,3);early=false;tension=.38;away=1;}
    run(dt=>{
      t+=dt;const pull=a.keys.has('Space');
      if(!hooked){wait-=dt;if(wait<=0){hooked=true;}else if(pull&&!early){wait+=.85;early=true;}if(!pull)early=false;}
      else{const surge=Math.max(0,Math.sin(t*2.1+count));tension+=((pull?.30:-.24)+surge*.19)*dt;
        away=clamp(away+(pull?-.24:.053)*dt,0,1);
        if(tension>=1||tension<=0){if(--lives===0)return end(false,'鱼逃走了，注意线的张力');next();}
        else if(away<=0){if(++count===2)return end(true,'两条鱼顺利上岸');next();}}
      rect(g,0,0,W,H,'#d7e6c7');rect(g,0,143,W,217,'#88b9c2');rect(g,0,162,176,17,bark);fig('hero',96,134,65);
      line(g,121,151,184,65,ink,5);const bx=205+away*220,by=145+Math.sin(t*4)*3;
      line(g,184,65,bx,by,ink,1.5);circle(g,bx,by,hooked?9:5,hooked?coral:cream);
      if(hooked){g.save();g.translate(bx,by+30);g.scale(1.8,.8);circle(g,0,0,10,'#305a65');g.restore();}
      rect(g,155,296,290,17,ink);rect(g,157,298,286*clamp(tension,0,1),13,tension>.77?coral:honey);label(g,'张 力',300,332,16,ink);
      status('上岸 '+count+'/2　备用线 '+lives+'　'+(hooked?(tension>.75?'张力高，快松线':'咬钩！收线，距离 '+Math.ceil(away*100)+'%'):'等待咬钩，先松手'));
    });
  });

  add('whack','奶龙九洞巡田','dog','洞口会冒出刀盾狗或金色星牌。三十秒内敲中八只刀盾狗，误碰星牌倒扣一分。','点画面中的洞口，或用键盘数字 1–9 对应从左到右、从上到下的九个洞。',a=>{
    const {g,canvas,end,run,status,fig}=surface(a);
    let remaining=30,beat=0,target=-1,decoy=-1,score=0,flash=-1,feedback=0,pending=-1;
    const holes=Array.from({length:9},(_,i)=>[168+(i%3)*126,89+Math.floor(i/3)*95]);
    canvas.addEventListener('pointerdown',e=>{
      const box=canvas.getBoundingClientRect(),x=(e.clientX-box.left)*W/box.width,y=(e.clientY-box.top)*H/box.height;
      pending=holes.findIndex(([hx,hy])=>Math.abs(x-hx)<55&&Math.abs(y-hy)<44);
    });
    a.onKey(e=>{const match=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);if(match&&!e.repeat)pending=Number(match[1])-1;});
    run(dt=>{
      remaining-=dt;beat-=dt;feedback-=dt;
      if(remaining<=0)return end(false,'时间到，抓住 '+score+' 只刀盾狗');
      if(beat<=0){target=Math.floor(Math.random()*9);decoy=(target+1+Math.floor(Math.random()*8))%9;beat=1.35;}
      if(pending>=0){
        flash=pending;feedback=.28;
        if(pending===target){target=-1;if(++score===8)return end(true,'八只刀盾狗都被赶出了田埂');}
        else if(pending===decoy){decoy=-1;score=Math.max(0,score-1);}
        pending=-1;
      }
      hills(g,0);fig('hero',45,310,63);
      for(let i=0;i<holes.length;i++){
        const [x,y]=holes[i];g.save();g.translate(x,y+17);g.scale(1,.35);circle(g,0,0,44,ink);g.restore();
        if(i===target){circle(g,x,y-2,32,'#e7b790');fig('dog',x,y-4,59);}
        if(i===decoy)star(g,x,y-4,23);
        if(i===flash&&feedback>0)label(g,'✦',x+29,y-25,27,coral);
        label(g,String(i+1),x,y+34,13,cream);
      }
      status('抓到 '+score+' / 8　倒计时 '+Math.ceil(remaining)+' 秒');
    });
  });

  add('walljump','奶龙反蹬钟楼','knightCat','在两侧墙之间反蹬十次。每次起跳都会升高一层，避开横穿塔井的骑士小猫，护盾有三格。','空格或「反蹬」跳到对面。贴墙时能等待，等小猫飞过再跳。',a=>{
    const {g,end,run,status,fig}=surface(a);
    let side=0,jumps=0,flight=-1,t=0,lives=3,hit=false;
    trigger(a,'反蹬',['Space','ArrowUp'],()=>{if(flight<0){flight=0;hit=false;}});
    run(dt=>{
      t+=dt;let u=0;
      if(flight>=0){flight+=dt;u=Math.min(1,flight/.76);}
      const from=side?455:145,to=600-from,x=from+(to-from)*u;
      const y=223-83*Math.sin(Math.PI*u);
      const foeX=300+137*Math.sin(t*2.48+jumps*.72);
      if(flight>=0&&jumps%3!==0&&!hit&&Math.abs(x-foeX)<31&&Math.abs(y-148)<29){
        hit=true;if(--lives===0)return end(false,'奶龙的护盾耗尽了');
      }
      rect(g,0,0,W,H,'#d5dfce');circle(g,300,78,48,'#f4e5ab');
      for(const left of [0,480]){
        rect(g,left,0,120,H,'#667977');for(let i=-1;i<8;i++){const yy=i*57+(jumps*52+u*52)%57;line(g,left,yy,left+120,yy,'#9caca0',3);line(g,left+(i%2?36:83),yy,left+(i%2?36:83),yy+57,'#9caca0',3);}
      }
      if(jumps%3!==0){line(g,160,148,440,148,'#bcc5a6',1);fig('knightCat',foeX,148,44);}
      fig('hero',x,y,45);if(hit&&flight>=0)circle(g,x+18,y-18,5,coral);
      status('高度 '+jumps+' / 10 层　护盾 '+lives+(flight<0?'　贴墙待跳':'　空中'));
      if(flight>=0&&u===1){side=1-side;flight=-1;if(++jumps===10)end(true,'奶龙登上钟楼屋顶');}
    });
  });

  add('boomerang','奶龙回旋拾星','crisp100','回旋镖沿弧线飞出去再折返，来回都能捞星。只有回到底线时接住回旋镖，捞到的星才算入袋。十镖内收集六颗。','左右移动选择出手位置，空格或「掷镖」投出。看准弧线末端移动接镖。',a=>{
    const {g,end,run,status,fig}=surface(a);steer(a);
    let x=285,start=0,hand=1,fly=-1,score=0,throws=0,bag=0,t=0;
    const stars=Array.from({length:6},(_,i)=>({x:96+i*77,y:i%2?158:111,got:false,held:false}));
    trigger(a,'掷镖',['Space'],()=>{if(fly<0&&throws<10){throws++;bag=0;start=x;hand=x>300?-1:1;fly=0;}});
    run(dt=>{
      t+=dt;x=clamp(x+axis(a,'ArrowLeft','ArrowRight')*270*dt,30,570);hills(g,t*6,true);
      const reach=102;
      function point(u){return [start+hand*(Math.sin(Math.PI*u*2)*53+reach*u),287-Math.sin(Math.PI*u)*198];}
      if(fly>=0){
        fly+=dt/1.65;const [bx,by]=point(Math.min(1,fly));
        for(const s of stars)if(!s.got&&!s.held&&distance(bx,by,s.x,s.y)<26){s.held=true;bag++;}
        g.beginPath();for(let j=0;j<=28;j++){const [px,py]=point(j/28);if(j===0)g.moveTo(px,py);else g.lineTo(px,py);}g.strokeStyle='#bad3bb';g.lineWidth=2;g.stroke();
        g.save();g.translate(bx,by);g.rotate(t*14);line(g,-14,-7,0,5,bark,7);line(g,0,5,13,-6,honey,7);g.restore();
        if(fly>=1){
          const caught=Math.abs(bx-x)<46;
          for(const s of stars)if(s.held){s.got=caught;s.held=false;}
          if(caught)score+=bag;bag=0;fly=-1;
          if(score===6)return end(true,'六颗星随回旋镖回到奶龙手中');
          if(throws>=10)return end(false,'十次投掷用完，收回 '+score+' 颗星');
        }
      }
      for(const s of stars)if(!s.got&&!s.held)star(g,s.x,s.y,13);
      rect(g,0,316,W,44,'#7ba17e');fig('hero',x,293,50);
      status('入袋 '+score+' / 6　已用 '+throws+' / 10 镖'+(fly>=0?'　镖上 '+bag+' 颗':'　选择投掷位置'));
    });
  });

  add('ghostmaze','奶龙点灯迷宫','penguin','点亮十盏迷宫灯。咕咕嘎嘎沿通道追逐奶龙，大星灯可以让追兵停下三秒。被抓三次则结束。','点方向箭头或用键盘方向键选择行进方向。进入岔路前可以提前转向。',a=>{
    const {g,end,run,status,fig}=surface(a), map=[
      '###############','#.....#.......#','#.###.#.###.#.#','#...#...#...#.#','###.###.#.#.#.#','#.......#.#...#','#.#####.#.###.#','#.............#','###############'
    ], tile=34,ox=45,oy=25,valid=(x,y)=>map[y]?.[x]==='.';
    const vectors=[[1,0],[-1,0],[0,1],[0,-1]],lamps=[[3,1],[5,3],[3,5],[1,7],[5,7],[7,1],[9,1],[11,3],[13,5],[9,7]];
    let px=1,py=1,hx=13,hy=7,dx=0,dy=0,sel=[0,0],pt=0,ht=0,stun=0,lives=3,score=0,go=false;
    directions(a,(u,v)=>{sel=[u,v];go=true;});
    function chase(){
      const queue=[[hx,hy,null]],seen=new Set([hx+','+hy]);
      for(let i=0;i<queue.length;i++){const [x,y,start]=queue[i];if(x===px&&y===py){if(start)[hx,hy]=start;return;}
        for(const [u,v] of vectors){const X=x+u,Y=y+v,k=X+','+Y;if(valid(X,Y)&&!seen.has(k)){seen.add(k);queue.push([X,Y,start||[X,Y]]);}}}
    }
    run(dt=>{
      if(go){
        pt+=dt;ht+=dt;stun=Math.max(0,stun-dt);
        if(pt>.19){pt=0;if(valid(px+sel[0],py+sel[1]))[dx,dy]=sel;if(valid(px+dx,py+dy)){px+=dx;py+=dy;}
          const i=lamps.findIndex(l=>l&&l[0]===px&&l[1]===py);if(i>=0){lamps[i]=null;if(i===3||i===6)stun=3;if(++score===10)return end(true,'十盏迷宫灯全部亮起');}}
        if(ht>.60){ht=0;if(stun<=0)chase();}
        if(px===hx&&py===hy&&stun<=0){if(--lives===0)return end(false,'咕咕嘎嘎追上了奶龙');px=1;py=1;hx=13;hy=7;dx=dy=0;sel=[0,0];stun=2;go=false;}
      }
      rect(g,0,0,W,H,ink);
      for(let y=0;y<map.length;y++)for(let x=0;x<15;x++)rect(g,ox+x*tile,oy+y*tile,tile-1,tile-1,valid(x,y)?'#b8cbae':'#466458');
      for(let i=0;i<lamps.length;i++){if(!lamps[i])continue;const [x,y]=lamps[i];star(g,ox+(x+.5)*tile,oy+(y+.5)*tile,i===3||i===6?13:7);}
      fig('hero',ox+(px+.5)*tile,oy+(py+.5)*tile,32);fig('penguin',ox+(hx+.5)*tile,oy+(hy+.5)*tile,31);
      status('点灯 '+score+' / 10　护盾 '+lives+(stun>0?'　追兵停步 '+Math.ceil(stun)+' 秒':''));
    });
  });

  add('asteroid','奶龙碎星航线','niulai','飞船有惯性，穿过画面边缘会从对侧返回。把三颗大陨石及分裂出的六颗小陨石全部击碎。','左右转向，上键加速，按住空格发射星弹；也可按住下方对应按钮。',a=>{
    const {g,end,run,status,fig}=surface(a);steer(a);a.hold('推进 ↑','ArrowUp');a.hold('发射','Space');
    const wrap=(p,size)=>(p%size+size)%size;
    const near=(x,y,X,Y)=>{
      const dx=Math.abs(x-X),dy=Math.abs(y-Y);return Math.hypot(Math.min(dx,W-dx),Math.min(dy,H-dy));
    };
    const rocks=[[95,87,14,10],[504,90,-15,7],[472,280,-8,-15]].map(([x,y,vx,vy],i)=>({x,y,vx,vy,r:26,seed:i+.25}));
    const shots=[];let x=300,y=180,vx=0,vy=0,angle=-Math.PI/2,cd=0,guard=2,lives=3,score=0,t=0;
    run(dt=>{
      t+=dt;cd-=dt;guard-=dt;angle+=axis(a,'ArrowLeft','ArrowRight')*dt*3.6;
      const forward=a.keys.has('ArrowUp'),cx=Math.cos(angle),sy=Math.sin(angle);
      if(forward){vx+=115*cx*dt;vy+=115*sy*dt;}vx*=Math.exp(-.3*dt);vy*=Math.exp(-.3*dt);
      const speed=Math.hypot(vx,vy);if(speed>170){vx*=170/speed;vy*=170/speed;}
      x=wrap(x+vx*dt,W);y=wrap(y+vy*dt,H);
      if(a.keys.has('Space')&&cd<=0){shots.push({x:wrap(x+cx*21,W),y:wrap(y+sy*21,H),vx:vx+cx*285,vy:vy+sy*285,ttl:1.6});cd=.18;}
      night(g);
      for(const rock of rocks){rock.x=wrap(rock.x+rock.vx*dt,W);rock.y=wrap(rock.y+rock.vy*dt,H);}
      for(let i=shots.length-1;i>=0;i--){const b=shots[i];b.ttl-=dt;b.x=wrap(b.x+b.vx*dt,W);b.y=wrap(b.y+b.vy*dt,H);
        const hit=rocks.findIndex(r=>near(b.x,b.y,r.x,r.y)<r.r+3);
        if(hit>=0){const [rock]=rocks.splice(hit,1);if(rock.r>20){for(const k of [-1,1])rocks.push({x:rock.x,y:rock.y,vx:rock.vx+k*29,vy:rock.vy+k*19,r:14,seed:rock.seed+k*.35});}shots.splice(i,1);if(++score===9)return end(true,'碎星航道已经清空');}
        else if(b.ttl<=0)shots.splice(i,1);else circle(g,b.x,b.y,3,honey);
      }
      for(const r of rocks){
        g.beginPath();for(let j=0;j<10;j++){const s=j*Math.PI/5+t*.18+r.seed,rr=r.r*(.82+.18*Math.cos(j*5+r.seed));const X=r.x+rr*Math.cos(s),Y=r.y+rr*Math.sin(s);if(j===0)g.moveTo(X,Y);else g.lineTo(X,Y);}g.closePath();g.fillStyle='#ab8d72';g.strokeStyle='#e7cb91';g.lineWidth=2;g.fill();g.stroke();
        if(guard<=0&&near(x,y,r.x,r.y)<r.r+9){if(--lives===0)return end(false,'飞船护盾耗尽');guard=2.2;x=300;y=180;vx=vy=0;}
      }
      g.save();g.translate(x,y);g.rotate(angle);g.beginPath();g.moveTo(22,0);g.lineTo(-14,-13);g.lineTo(-9,0);g.lineTo(-14,13);g.closePath();g.fillStyle=cream;g.fill();
      if(forward)circle(g,-16,0,5,coral);g.restore();fig('hero',x,y,23);
      if(guard>0){g.beginPath();g.arc(x,y,24,0,Math.PI*2);g.strokeStyle='#a4dfd3';g.stroke();}
      status('击碎 '+score+' / 9　护盾 '+lives);
    });
  });

  add('dive','奶龙氧气潜航','grassCow','往海底捡宝，再游回水面存入船舱。一次只能带一件。避开巡逻的草地牛，氧气耗尽前运回三件宝。','按住四个方向键或下方方向按钮游动。靠近宝物自动拾取，到水面自动卸货补氧。',a=>{
    const {g,end,run,status,fig}=surface(a);steer(a);a.hold('↑ 上浮','ArrowUp');a.hold('↓ 下潜','ArrowDown');
    let x=110,y=65,t=0,oxygen=100,carry=-1,stock=0,invul=0;
    const loot=[[110,295],[300,259],[475,301]].map(([X,Y])=>({x:X,y:Y,taken:false}));
    run(dt=>{
      t+=dt;invul-=dt;let dx=axis(a,'ArrowLeft','ArrowRight'),dy=axis(a,'ArrowUp','ArrowDown'),speed=carry>=0?104:136;
      if(dx&&dy){dx*=.707;dy*=.707;}x=clamp(x+speed*dx*dt,15,585);y=clamp(y+speed*dy*dt,46,321);
      const ocean=58;if(y<=ocean+4){oxygen=Math.min(100,oxygen+dt*33);if(carry>=0){carry=-1;if(++stock===3)return end(true,'三件海底宝物全部回舱');}}
      else oxygen-=dt*(5+y/155);
      if(oxygen<=0)return end(false,'氧气已耗尽，记得及时上浮');
      const cx=300+225*Math.sin(t*.7),cy=164+32*Math.sin(t*1.3);
      if(invul<=0&&distance(x,y,cx,cy)<34){oxygen=Math.max(0,oxygen-19);invul=1.8;}
      for(let i=0;i<loot.length;i++){const s=loot[i];if(carry<0&&!s.taken&&distance(x,y,s.x,s.y)<24){s.taken=true;carry=i;}}
      rect(g,0,0,W,H,'#dceadb');rect(g,0,ocean,W,120,'#89c1be');rect(g,0,176,W,174,'#5596a1');rect(g,0,328,W,32,'#cab47f');
      for(let i=0;i<23;i++)circle(g,(i*113+17)%W,75+((i*73-t*13)%245+245)%245,2+i%3,'#a9d1c5');
      for(const s of loot)if(!s.taken)star(g,s.x,s.y,15);fig('grassCow',cx,cy,44);fig('hero',x,y,39);
      if(carry>=0)star(g,x+16,y+9,7);
      rect(g,16,14,133,12,ink);rect(g,18,16,129*clamp(oxygen/100,0,1),8,oxygen<25?coral:honey);
      label(g,'水面补给',530,31,16,ink);
      status('已回舱 '+stock+' / 3　氧气 '+Math.ceil(oxygen)+'%　'+(carry>=0?'正在携宝，请上浮':'可下潜寻宝'));
    });
  });
})();
