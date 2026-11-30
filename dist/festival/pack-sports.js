(() => {
  'use strict';
  const ink='#193e38', paper='#fff3cf', mint='#a9cb9e', turf='#4b8e72', orange='#dd7046', gold='#f4c850', blue='#7bb9bb';
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  const rad=deg=>deg*Math.PI/180;
  const rnd=(a,b)=>a+(b-a)*Math.random();
  const choice=arr=>arr[Math.floor(Math.random()*arr.length)];
  function circle(g,x,y,r,fill,outline=null,w=2) {
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);
    if(fill){g.fillStyle=fill;g.fill()} if(outline){g.lineWidth=w;g.strokeStyle=outline;g.stroke()}
  }
  function line(g,x,y,tx,ty,c=ink,w=2){
    g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  function word(g,text,x,y,size=15,color=ink,align='left'){
    g.font='700 '+size+'px system-ui,sans-serif';g.fillStyle=color;g.textAlign=align;g.fillText(String(text),x,y);
  }
  function panel(g,base,accent){
    g.fillStyle=base;g.fillRect(0,0,600,360);
    g.save();g.globalAlpha=.12;
    for(let i=-360;i<600;i+=32)line(g,i,360,i+360,0,accent,1);
    g.restore();
  }
  function rect(g,x,y,w,h,fill,stroke){
    g.fillStyle=fill;g.fillRect(x,y,w,h);if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.strokeRect(x,y,w,h)}
  }
  function gauge(g,x,y,w,v,label,highlight=gold){
    rect(g,x,y,w,11,'#183f3b');rect(g,x+2,y+2,(w-4)*clamp(v,0,1),7,highlight);
    word(g,label,x+w+7,y+11,15,paper);
  }
  function sprite(a,g,key,x,y,w,h){a.art(g,key,x-w/2,y-h/2,w,h)}
  function held(a,...codes){return codes.some(k=>a.keys.has(k))}
  function point(canvas,e){
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*600/r.width,y:(e.clientY-r.top)*360/r.height};
  }
  function lawn(g){
    panel(g,turf,mint);for(let x=17;x<584;x+=115)rect(g,x,18,58,324,'rgba(207,233,186,.07)');
  }
  function attach(a){
    const {canvas,ctx:g}=a.canvas(600,360);
    let stopped=false,time=0,lastText='';
    const bindings=new Map();
    a.onKey(e=>{const fn=bindings.get(e.code);if(fn&&!stopped&&!e.repeat){e.preventDefault?.();fn()}});
    return {
      g,canvas,get time(){return time},
      say(msg){if(lastText!==msg){lastText=msg;a.status(msg)}},
      tap(label,code,fn){const run=()=>{if(!stopped)fn()};a.button(label,run);if(code)bindings.set(code,run)},
      hold(label,code){a.hold(label,code)},
      pointer(fn){canvas.addEventListener('pointerdown',e=>{if(!stopped&&!canvas.closest?.('[inert]'))fn(point(canvas,e))})},
      track(fn){canvas.addEventListener('pointermove',e=>{if(!stopped&&!canvas.closest?.('[inert]'))fn(point(canvas,e),e)})},
      end(win,msg){if(!stopped){stopped=true;a.finish(win,msg)}},
      loop(update,draw){draw();a.frame(dt=>{if(stopped)return;dt=Math.min(.07,dt);time+=dt;update(dt);draw()})}
    };
  }
  function game(id,name,type,foe,rule,controls,create){registerGame({id,name,type,foe,rule,controls,create})}
  function guide(g,x,y,angle,length=80){
    g.save();g.setLineDash([4,6]);line(g,x,y,x+Math.cos(angle)*length,y+Math.sin(angle)*length,paper,2);g.restore();
  }
  function steerAngle(s,a,get,set,lo=-180,hi=180){
    return dt=>{
      const d=Number(held(a,'ArrowRight','KeyD'))-Number(held(a,'ArrowLeft','KeyA'));
      if(!d)return;let n=get()+d*62*dt;if(hi-lo>=360)n=(n+540)%360-180;set(clamp(n,lo,hi));
    };
  }
  function turnButtons(s){s.hold('左调方向','ArrowLeft');s.hold('右调方向','ArrowRight')}
  // Ball/rail collision for the miniature golf and billiard tables.
  function bounceBounds(b,box,loss=1){
    const faces=[];
    for(const [key,velocity,low,high,minus,plus] of [['x','vx',box.l,box.r,'左','右'],['y','vy',box.t,box.b,'上','下']]){
      if(b[key]<low+b.r){b[key]=low+b.r;if(b[velocity]<0){b[velocity]*=-loss;faces.push(minus)}}
      if(b[key]>high-b.r){b[key]=high-b.r;if(b[velocity]>0){b[velocity]*=-loss;faces.push(plus)}}
    }
    return faces;
  }
  function stepBall(b,dt,drag){b.x+=b.vx*dt;b.y+=b.vy*dt;const f=Math.exp(-drag*dt);b.vx*=f;b.vy*=f}
  function bounceBlock(b,o){
    const px=clamp(b.x,o.x,o.x+o.w),py=clamp(b.y,o.y,o.y+o.h);
    let dx=b.x-px,dy=b.y-py,d=Math.hypot(dx,dy);if(d>=b.r)return;
    if(d<.001){const edges=[[b.x-o.x,-1,0],[o.x+o.w-b.x,1,0],[b.y-o.y,0,-1],[o.y+o.h-b.y,0,1]].sort((u,v)=>u[0]-v[0]);dx=edges[0][1];dy=edges[0][2];d=1}
    const nx=dx/d,ny=dy/d,k=b.vx*nx+b.vy*ny;
    b.x+=(b.r-d)*nx;b.y+=(b.r-d)*ny;if(k<0){b.vx-=1.85*k*nx;b.vy-=1.85*k*ny}
  }
  function collide(b,c,restitution=1){
    const dx=c.x-b.x,dy=c.y-b.y,d=Math.max(.001,Math.hypot(dx,dy)),reach=b.r+c.r;
    if(d>=reach)return false;
    const nx=dx/d,ny=dy/d,overlap=(reach-d)/2;
    b.x-=nx*overlap;b.y-=ny*overlap;c.x+=nx*overlap;c.y+=ny*overlap;
    const rv=(b.vx-c.vx)*nx+(b.vy-c.vy)*ny;
    if(rv<=0)return false;
    const impulse=rv*(1+restitution)/2;b.vx-=nx*impulse;b.vy-=ny*impulse;c.vx+=nx*impulse;c.vy+=ny*impulse;return true;
  }
  game('airhockey','草地牛气垫球','versus','grassCow','移动奶龙的球锤，把冰球打进右侧缺口；先得 3 分获胜。','拖动己方半场或按四个方向键移动球锤。',a=>{
    const s=attach(a),g=s.g,hero={x:110,y:178},foe={x:483,y:170};
    const puck={x:300,y:182,vx:-155,vy:33,r:9};let cursor=null,me=0,cpu=0,serve=.65,round=0,idle=0;
    function reset(dir){Object.assign(puck,{x:300,y:180,vx:dir*155,vy:rnd(-47,47)});serve=.65;idle=0;round++}
    for(const [label,key] of [['←','ArrowLeft'],['↑','ArrowUp'],['↓','ArrowDown'],['→','ArrowRight']])s.hold(label,key);
    function drag(p){cursor={x:clamp(p.x,48,288),y:clamp(p.y,46,314)}}
    s.pointer(drag);s.track((p,e)=>{if(e.buttons)drag(p)});
    function move(h,dx,dy,dt,speed){
      const d=Math.hypot(dx,dy),k=d?Math.min(d,speed*dt)/d:0;const ox=h.x,oy=h.y;h.x+=dx*k;h.y+=dy*k;
      const sep=dist(h,puck);if(sep>=31||serve>0)return;
      const nx=sep?(puck.x-h.x)/sep:1,ny=sep?(puck.y-h.y)/sep:0;
      puck.x=h.x+nx*31;puck.y=h.y+ny*31;
      const v=((h.x-ox)/Math.max(dt,.001)-puck.vx)*nx+((h.y-oy)/Math.max(dt,.001)-puck.vy)*ny;
      if(v>0){const push=Math.min(650,Math.max(145,v*1.58));puck.vx+=nx*push;puck.vy+=ny*push}
    }
    s.loop(dt=>{
      s.say('奶龙 '+me+' ︰ '+cpu+' 草地牛　｜　右侧黄线是球门');
      let dx=Number(held(a,'ArrowRight','KeyD'))-Number(held(a,'ArrowLeft','KeyA')),dy=Number(held(a,'ArrowDown','KeyS'))-Number(held(a,'ArrowUp','KeyW'));
      if(dx||dy){cursor=null;move(hero,clamp(hero.x+dx*200,44,287)-hero.x,clamp(hero.y+dy*200,42,318)-hero.y,dt,350)}
      else if(cursor)move(hero,cursor.x-hero.x,cursor.y-hero.y,dt,850);
      const chase=puck.x>335,fx=chase?clamp(puck.x+8,321,555):485,fy=chase?puck.y:180+Math.sin(s.time)*22;
      move(foe,fx-foe.x,clamp(fy,42,318)-foe.y,dt,chase?130:95);
      if(serve>0){serve-=dt;return}
      stepBall(puck,dt,.035);let v=Math.hypot(puck.vx,puck.vy);
      if(v>570){puck.vx*=570/v;puck.vy*=570/v}
      if(v<58)idle+=dt;else idle=0;if(idle>2.2){reset(round%2?1:-1);return}
      const goal=puck.y>125&&puck.y<235;
      bounceBounds(puck,{l:goal?-80:22,r:goal?680:578,t:20,b:340},.97);
      if(puck.x<3||puck.x>597){
        if(puck.x<3)cpu++;else me++;
        if(me===3||cpu===3)s.end(me===3,'终场比分 '+me+' ︰ '+cpu);else reset(puck.x<3?-1:1);
      }
    },()=>{
      panel(g,'#c8e2cb',ink);g.strokeStyle=turf;g.lineWidth=4;g.strokeRect(22,20,556,320);
      line(g,300,20,300,340,'#7ba993');circle(g,300,180,57,null,'#7ba993');line(g,21,125,21,235,orange,7);line(g,578,125,578,235,gold,7);
      circle(g,hero.x,hero.y,23,gold,ink);sprite(a,g,'hero',hero.x,hero.y,28,38);
      circle(g,foe.x,foe.y,23,orange,ink);sprite(a,g,'grassCow',foe.x,foe.y,29,31);
      circle(g,puck.x,puck.y,9,ink,paper);word(g,me+'   :   '+cpu,300,51,23,ink,'center');
    });
  });
  game('minigolf','奶龙口袋高尔夫','action','crisp100','每洞最多六杆，避开木挡板，把球送进两座旗洞。慢球更容易进洞。','点击场地瞄准，或按左右键转向。力度来回变化，点击挥杆或空格击球。',a=>{
    const s=attach(a),g=s.g,table={l:24,r:576,t:38,b:332};
    const holes=[{x:465,y:120,ob:[{x:248,y:161,w:30,h:118}]},{x:496,y:219,ob:[{x:200,y:40,w:28,h:120},{x:352,y:203,w:27,h:120}]}];
    const b={x:88,y:215,r:8,vx:0,vy:0};let hole=0,strokes=0,total=0,aim=-16,moving=false;
    const power=()=>.2+.8*(.5+.5*Math.sin(s.time*2.5));const turn=steerAngle(s,a,()=>aim,v=>aim=v);
    turnButtons(s);s.pointer(p=>{if(!moving)aim=Math.atan2(p.y-b.y,p.x-b.x)*180/Math.PI});
    s.tap('挥杆','Space',()=>{if(moving)return;const force=100+420*power();b.vx=Math.cos(rad(aim))*force;b.vy=Math.sin(rad(aim))*force;strokes++;total++;moving=true});
    s.loop(dt=>{
      const h=holes[hole];if(!moving)turn(dt);
      else{stepBall(b,dt,1.35);bounceBounds(b,table,.8);h.ob.forEach(o=>bounceBlock(b,o));
        const speed=Math.hypot(b.vx,b.vy);if(dist(b,h)<18&&speed<310){
          if(hole===1){s.end(true,'两洞完成，共 '+total+' 杆');return}
          hole++;strokes=0;aim=-5;Object.assign(b,{x:80,y:220,vx:0,vy:0});moving=false;
        }else if(speed<10){moving=false;b.vx=b.vy=0;if(strokes>=6)s.end(false,'六杆用尽，换个角度走球。')}
      }
      s.say('第 '+(hole+1)+'/2 洞　｜　剩余 '+(6-strokes)+' 杆　｜　'+(moving?'球在滚动':'调整方向，观察力度'));
    },()=>{
      lawn(g);g.strokeStyle=paper;g.lineWidth=4;g.strokeRect(24,38,552,294);
      const h=holes[hole];for(const o of h.ob)rect(g,o.x,o.y,o.w,o.h,'#916847',paper);
      circle(g,h.x,h.y,13,ink);line(g,h.x,h.y,h.x,h.y-43,paper);rect(g,h.x,h.y-42,25,14,orange);
      if(!moving)guide(g,b.x,b.y,rad(aim),100);circle(g,b.x,b.y,b.r,paper,ink);
      sprite(a,g,'hero',67,71,27,43);gauge(g,330,14,140,power(),'力度');
    });
  });
  game('billiards','刀盾狗反库台球','action','dog','白球先碰库边再撞黄球。连续通过一库和两库两关，每关可试五次。','点桌面或用左右键瞄准，点击出杆或按空格；白色虚线显示第一段方向。',a=>{
    const s=attach(a),g=s.g,t={l:32,r:568,t:46,b:325};
    let cue={x:126,y:230,vx:0,vy:0,r:11},target={x:436,y:196,r:15},level=1,tries=0,rails=0,aim=-47,rolling=false,clock=0,note='';
    const turn=steerAngle(s,a,()=>aim,v=>aim=v);turnButtons(s);s.pointer(p=>{if(!rolling)aim=Math.atan2(p.y-cue.y,p.x-cue.x)*180/Math.PI});
    s.tap('出杆','Space',()=>{if(rolling)return;Object.assign(cue,{vx:560*Math.cos(rad(aim)),vy:560*Math.sin(rad(aim))});rolling=true;rails=0;clock=0;tries++;note=''});
    function setup(){rolling=false;Object.assign(cue,{x:126,y:230,vx:0,vy:0})}
    s.loop(dt=>{
      if(!rolling)turn(dt);else{clock+=dt;for(let i=0;i<3&&rolling;i++){
        stepBall(cue,dt/3,.22);rails+=bounceBounds(cue,t).length;
        if(dist(cue,target)<cue.r+target.r){if(rails>=level){if(level===2){s.end(true,'完成两库传球！');return}level++;tries=0;target={x:434,y:173,r:17};note='一库完成';}
          else note='碰球太早，先碰库边';setup();}
      }
      if(rolling&&(clock>3.6||rails>level+4)){note='偏出黄球';setup()}
      if(!rolling&&tries>=5)s.end(false,'五杆结束，试试镜像瞄准。')}
      s.say('要求至少 '+level+' 库　｜　本杆碰库 '+rails+'　｜　余 '+(5-tries)+' 杆 '+note);
    },()=>{
      panel(g,'#284d42',ink);rect(g,20,34,560,303,'#aa7950');rect(g,32,46,536,279,'#317d69');
      for(let i=0;i<8;i++)circle(g,59+i*68,39,2.5,paper);circle(g,target.x,target.y,target.r,gold,ink);
      circle(g,target.x,target.y,target.r-6,null,paper);if(!rolling)guide(g,cue.x,cue.y,rad(aim),115);circle(g,cue.x,cue.y,11,paper,ink);
      word(g,level+' 库球台',34,24,16,paper);sprite(a,g,'hero',548,17,21,31);
    });
  });
  game('bowling','奶龙全倒球道','action','niulai','两次投球合计击倒七瓶。调整投球位置，斜打前排更容易带倒后排。','左右键移动出手点，点球道选球路，空格投球。',a=>{
    const s=attach(a),g=s.g,pins=[];let x=288,aim=0,throws=0,ball=null,clock=0;
    for(let row=0;row<4;row++)for(let col=0;col<=row;col++){
      const px=300+(col-row/2)*25,py=126-row*21;
      pins.push({x:px,y:py,ox:px,oy:py,r:11,vx:0,vy:0,down:false,out:false});
    }
    turnButtons(s);s.pointer(p=>{if(!ball){if(p.y>240)x=clamp(p.x,204,396);else aim=clamp(Math.atan2(p.x-x,302-p.y),-.44,.44)}});
    s.tap('投球','Space',()=>{if(ball)return;throws++;clock=0;ball={x,y:302,r:16,vx:480*Math.sin(aim),vy:-480*Math.cos(aim)}});
    s.loop(dt=>{
      if(!ball)x=clamp(x+(Number(held(a,'ArrowRight'))-Number(held(a,'ArrowLeft')))*dt*113,203,397);
      else{
        clock+=dt;
        for(let j=0;j<3;j++){
          const h=dt/3;stepBall(ball,h,.08);
          for(let k=0;k<pins.length;k++){
            const p=pins[k];if(p.out)continue;
            if(collide(ball,p,.85)){p.down=true;ball.vy-=85}
            for(const q of pins.slice(k+1))if(!q.out&&collide(p,q,.97)) {if(Math.hypot(p.vx,p.vy)>28||Math.hypot(q.vx,q.vy)>28){p.down=true;q.down=true}}
            stepBall(p,h,2.3);
          }
        }
        if(clock>1.65){
          const score=pins.filter(p=>p.down).length;
          if(score>=7||throws===2)s.end(score>=7,'击倒 '+score+' / 10 瓶');
          pins.forEach(p=>{if(p.down)p.out=true;else Object.assign(p,{x:p.ox,y:p.oy,vx:0,vy:0})});ball=null;
        }
      }
      s.say('击倒 '+pins.filter(p=>p.down).length+' / 7　｜　已投 '+throws+' / 2');
    },()=>{
      panel(g,'#314b52',mint);rect(g,178,20,244,319,'#7d5b48');rect(g,196,20,208,319,'#dbad76');
      for(let i=0;i<10;i++)line(g,200+i*22,21,200+i*22,337,'#c59763',1);
      line(g,197,282,403,282,paper);for(const p of pins)if(!p.out){
        circle(g,p.x,p.y,p.r,p.down?'#dc886a':paper,ink);line(g,p.x-5,p.y,p.x+5,p.y,orange,3);
      }
      if(!ball)guide(g,x,302,aim-Math.PI/2,130);
      circle(g,ball?ball.x:x,ball?ball.y:302,16,ink,paper);sprite(a,g,'hero',134,274,44,61);word(g,'7 瓶',442,72,19,paper);
    });
  });
  game('curling','肥嘟嘟冰壶营','versus','feidudu','奶龙有两枚黄壶，可以撞开红壶。最后距圆心最近的一方得胜。','左右键或点冰面调方向，看力度条按空格滑壶。',a=>{
    const s=attach(a),g=s.g,house={x:465,y:185};let stones=[],angle=0,throws=0,moving=false;
    const stone=(x,y,own)=>({x,y,own,vx:0,vy:0,r:13});
    stones.push(stone(433,169,false),stone(475,217,false));
    const pow=()=>.5+.5*Math.sin(s.time*2.1);
    const turn=steerAngle(s,a,()=>angle,v=>angle=v,-24,24);turnButtons(s);
    s.pointer(p=>{if(!moving)angle=clamp(Math.atan2(p.y-185,p.x-63)*180/Math.PI,-24,24)});
    s.tap('滑壶','Space',()=>{if(moving)return;const b=stone(66,185,true),speed=165+290*pow();
      b.vx=speed*Math.cos(rad(angle));b.vy=speed*Math.sin(rad(angle));stones.push(b);throws++;moving=true});
    s.loop(dt=>{
      if(!moving)turn(dt);else{
        for(let pass=0;pass<2;pass++)for(let i=0;i<stones.length;i++){
          const b=stones[i];stepBall(b,dt/2,.85);bounceBounds(b,{l:20,r:580,t:55,b:308},.4);
          for(let k=i+1;k<stones.length;k++)collide(b,stones[k],.88);
        }
        if(stones.every(b=>Math.hypot(b.vx,b.vy)<7)){
          moving=false;stones.forEach(b=>{b.vx=0;b.vy=0});
          if(throws===2){const near=own=>Math.round(Math.min(...stones.filter(b=>b.own===own).map(b=>dist(b,house))));
            const us=near(true),them=near(false);s.end(us===them?null:us<them,'最近距离　奶龙 '+us+' ︱ 肥嘟嘟 '+them)}
        }
      }
      s.say('奶龙黄壶 '+throws+' / 2　｜　'+(moving?'冰壶滑行中':'最后比较最近一壶'));
    },()=>{
      panel(g,'#d4e5dc',blue);rect(g,20,55,560,253,'#dceae4',ink);
      for(const [r,c] of [[76,'#4193a1'],[55,paper],[32,orange],[12,paper]])circle(g,house.x,house.y,r,c);
      line(g,20,185,578,185,'#729ea0',1);line(g,465,56,465,308,'#729ea0',1);line(g,145,56,145,308,orange);
      if(!moving)guide(g,66,185,rad(angle),125);
      for(const b of [...(!moving?[stone(66,185,true)]:[]),...stones]){circle(g,b.x,b.y,13,b.own?gold:orange,ink);line(g,b.x-6,b.y,b.x+6,b.y,ink,4)}
      sprite(a,g,'hero',47,29,27,42);gauge(g,286,24,158,pow(),'出手力度',orange);
    });
  });
  game('hoops','奶龙弧线投篮','action','kangaroo','五球投进两球。篮球必须先越过篮圈，再从上方落入篮筐。','左右键调投篮仰角，也可点场地选弧线。看力度条按空格出手。',a=>{
    const s=attach(a),g=s.g,start={x:95,y:272},rim={x:449,y:155};let ball=null,angle=55,shots=0,hits=0,wait=0,note='';
    const power=()=>.5+.5*Math.sin(s.time*2.15),speed=()=>310+160*power();
    turnButtons(s);s.pointer(p=>{if(!ball){angle=clamp(Math.atan2(start.y-p.y,p.x-start.x)*180/Math.PI,35,75)}});
    s.tap('投篮','Space',()=>{if(ball||wait>0)return;const v=speed();shots++;ball={...start,vx:v*Math.cos(rad(angle)),vy:-v*Math.sin(rad(angle)),made:false};note=''});
    s.loop(dt=>{
      if(!ball){angle=clamp(angle+(Number(held(a,'ArrowLeft'))-Number(held(a,'ArrowRight')))*dt*38,35,75);
        if(wait>0){wait-=dt;if(wait<=0&&(hits>=2||shots>=5))s.end(hits>=2,'五球挑战投进 '+hits+' 球')}}
      else{
        const prev=ball.y;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.vy+=345*dt;
        if(!ball.made&&prev<=rim.y&&ball.y>rim.y&&Math.abs(ball.x-rim.x)<=25){ball.made=true;hits++;note='空心入网'}
        if(ball.y>325||ball.x>590){if(!ball.made)note='投偏了';wait=.4;ball=null}
      }
      s.say('进球 '+hits+' / 2　｜　已投 '+shots+' / 5　｜　仰角 '+Math.round(angle)+'° '+note);
    },()=>{
      panel(g,'#cedbd1','#497f95');rect(g,0,302,600,58,'#c79169');line(g,463,132,463,302,ink,7);rect(g,470,94,11,69,paper,ink);
      for(let k=-1;k<=1;k++)line(g,rim.x+k*24,rim.y,rim.x+k*12,rim.y+29,paper,3);
      line(g,rim.x-27,rim.y,rim.x+27,rim.y,orange,5);sprite(a,g,'hero',67,262,48,71);
      if(!ball){let v=speed();for(let t=.12;t<1.15;t+=.12)circle(g,start.x+v*Math.cos(rad(angle))*t,start.y-v*Math.sin(rad(angle))*t+172.5*t*t,2,ink)}
      const b=ball||start;circle(g,b.x,b.y,9,orange,ink);line(g,b.x-6,b.y,b.x+6,b.y,ink,1);gauge(g,24,24,114,power(),'力度');
    });
  });
  game('ski','奶龙跳台滑雪','action','knightCat','在坡唇附近起跳，空中调整板头。三次内飞过 120 米并平稳着陆。','在黄线附近按空格起跳，左右键在空中调板，落地时贴近雪坡角度。',a=>{
    const s=attach(a),g=s.g;let tries=1,phase='ramp',x=44,y=72,vx=0,vy=0,pitch=0,flight=0,pause=0,mark='',takeX=0;
    const ramp=x=>68+(x-42)*.44,land=x=>164+Math.max(0,x-245)*.27;
    function fresh(){phase='ramp';x=44;y=ramp(44);vx=85;pitch=0;flight=0}
    function jump(manual){if(phase!=='ramp')return;const lift=manual?clamp(1-Math.abs(215-x)/150,.18,1):0;
      vx=126+24*lift;vy=-26-106*lift;phase='air';takeX=x;pitch=manual?-11:12}
    fresh();turnButtons(s);s.tap('起跳','Space',()=>jump(true));s.pointer(()=>jump(true));
    s.loop(dt=>{
      if(phase==='ramp'){vx+=28*dt;x+=vx*dt;y=ramp(x);if(x>=223)jump(false)}
      else if(phase==='air'){const dir=Number(held(a,'ArrowRight'))-Number(held(a,'ArrowLeft'));
        pitch=clamp(pitch+(dir*49+11)*dt,-52,54);flight+=dt;x+=vx*dt;y+=vy*dt;vy+=147*dt;
        if(vy>0&&y>=land(x)){y=land(x);phase='result';pause=1.25;const distance=Math.round(x-takeX),clean=Math.abs(15-pitch)<20;
          mark=distance+' 米　'+(clean?'平稳落地':'板头角度偏大');if(clean&&distance>=120){s.end(true,mark);return}}}
      else if((pause-=dt)<=0){if(tries>=3){s.end(false,mark);return}tries++;fresh()}
      s.say('第 '+tries+' / 3 跳　｜　'+(phase==='ramp'?'黄线是理想起跳点':phase==='air'?'板头 '+Math.round(pitch)+'°，着陆坡约 15°':mark));
    },()=>{
      panel(g,'#b6d5d9',paper);g.fillStyle=paper;g.beginPath();g.moveTo(0,50);g.lineTo(224,ramp(224));g.lineTo(224,360);g.lineTo(0,360);g.fill();
      g.beginPath();g.moveTo(225,163);g.lineTo(600,land(600));g.lineTo(600,360);g.lineTo(225,360);g.fill();
      line(g,42,ramp(42),223,ramp(223),ink,4);line(g,202,ramp(202),222,ramp(222),gold,7);line(g,245,land(245),597,land(597),blue,3);
      g.save();g.translate(x,y-4);g.rotate(rad(phase==='ramp'?24:pitch));line(g,-16,0,19,0,orange,4);sprite(a,g,'hero',0,-17,22,30);g.restore();
      word(g,phase==='result'?mark:'120 m',346,36,19,ink);
    });
  });
  game('hurdles','草地牛跨栏赛','versus','grassCow','跑完 480 米并领先草地牛。冲刺耗体力，速度越快，起跳后跨得越远。','按住右键冲刺，松开恢复体力。点跳跃或按空格跨过栏架。',a=>{
    const s=attach(a),g=s.g,ob=[[62,7],[124,15],[186,8],[240,18],[316,9],[390,15],[441,8]];
    let x=0,cpu=0,cpuTime=null,t=0,j=0,vj=0,energy=100,stumble=0,passed=new Set(),jumping=false;
    function jump(){if(!jumping&&stumble<=0){jumping=true;vj=198;j=1}}
    s.hold('按住冲刺','ArrowRight');s.tap('跨栏','Space',jump);s.pointer(jump);
    s.loop(dt=>{
      t+=dt;const sprint=held(a,'ArrowRight','KeyD')&&energy>3&&stumble<=0;
      energy=clamp(energy+(sprint?-17:13)*dt,0,100);stumble=Math.max(0,stumble-dt);
      const pace=stumble>0?20:sprint?70:46;x+=pace*dt;cpu+=52*dt;if(cpu>=480&&cpuTime===null)cpuTime=t;
      if(jumping){j+=vj*dt;vj-=465*dt;if(j<=0){j=0;jumping=false}}
      for(const [pos,w] of ob){if(!passed.has(pos)&&x>pos&&x<pos+w&&j<15){passed.add(pos);stumble=.62;energy=Math.max(0,energy-8)}}
      if(x>=480){s.end(cpuTime===null||t<cpuTime,'奶龙 '+t.toFixed(2)+' 秒，'+(cpuTime?'草地牛 '+cpuTime.toFixed(2)+' 秒':'草地牛仍在途中'));return}
      s.say('奶龙 '+Math.floor(x)+' m　｜　草地牛 '+Math.min(480,Math.floor(cpu))+' m　｜　'+(stumble?'碰栏减速':sprint?'冲刺':'匀速恢复'));
    },()=>{
      panel(g,'#a3c5b3',mint);rect(g,0,130,600,181,'#bd7359');for(let k=0;k<4;k++)line(g,0,144+k*45,600,144+k*45,paper);
      const screen=p=>120+(p-x)*4.25;
      for(const [pos,w] of ob){const xx=screen(pos);if(xx>-80&&xx<615){rect(g,xx,248,w*4.25,5,paper);line(g,xx,248,xx,273,ink,3);line(g,xx+w*4.25,248,xx+w*4.25,273,ink,3)}}
      const finish=screen(480);if(finish<600)rect(g,finish,130,6,179,paper);
      sprite(a,g,'grassCow',clamp(screen(cpu),-90,680),161,42,43);sprite(a,g,'hero',120,252-j,39,52);gauge(g,25,29,155,energy/100,'体力');
    });
  });
  game('penalty','肥嘟嘟十二码','versus','feidudu','三轮互射。奶龙射门时绕开门将，守门时扑向对手瞄准的区域。','点左中右或按数字 1、2、3，分别选择射门方向和扑救方向。',a=>{
    const s=attach(a),g=s.g;let round=1,attack=true,me=0,cpu=0,ai=1,actual=1,ready=0,anim=0,pick=1,msg='';
    const names=['左','中','右'],zones=[175,300,425];
    function prep(){ready=0;ai=Math.floor(rnd(0,3));actual=ai;msg=''}
    function play(n){if(anim>0||ready<.30)return;pick=n;anim=1.05;
      if(attack){if(n!==actual){me++;msg='奶龙射门得分'}else msg='肥嘟嘟扑住了球'}
      else{if(n!==actual){cpu++;msg='肥嘟嘟破门'}else msg='奶龙扑救成功'}}
    prep();names.forEach((k,i)=>s.tap(k,'Digit'+(i+1),()=>play(i)));
    s.pointer(p=>play(p.x<238?0:p.x>362?2:1));
    s.loop(dt=>{
      if(!anim)ready+=dt;else{anim-=dt;if(anim<=0){anim=0;if(!attack&&round===3){s.end(me===cpu?null:me>cpu,'点球比分 '+me+' ︰ '+cpu);return}
        if(!attack)round++;attack=!attack;prep()}}
      s.say('第 '+round+' / 3 轮　｜　奶龙 '+me+' ︰ '+cpu+' 肥嘟嘟　｜　'+(msg||(attack?'射门，门将倾向'+names[ai]:'守门，对手瞄向'+names[ai])));
    },()=>{
      lawn(g);rect(g,106,55,388,125,'#78aa9a',paper);for(let i=110;i<495;i+=22)line(g,i,55,i,180,'#bed7b8',1);
      for(let i=70;i<180;i+=19)line(g,106,i,494,i,'#bed7b8',1);
      const goalie=anim?(attack?actual:pick):ai;const goalieX=anim?zones[goalie]:300+(attack?(ai-1)*55:0);
      sprite(a,g,attack?'feidudu':'hero',goalieX,143,48,62);sprite(a,g,attack?'hero':'feidudu',290,295,41,55);
      const progress=anim?1-anim/1.05:0,target=zones[attack?pick:actual];
      circle(g,300+(target-300)*progress,276-154*progress,10, paper,ink);
      names.forEach((n,i)=>word(g,n,zones[i],77,16,ink,'center'));word(g,attack?'奶龙主罚':'奶龙守门',27,327,20,paper);
    });
  });
  game('archery','香蕉猫风铃靶','action','banana','在风铃靶上打出 22 环。每轮风向改变，虚线标明风会把光箭带向哪一侧。','方向键或点靶面移动瞄点，准星会轻轻晃动；点发射或按空格，共四箭。',a=>{
    const s=attach(a),g=s.g,target={x:320,y:177},aim={x:300,y:184};let wind=22,shots=0,sum=0,delay=0,result='',last=null;
    function sight(){return{x:aim.x+Math.sin(s.time*2.5)*18,y:aim.y+Math.cos(s.time*2.9)*12}}
    function shoot(){if(delay>0||shots===4)return;const from=sight(),at={x:from.x+wind,y:from.y};
      const score=Math.max(0,10-Math.floor(dist(at,target)/10));sum+=score;shots++;delay=.77;result=score?'命中 '+score+' 环':'脱靶';last=at}
    for(const [n,k] of [['←','ArrowLeft'],['↑','ArrowUp'],['↓','ArrowDown'],['→','ArrowRight']])s.hold(n,k);
    s.pointer(p=>{aim.x=clamp(p.x,100,510);aim.y=clamp(p.y,45,310)});s.tap('发射光箭','Space',shoot);
    s.loop(dt=>{
      aim.x=clamp(aim.x+(Number(held(a,'ArrowRight'))-Number(held(a,'ArrowLeft')))*dt*165,100,510);
      aim.y=clamp(aim.y+(Number(held(a,'ArrowDown'))-Number(held(a,'ArrowUp')))*dt*165,45,310);
      if(delay>0){delay-=dt;if(delay<=0){if(shots===4){s.end(sum>=22,'四箭合计 '+sum+' 环');return}wind=choice([-40,-29,-15,17,32,42])}}
      s.say('总环数 '+sum+' / 22　｜　剩余 '+(4-shots)+' 箭　｜　风向'+(wind<0?'左':'右')+' '+Math.abs(wind)+' 格 '+result);
    },()=>{
      panel(g,'#d5dfc4',turf);line(g,277,244,242,323,ink,7);line(g,358,243,389,323,ink,7);
      for(const [r,c] of [[100,paper],[80,'#446c72'],[60,'#6bbdc2'],[40,orange],[20,gold]]){circle(g,target.x,target.y,r,c,ink,1);circle(g,target.x,target.y,r-10,null,'rgba(44,61,53,.5)',1)}
      const p=sight();line(g,p.x,p.y,p.x+wind,p.y,blue,2);circle(g,p.x+wind,p.y,3,blue);
      circle(g,p.x,p.y,10,null,ink,2);line(g,p.x-14,p.y,p.x+14,p.y,ink);line(g,p.x,p.y-14,p.x,p.y+14,ink);
      if(last)circle(g,last.x,last.y,5,orange,paper);sprite(a,g,'hero',74,262,47,70);
      word(g,'风 '+(wind<0?'←':'→')+' '+Math.abs(wind),37,48,19,ink);
    });
  });
  game('climb','骑士猫的岩壁','action','knightCat','攀到插旗支点。每次伸手消耗体力，绿色支点首次落脚会恢复体力。','点发亮的岩点移动，或用左右键选点、空格攀上去。',a=>{
    const s=attach(a),g=s.g;
    const nodes=[[104,299,0],[155,245,0],[206,273,1],[220,193,1],[279,234,0],[305,150,0],[351,203,1],[386,125,1],[424,177,0],[463,85,0],[493,142,1],[532,60,0]]
      .map(([x,y,fuel],i)=>({x,y,fuel,i}));
    let pos=0,sel=0,energy=100,turns=0;const used=new Set(),route=[0],reach=104;
    const options=()=>nodes.filter(n=>n.i!==pos&&dist(nodes[pos],n)<=reach).sort((u,v)=>u.x-v.x);
    function move(i){const n=nodes[i];if(!n||i===pos||dist(nodes[pos],n)>reach)return;
      const cost=Math.round(dist(nodes[pos],n)*.21);if(cost>energy){s.say('体力不足，选择更近的支点');return}
      energy-=cost;pos=i;route.push(i);turns++;
      if(n.fuel&&!used.has(i)){used.add(i);energy=Math.min(100,energy+34)}
      sel=Math.max(0,options().findIndex(o=>o.x>n.x));
      if(i===nodes.length-1)s.end(true,'用 '+turns+' 次换手登顶，余 '+energy+' 点体力');
      else if(!options().some(o=>Math.round(dist(n,o)*.21)<=energy))s.end(false,'体力用尽，注意绿色补给支点');
      else status()}
    function status(){const n=options()[sel];s.say('体力 '+energy+'　｜　支点 '+(pos+1)+'　｜　选中 '+(n.i+1)+' 号，消耗 '+Math.round(dist(nodes[pos],n)*.21))}
    function select(dir){const list=options();sel=(sel+dir+list.length)%list.length;status()}
    s.tap('上一个','ArrowLeft',()=>select(-1));s.tap('下一个','ArrowRight',()=>select(1));s.tap('攀上去','Space',()=>move(options()[sel].i));
    s.pointer(p=>{const n=options().find(o=>dist(o,p)<26);if(n)move(n.i)});status();
    s.loop(()=>{},()=>{
      panel(g,'#bc967f',paper);for(const n of nodes)for(const q of nodes)if(q.i>n.i&&dist(n,q)<=reach)line(g,n.x,n.y,q.x,q.y,'#ae8670',1);
      for(let k=1;k<route.length;k++){const u=nodes[route[k-1]],v=nodes[route[k]];line(g,u.x,u.y,v.x,v.y,orange,4)}
      const list=options();for(const n of nodes){if(list.includes(n))circle(g,n.x,n.y,17,null,n===list[sel]?gold:paper,n===list[sel]?4:2);
        circle(g,n.x,n.y,11,n.fuel&&!used.has(n.i)?'#45735b':'#805f53',ink);word(g,n.i+1,n.x,n.y+4,10,paper,'center')}
      const peak=nodes.at(-1);line(g,peak.x,peak.y-11,peak.x,peak.y-42,ink);rect(g,peak.x,peak.y-42,21,12,orange);
      const n=nodes[pos];sprite(a,g,'hero',n.x,n.y-25,25,36);gauge(g,24,19,142,energy/100,'体力');
    });
  });
  game('discus','奶龙转盘飞饼','action','crisp100','连续旋转积累力量，在绿色扇区出手。三次内投出 55 米的有效成绩。','点开始或按空格转动，再按一次放饼；饼上的箭头朝向就是出手方向。',a=>{
    const s=attach(a),g=s.g;let phase='ready',spin=0,theta=-1.2,power=0,throws=0,elapsed=0,range=0,valid=false,best=0,msg='';
    function action(){if(phase==='ready'){phase='spin';spin=0;theta=-1.2;power=0;msg=''}
      else if(phase==='spin'){phase='flight';elapsed=0;throws++;const d=Math.atan2(Math.sin(theta),Math.cos(theta));valid=Math.abs(d)<=.5;
        range=Math.round((28+59*power)*Math.max(.06,Math.cos(d)));if(valid)best=Math.max(best,range);msg=valid?'本投 '+range+' 米':'落在界外'}}
    s.tap('起转 / 出手','Space',action);s.pointer(action);
    s.loop(dt=>{
      if(phase==='spin'){spin+=dt;power=Math.min(1,spin/2.5);theta+=(2.5+3.1*power)*dt}
      else if(phase==='flight'){elapsed+=dt;if(elapsed>=1.65){if(best>=55||throws>=3){s.end(best>=55,'有效最好成绩 '+best+' 米');return}phase='ready'}}
      s.say('第 '+Math.min(3,throws+(phase==='flight'?0:1))+' / 3 投　｜　'+(msg||(phase==='spin'?'进入绿色扇区再松手':'按下开始旋转'))+'　｜　最佳 '+best+' 米');
    },()=>{
      lawn(g);const ox=130,oy=188;g.fillStyle='rgba(204,235,158,.30)';g.beginPath();g.moveTo(ox,oy);g.arc(ox,oy,495,-.5,.5);g.closePath();g.fill();
      line(g,ox,oy,558,oy-228,paper);line(g,ox,oy,558,oy+228,paper);
      for(let i=1;i<5;i++){g.strokeStyle='#bdd1a3';g.lineWidth=1;g.beginPath();g.arc(ox,oy,i*95,-.49,.49);g.stroke()}
      circle(g,ox,oy,37,'#b9b9a5',paper);sprite(a,g,'hero',ox,oy,34,52);
      if(phase!=='flight'){line(g,ox,oy,ox+52*Math.cos(theta),oy+52*Math.sin(theta),gold,4);circle(g,ox+52*Math.cos(theta),oy+52*Math.sin(theta),7,orange,ink)}
      else{const t=clamp(elapsed/1.1,0,1),r=range*4*t,groundX=ox+r*Math.cos(theta),groundY=oy+r*Math.sin(theta);
        circle(g,groundX,groundY,5,'#426451');circle(g,groundX,groundY-60*Math.sin(t*Math.PI),7,orange,paper)}
      gauge(g,26,24,157,power,'旋转力量');word(g,'55 m',373,168,15,paper);
    });
  });
  game('kayak','草地牛激流绕旗','action','grassCow','45 秒内按顺序过三门。艇身必须从箭头所指方向穿过两根旗杆，第二门要逆流通过。','方向键或四个划桨按钮控制小艇。水流会持续把艇推向下游。',a=>{
    const s=attach(a),g=s.g,gates=[{x:155,y:119,w:98,d:1},{x:334,y:183,w:107,d:-1},{x:463,y:254,w:96,d:1}];
    let x=125,y=64,vx=0,vy=0,gate=0,left=45,flash=0;
    for(const [n,k] of [['左划','ArrowLeft'],['逆流','ArrowUp'],['顺流','ArrowDown'],['右划','ArrowRight']])s.hold(n,k);
    s.loop(dt=>{
      left-=dt;flash=Math.max(0,flash-dt);if(left<=0){s.end(false,'已通过 '+gate+' / 3 门');return}
      const dx=Number(held(a,'ArrowRight','KeyD'))-Number(held(a,'ArrowLeft','KeyA')),dy=Number(held(a,'ArrowDown','KeyS'))-Number(held(a,'ArrowUp','KeyW'));
      vx+=((dx*135+Math.sin(y*.03+s.time*.8)*12)-vx)*Math.min(1,dt*4);
      vy+=((dy*128+22)-vy)*Math.min(1,dt*4);
      const ox=x,oy=y;x=clamp(x+vx*dt,53,547);y=clamp(y+vy*dt,35,324);
      const h=gates[gate],cross=h.d>0?oy<h.y&&y>=h.y:oy>h.y&&y<=h.y;
      if(cross){const alpha=(h.y-oy)/(y-oy);if(Math.abs(ox+(x-ox)*alpha-h.x)<h.w/2-6){gate++;flash=.8;if(gate===3){s.end(true,'三道旗门全部通过，用时 '+(45-left).toFixed(1)+' 秒');return}}}
      s.say('已过 '+gate+' / 3 门　｜　下一门'+(gates[gate].d>0?'顺流 ↓':'逆流 ↑')+'　｜　余 '+Math.ceil(left)+' 秒');
    },()=>{
      panel(g,'#73aaae',paper);rect(g,0,0,44,360,'#8fa97d');rect(g,555,0,45,360,'#8fa97d');
      for(let i=0;i<27;i++){const yy=(s.time*25+i*69)%360,xx=63+(i*83)%474;line(g,xx,yy,xx-2,yy+9,'#9ac3c1',2)}
      gates.forEach((h,i)=>{const col=i<gate?mint:i===gate?gold:'#d9e5d5';
        line(g,h.x-h.w/2,h.y,h.x+h.w/2,h.y,col,2);for(const side of [-1,1]){
          rect(g,h.x+side*h.w/2-3,h.y-16,6,30,ink);rect(g,h.x+side*h.w/2-3,h.y-16,6,13,col)}
        word(g,(i+1)+' '+(h.d===1?'↓':'↑'),h.x,h.y-9,19,ink,'center')});
      g.save();g.translate(x,y);g.rotate(-Math.atan2(vx,vy||.01)*.6);g.fillStyle=orange;g.beginPath();g.ellipse(0,0,9,19,0,0,Math.PI*2);g.fill();
      sprite(a,g,'hero',0,0,13,18);g.restore();if(flash>0)word(g,'通过！',480,34,19,ink);
    });
  });
})();
