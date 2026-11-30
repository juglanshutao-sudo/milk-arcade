
'use strict';
const C=document.getElementById('game'),g=C.getContext('2d'),W=1280,H=720,WW=5630,FLOOR=600;
const $=id=>document.getElementById(id),INK='#292238',PAPER='#fff8e8',YELLOW='#ffcf50',PURPLE='#7854b8',MINT='#b2dfc7',PINK='#ef8197';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),sign=v=>v<0?-1:1;
const keys=new Set(),pressed=new Set();
const COUNTER = Object.freeze({
  parryStart: .11, rollStart: .14, reach: 44,
  duration: 2, energy: 15, damage: 2
});
let state='menu',t=0,elapsed=0,cam=0,shake=0,hitstop=0,muted=true,auto=false,flag=false,flagBroken=false,checkpoint=0,deaths=0,score=0,deflects=0,hotUses=0,kills=0,maxCombo=0,combo=0,comboT=0,winT=-1,deadT=0,zone=0,zoneT=0;
let p,solids,enemies,coins,chilis,walls,shots,particles,texts,rings,boss,events,benches;
let voice={text:'',time:0},buffs=[],assisted=false;
const enemySpecs={dog:{art:'dog',hp:4,w:64,h:45},penguin:{art:'penguin',hp:3,w:38,h:72},banana:{art:'banana',hp:3,w:48,h:62},crisp:{art:'crisp100',hp:3,w:58,h:48},knight:{art:'knightCat',hp:5,w:54,h:70},kangaroo:{art:'kangaroo',hp:4,w:50,h:72},feidudu:{art:'feidudu',hp:4,w:64,h:72},niulai:{art:'niulai',hp:6,w:56,h:88}};
const SAVE='milk-adventure-v1-record';let best=null;try{best=JSON.parse(localStorage.getItem(SAVE)||'null')}catch{}
// Local character assets, canvas scenery and synthesized sound; no runtime network APIs.
let ac=null,master=null,noteClock=0,musicStep=0;
function audioInit(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=muted?0:.19;master.connect(ac.destination)}catch{}}if(ac?.state==='suspended')ac.resume().catch(()=>{});}
function tone(f,d=.1,type='sine',vol=.5,slide=0,delay=0){if(!ac||muted)return;const o=ac.createOscillator(),v=ac.createGain(),now=ac.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f,now);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,slide),now+d);v.gain.setValueAtTime(.0001,now);v.gain.exponentialRampToValueAtTime(Math.max(.001,vol),now+.008);v.gain.exponentialRampToValueAtTime(.0001,now+d);o.connect(v);v.connect(master);o.start(now);o.stop(now+d+.03);}
function sfx(k){if(k==='jump'){tone(240,.16,'sine',.5,560)}else if(k==='hit'){tone(120,.12,'sawtooth',.35,45);tone(440,.07,'triangle',.4)}else if(k==='coin'){tone(880,.09,'sine',.4);tone(1320,.12,'sine',.35,0,.06)}else if(k==='roll'){tone(260,.2,'triangle',.4,65)}else if(k==='hurt'){tone(150,.2,'square',.2,48)}else if(k==='hot'){[180,240,360,480].forEach((f,i)=>tone(f,.25,'sawtooth',.2,0,i*.06))}else if(k==='parry'){tone(1100,.12,'triangle',.55,1650)}else if(k==='win'){[440,554,659,880].forEach((f,i)=>tone(f,.4,'triangle',.3,0,i*.14))}else if(k==='save'){[520,660,780].forEach((f,i)=>tone(f,.15,'sine',.4,0,i*.09))}else if(k==='break'){tone(90,.35,'sawtooth',.4,30)}}
function music(dt){if(muted||!ac)return;noteClock-=dt;if(noteClock<=0){noteClock+=.23;let ns=[261.63,329.63,392,329.63,293.66,349.23,440,349.23,220,261.63,329.63,392,196,246.94,293.66,392];let f=ns[musicStep%ns.length];tone(f,.12,'triangle',.07);if(musicStep%4===0)tone(f/2,.25,'sine',.22);musicStep++}}
function toast(s){$('toast').textContent=s;$('toast').classList.remove('hidden');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.add('hidden'),2200)}
function reset(){
 buffs=[];assisted=false;keys.clear();pressed.clear();
 elapsed=0;cam=0;checkpoint=0;deaths=0;score=0;deflects=0;hotUses=0;kills=0;combo=0;maxCombo=0;comboT=0;flagBroken=false;winT=-1;deadT=0;zone=0;zoneT=3;shake=0;hitstop=0;voice={text:'',time:0};
 p={x:140,y:534,w:42,h:66,vx:0,vy:0,face:1,art:'hero',hp:5,maxHp:5,damage:1,attackScale:1,heat:45,hot:0,inv:0,ground:false,jumps:0,coyote:0,buffer:0,atk:0,atkCD:0,atkId:0,roll:0,rollCD:0,crouch:false,anim:0,land:0,parryWindow:0,dodgeWindow:0,counterTime:0,counterKind:'',counterAction:-1};
 solids=[{x:-200,y:600,w:1520,h:160},{x:1480,y:600,w:1450,h:160},{x:3100,y:600,w:2700,h:160},
 {x:470,y:478,w:190,h:24,one:true},{x:820,y:428,w:160,h:24,one:true},{x:1080,y:495,w:150,h:24,one:true},{x:1350,y:482,w:100,h:24,one:true},
 {x:1790,y:467,w:180,h:24,one:true},{x:2240,y:473,w:175,h:80,roof:true},{x:2650,y:474,w:150,h:24,one:true},{x:2950,y:466,w:110,h:24,one:true},{x:3250,y:485,w:180,h:24,one:true}];
 walls=[{x:2020,y:474,w:56,h:126,hp:4,max:4,id:1}];
 enemies=[makeEnemy('dog',700,555,610,950),makeEnemy('crisp',1160,552,1060,1270),makeEnemy('penguin',1852,395,1810,1910),makeEnemy('banana',2490,538,2450,2590),makeEnemy('knight',2780,530,2680,2860),makeEnemy('feidudu',3310,413,3260,3370),makeEnemy('kangaroo',3150,528,3110,3240),makeEnemy('niulai',3650,512,3590,3740)];
 coins=[];function line(x,y,n,dx=58){for(let i=0;i<n;i++)coins.push({x:x+i*dx,y,got:false,seed:i})}
 // Trace the first running jump from the meadow to the low platform.
 [[325,546],[388,546],[429,494],[467,450]].forEach(([x,y],seed)=>coins.push({x,y,got:false,seed}));
 line(500,431,3);line(840,378,3,52);line(1110,449,2);line(1386,430,1);line(1595,546,3);line(1820,373,3,50);line(2280,577,3,45);line(2675,428,2);line(2975,416,1);line(3270,438,3);line(3650,545,3);line(5310,540,4);
 chilis=[{x:1950,y:561,got:false},{x:2565,y:548,got:false}];
 benches=[{x:1550,y:600,id:1,active:false},{x:3520,y:600,id:2,active:false}];
 shots=[];particles=[];texts=[];rings=[];events=new Set();
 boss={x:4730,y:474,w:108,h:126,hp:48,max:48,art:'grassCow',active:false,state:'idle',timer:1.1,face:-1,vx:0,seq:0,flash:0,lastHit:-1,talk:'',talkT:0,misses:0};
}
function makeEnemy(type,x,y,min,max){const spec=enemySpecs[type];return{type,art:spec.art,x,y,w:spec.w,h:spec.h,vx:0,vy:0,hp:spec.hp,maxHp:spec.hp,min,max,face:-1,clock:rnd(.9,1.6),flash:0,lastHit:-1,bubble:'',bubbleT:0,wind:0,dash:0,stun:0,ground:false}}
function start(demo=false){reset();flag=$('flagCheck').checked;auto=demo;assisted=demo;state='play';$('upgrade')?.classList.add('hidden');$('menu').classList.add('hidden');$('win').classList.add('hidden');$('pause').classList.add('hidden');$('demoBar').classList.toggle('hidden',!auto);$('stage').classList.add('playing');audioInit();C.focus();say('奶龙出发！跳过高台，把梗怪打回去。',3.6)}
function home(){state='menu';$('upgrade')?.classList.add('hidden');auto=false;keys.clear();pressed.clear();$('menu').classList.remove('hidden');$('win').classList.add('hidden');$('pause').classList.add('hidden');$('demoBar').classList.add('hidden');$('stage').classList.remove('playing');$('pauseBtn').textContent='暂停'}
function pause(){if(state==='play'){state='pause';keys.clear();pressed.clear();$('pause').classList.remove('hidden');$('pauseBtn').textContent='继续'}else if(state==='pause'){state='play';$('pause').classList.add('hidden');$('pauseBtn').textContent='暂停';C.focus()}}
function say(s,d=2.4){voice={text:s,time:d}}
function event(id,fn){if(!events.has(id)){events.add(id);fn()}}
function burst(x,y,n=15,col=YELLOW,speed=180){for(let i=0;i<n;i++){let a=rnd(0,Math.PI*2),v=rnd(speed*.3,speed);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,life:rnd(.25,.65),max:.65,size:rnd(3,8),col,rot:rnd(0,6)})}}
function float(s,x,y,col=INK,size=24){if(texts.some(v=>v.s===s&&v.life>.12))return;texts.push({s,x,y,vy:-40,life:1,max:1,col,size})}
function ring(x,y,col=YELLOW,r=150){rings.push({x,y,col,r:8,max:r,life:.4})}
function box(e){if(e===p&&(p.roll>0||p.crouch))return{x:p.x-3,y:p.y+34,w:p.w+6,h:p.h-34};return{x:e.x,y:e.y,w:e.w,h:e.h}}
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function colliders(){return solids.concat(walls.filter(w=>w.hp>0))}
function physics(e,dt){
 let all=colliders();e.x+=e.vx*dt;let b=box(e);
 for(const s of all){if(s.one)continue;if(overlap(b,s)){if(e.vx>0)e.x=s.x-(b.x-e.x)-b.w;else if(e.vx<0)e.x=s.x+s.w-(b.x-e.x);e.vx=0;b=box(e)}}
 const oldBottom=e.y+e.h;e.vy+=1850*dt;e.vy=Math.min(e.vy,1150);e.y+=e.vy*dt;e.ground=false;b=box(e);
 for(const s of all){if(!overlap(b,s))continue;if(e.vy>=0&&oldBottom<=s.y+8){e.y=s.y-e.h;e.vy=0;e.ground=true;b=box(e)}else if(!s.one&&e.vy<0&&b.y<s.y+s.h){e.y=s.y+s.h-(b.y-e.y);e.vy=30;b=box(e)}}
}
function isStandingRoom(){let full={x:p.x,y:p.y,w:p.w,h:p.h};return !colliders().some(s=>!s.one&&overlap(full,s))}
function hurt(dir=1,fall=false){if(state!=='play'||deadT>0||winT>=0)return;if(!fall&&(p.inv>0||p.roll>0))return;p.hp--;p.inv=1.2;p.vx=dir*270;p.vy=-330;p.heat=clamp(p.heat+14,0,100);combo=0;shake=9;sfx('hurt');burst(p.x+21,p.y+30,14,PINK);float(fall?'问题不大，下次还敢。':['大意了。','这是战术性挨打。','刚才不算。'][Math.floor(Math.random()*3)],p.x+20,p.y-18,PINK,20);
 if(flag&&!flagBroken){flagBroken=true;float('FLAG 倒了。人还没倒。',p.x+60,p.y-65,'#8d4cb3',25)}
 if(p.hp<=0||fall){deadT=.8;deaths++;sfx('hurt')}
}
function respawn(count=false){if(count)deaths++;if(flag&&count)flagBroken=true;const x=checkpoint===2?3540:checkpoint===1?1565:140;Object.assign(p,{x,y:534,vx:0,vy:0,hp:p.maxHp,heat:Math.max(60,p.heat),hot:0,inv:1.8,roll:0,rollCD:0,atk:0,atkCD:0,ground:false,jumps:0,crouch:false,coyote:0,buffer:0,parryWindow:0,dodgeWindow:0,counterTime:0,counterKind:'',counterAction:-1});deadT=0;hitstop=0;pressed.clear();shots=[];winT=-1;cam=clamp(x-250,0,WW-W);if(boss.active||boss.hp<=0){Object.assign(boss,{x:4730,y:474,hp:boss.max,active:false,state:'idle',timer:1.1,seq:0,talk:'',talkT:0,flash:0})}say('奶龙满血回来啦！本局强化仍然保留。',2.7)}
function doAttack(freshPress=false){if(p.atkCD>0||p.roll>0||deadT>0)return;p.atk=.23;p.atkCD=(p.hot>0?.22:.32)*p.attackScale;p.atkId++;p.parryWindow=freshPress?COUNTER.parryStart:0;tone(400,.07,'triangle',.24,120);}
function attackBox(){return{x:p.face>0?p.x+15:p.x-90,y:p.y-5,w:115,h:p.h+12}}
// Distance is measured from the projectile's leading edge to the hero's front.
function preciseProjectileInReach(shot) {
  if (shot.reflected || shot.kind === 'wave' || shot.life <= 0) return false;
  const body = box(p);
  const gap = p.face > 0 ? shot.x - (body.x + body.w) : body.x - (shot.x + shot.w);
  const closing = shot.vx * p.face < 0;
  return closing && gap >= -body.w / 2 && gap <= COUNTER.reach &&
    body.y < shot.y + shot.h && body.y + body.h > shot.y;
}
function grantCounter(kind) {
  if (auto || deadT > 0 || p.counterAction === p.atkId) return false;
  p.counterAction = p.atkId;
  p.counterTime = COUNTER.duration;
  p.counterKind = kind;
  p.heat = Math.min(100, p.heat + COUNTER.energy);
  float(kind === 'parry' ? '精准反弹' : '精准闪避', p.x + p.w / 2, p.y - 43, '#126653', 25);
  ring(p.x + p.w / 2, p.y + p.h / 2, MINT, 84);
  tone(820, .11, 'triangle', .4, 1220);
  tone(1480, .12, 'sine', .25, 0, .07);
  return true;
}
function checkChargeDodge(enemy, charging) {
  if (!charging || p.dodgeWindow <= 0 || p.roll <= 0 || enemy.dodged) return;
  const towardHero = enemy.vx * (p.x + p.w / 2 - enemy.x - enemy.w / 2) > 0;
  if (towardHero && grantCounter('dodge')) enemy.dodged = true;
}
function armedMelee(melee) {
  return melee && p.roll <= 0 && p.counterTime > 0 && p.atkId !== p.counterAction;
}
function spendCounter() {
  p.counterTime = 0;
  float('破势反击', p.x + p.w / 2, p.y - 40, '#126653', 23);
  return COUNTER.damage;
}
function damageEnemy(e,d=1,stomp=false,reflect=false,melee=false){
 if(e.hp<=0)return;
 const frontal=(p.x+p.w/2-(e.x+e.w/2))*e.face>0;
 const counter=armedMelee(melee);
 if((e.type==='dog'||e.type==='knight')&&frontal&&!stomp&&!reflect&&!counter&&p.hot<=0&&e.stun<=0){p.heat=clamp(p.heat+8,0,100);float('正面有盾 · 跳到背后',e.x,e.y-24,PURPLE,17);sfx('parry');return}
 if(counter)d+=spendCounter();
 e.hp=Math.max(0,e.hp-d);e.flash=.15;e.stun=.22;e.vx=p.face*200;combo++;comboT=2;maxCombo=Math.max(combo,maxCombo);p.heat=clamp(p.heat+(stomp?22:12),0,100);score+=10;shake=Math.max(shake,4);hitstop=.035;
 burst(e.x+e.w/2,e.y+15,10,p.hot>0?'#f58e65':YELLOW);sfx('hit');float(stomp?'踩头！ -'+d:'-'+d,e.x,e.y-26,INK,20);
 if(e.hp<=0){kills++;score+=30;float('击退 '+MilkArt.names[e.art],e.x,e.y-50,INK,18);burst(e.x+20,e.y+20,16,MINT);}
}
function damageBoss(d,reflect=false,melee=false){
 if(boss.hp<=0||boss.flash>0)return;
 const exposed=boss.state==='stunned'||boss.state==='words';
 const counter=armedMelee(melee);
 if(!reflect&&!exposed&&!counter&&p.hot<=0){p.heat=clamp(p.heat+5,0,100);float('硬角护体 · 等待破绽',boss.x,boss.y-8,PURPLE,18);sfx('parry');return}
 if(counter)d+=spendCounter();
 boss.hp=Math.max(0,boss.hp-d);boss.flash=.16;score+=d*20;combo++;comboT=2;maxCombo=Math.max(combo,maxCombo);p.heat=clamp(p.heat+9,0,100);shake=8;hitstop=.05;sfx('hit');burst(boss.x+55,boss.y+45,18,PINK);float(reflect?'反弹命中！':p.hot>0?'奶力 -'+d:'-'+d,boss.x+boss.w+40,boss.y+12,PURPLE,22);
 if(boss.hp<=0){winT=0;boss.state='dead';boss.talk='这回……让你走！';boss.talkT=4;shots=[];ring(boss.x+55,boss.y+55,YELLOW,280);burst(boss.x+55,boss.y+60,60,YELLOW,400);sfx('win');say('草地牛倒下了！收好星星，向右走到终点。',5)}
}
function fire(x,y,vx,vy,word,owner='enemy'){shots.push({x,y,vx,vy,w:Math.max(50,word.length*19+16),h:30,word,owner,life:6,reflected:false})}
function updateEnemies(dt){for(const e of enemies){
 if(e.hp<=0||Math.abs(e.x-p.x)>950)continue;
 e.flash=Math.max(0,e.flash-dt);e.bubbleT=Math.max(0,e.bubbleT-dt);e.clock-=dt;e.stun=Math.max(0,e.stun-dt);
 if(e.stun<=0){
 if(['penguin','feidudu','banana'].includes(e.type)){
 e.face=sign(p.x-e.x);
 if(e.clock<=0&&Math.abs(p.x-e.x)<720){e.clock=e.type==='feidudu'?2.8:2.4;e.bubble=e.type==='penguin'?'咕咕嘎嘎！':e.type==='banana'?'眼泪也能攻击！':'火力来了！';e.bubbleT=.9;
 const dx=p.x+21-e.x,dy=p.y+28-e.y-20,len=Math.max(1,Math.hypot(dx,dy)),n=e.type==='feidudu'?3:1;
 for(let i=0;i<n;i++)fire(e.x+20,e.y+20,dx/len*(260+i*28),dy/len*260+(i-1)*22,e.type==='penguin'?'嘎！':e.type==='banana'?'泪弹':'哒！');}
 }else{
 if(e.x<e.min)e.face=1;if(e.x>e.max)e.face=-1;
 if(e.wind>0){e.wind-=dt;e.vx=0;if(e.wind<=0){e.dodged=false;e.dash=.34;e.vx=e.face*(e.type==='niulai'?340:280)}}
 else if(e.dash>0){e.dash-=dt;e.vx=e.face*(e.type==='niulai'?340:280)}
 else{e.vx=e.face*(e.type==='crisp'?80:62);if(e.clock<=0&&e.ground){e.clock=e.type==='crisp'?1.9:2.8;
 if(e.type==='crisp'){e.vy=-610;e.bubble='妙脆角，起跳！';e.bubbleT=.8}
 else if(Math.abs(p.x-e.x)<260){e.face=sign(p.x-e.x);e.wind=.55;e.bubble=e.type==='kangaroo'?'负手突袭！':e.type==='niulai'?'牛来！':'看刀！';e.bubbleT=.7;}
 }}
 physics(e,dt);e.x=clamp(e.x,e.min-25,e.max+25);
 }
 }
 if(e.y>850){e.hp=0;continue}
 if(p.roll<=0&&p.atk>0&&e.lastHit!==p.atkId&&overlap(attackBox(),e)){e.lastHit=p.atkId;damageEnemy(e,p.damage+(p.hot>0?2:0),false,false,true)}
 if(e.hp>0&&overlap(box(p),e)){if(p.roll>0){checkChargeDodge(e,e.dash>0&&e.stun<=0);if(e.lastHit!==p.atkId){e.lastHit=p.atkId;damageEnemy(e,p.damage+(p.hot>0?2:0))}}
 else if(p.vy>140&&p.y+p.h-e.y<30){damageEnemy(e,p.damage+1,true);p.vy=-550;p.jumps=1;}else hurt(sign(p.x-e.x))}
}}

function updateBoss(dt){boss.flash=Math.max(0,boss.flash-dt);boss.talkT=Math.max(0,boss.talkT-dt);if(!boss.active||boss.hp<=0)return;boss.timer-=dt;
 const angry=boss.hp<boss.max/2;
 if(boss.state==='idle'){boss.face=sign(p.x-boss.x);if(boss.timer<=0){boss.seq++;boss.state='wind';boss.timer=angry?.7:1;boss.talk=boss.seq%3===2?'要震地了，跳！':'不许走！';boss.talkT=1.5;}}
 else if(boss.state==='wind'&&boss.timer<=0){
 if(boss.seq%3===2){boss.state='words';boss.timer=2.3;boss.talk='大地也得听我的！';boss.talkT=1.4;
 for(const face of [-1,1]){shots.push({x:boss.x+54,y:567,vx:face*(angry?380:300),vy:0,w:54,h:33,word:'震',owner:'boss',life:4,reflected:false,kind:'wave'});}shake=8;sfx('break');}
 else{boss.state='dash';boss.dodged=false;boss.timer=2.5;boss.vx=boss.face*(angry?650:520);tone(150,.2,'sawtooth',.2,65);}}
 else if(boss.state==='dash'){boss.x+=boss.vx*dt;if(boss.x<3890||boss.x>5040||boss.timer<=0){boss.x=clamp(boss.x,3890,5040);boss.state='stunned';boss.timer=2.6;boss.misses++;boss.talk='是山壁先动的……';boss.talkT=2.5;shake=12;sfx('break');burst(boss.x+50,540,28,YELLOW,250);ring(boss.x+54,boss.y+50,YELLOW,100)}}
 else if((boss.state==='stunned'||boss.state==='words')&&boss.timer<=0){boss.state='idle';boss.timer=.75}
 if(p.roll<=0&&p.atk>0&&boss.lastHit!==p.atkId&&overlap(attackBox(),boss)){boss.lastHit=p.atkId;damageBoss(p.damage+(p.hot>0?2:0),false,true)}
 if(overlap(box(p),boss)&&boss.hp>0){checkChargeDodge(boss,boss.state==='dash');if(p.roll>0&&boss.lastHit!==p.atkId){boss.lastHit=p.atkId;damageBoss(p.damage+(p.hot>0?2:0))}else if(boss.state!=='stunned')hurt(sign(p.x-boss.x))}
}
function updateShots(dt){for(const s of shots){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.life<=0)continue;
 if (!s.reflected && p.roll <= 0 && p.atk > 0 && overlap(attackBox(), s)) {
   s.precise = p.parryWindow > 0 && preciseProjectileInReach(s) && grantCounter('parry');
   s.reflected = true;
   s.vx = p.face * 650;
   s.vy = boss.active ? clamp((boss.y + 55 - s.y) * .4, -90, 90) : 0;
   s.word = '原话奉还';
   s.w = 90;
   deflects++;
   p.heat = clamp(p.heat + 20, 0, 100);
   score += 25;
   if (!s.precise) float('已退回', s.x, s.y - 10, PURPLE, 20);
   ring(s.x, s.y, MINT, 55);
   sfx('parry');
 }
 if(!s.reflected&&overlap(box(p),s)){if(p.roll>0){event('rollbullet'+Math.floor(t),()=>{p.heat=clamp(p.heat+8,0,100);float('你说你的，我滚我的。',p.x,p.y-20,INK,18)})}else{s.life=0;hurt(sign(p.x-s.x))}}
 if(s.reflected){if(boss.active&&boss.hp>0&&overlap(s,boss)){damageBoss(3,true);s.life=0}for(const e of enemies)if(e.hp>0&&overlap(s,e)){damageEnemy(e,3,false,true);s.life=0;break}}
 if(s.x<-100||s.x>WW+100)s.life=0;
 }shots=shots.filter(s=>s.life>0)}
function activateHot(){if(p.hot>0||p.heat<60){if(p.hot<=0){say('奶力还差一点！打怪、反弹、吃能量果都能攒。',2);tone(180,.08,'triangle',.2)}return}p.hot=5;p.heat=0;hotUses++;ring(p.x+20,p.y+30,'#f89168',210);burst(p.x+20,p.y+30,24,'#ff9366');shake=8;sfx('hot');float('奶 力 爆 发',p.x,p.y-115,'#d84c49',34);say('奶力全开！攻击增强，正面也能破盾！',2.5)}
function input(){return{left:keys.has('KeyA')||keys.has('ArrowLeft'),right:keys.has('KeyD')||keys.has('ArrowRight'),jump:pressed.has('Space')||pressed.has('KeyW')||pressed.has('ArrowUp'),attack:keys.has('KeyJ')||keys.has('KeyZ')||pressed.has('KeyJ')||pressed.has('KeyZ'),roll:pressed.has('KeyK')||pressed.has('ShiftLeft')||pressed.has('KeyX'),hot:pressed.has('KeyL')||pressed.has('KeyE')||pressed.has('KeyC'),down:keys.has('KeyS')||keys.has('ArrowDown')}}
// The optional demo uses the same movement, collisions and combat as the player.
function pilot(){let a={right:true,left:false,jump:false,attack:true,roll:false,hot:false,down:false};if(deadT>0)return a;let b=box(p);let ahead=p.x+p.w+65;
 if(!solids.some(s=>s.y===600&&ahead>=s.x&&ahead<s.x+s.w)&&p.ground)a.jump=true;
 let obstacle=walls.find(w=>w.hp>0&&w.x>p.x&&w.x-p.x<160);if(obstacle){a.hot=p.heat>=60&&p.hot<=0;a.right=wCenter(obstacle)-p.x>60}
 if(p.x>2175&&p.x<2450){a.down=true;if(p.rollCD<=0)a.roll=true}
 for(const e of enemies){if(e.hp>0&&e.x-p.x>20&&e.x-p.x<105&&e.y<p.y-30&&p.ground)a.jump=true;if(e.type==='crisp'&&e.hp>0&&Math.abs(e.x-p.x)<85&&e.y>=p.y-20&&p.ground)a.roll=p.rollCD<=0}
 if(p.y>610&&!p.ground&&p.jumps<2)a.jump=true;
 if(boss.active&&boss.hp>0){let dx=boss.x+boss.w/2-(p.x+21);a.right=false;a.left=false;a.down=false;
 if(boss.state==='wind'){a.jump=p.ground||p.vy>100&&p.jumps<2;if(Math.abs(dx)<210){a.right=dx<0;a.left=dx>0}}
 else if(boss.state==='dash'){a.jump=p.ground||p.vy>0&&p.jumps<2;if(Math.abs(dx)<140&&p.rollCD<=0)a.roll=true;a.right=dx<0;a.left=dx>0}
 else{if(Math.abs(dx)>103){a.right=dx>0;a.left=dx<0}else{p.face=sign(dx);a.attack=true}if(p.heat>=60&&p.hot<=0&&Math.abs(dx)<210)a.hot=true}
 if(p.x<3830){a.right=true;a.left=false}if(p.x>5100){a.left=true;a.right=false}
 }
 return a}
const wCenter=w=>w.x+w.w/2;
function update(dt){t+=dt;updateFX(dt);if(state!=='play')return;if(hitstop>0){hitstop-=dt;return}elapsed+=dt;music(dt);voice.time=Math.max(0,voice.time-dt);zoneT=Math.max(0,zoneT-dt);if(deadT>0){deadT-=dt;p.vy+=1400*dt;p.y+=p.vy*dt;if(deadT<=0)respawn();pressed.clear();return}
 if(winT>=0){winT+=dt;if(p.x>5450){finish();pressed.clear();return}}
 comboT-=dt;if(comboT<=0)combo=0;for(const k of ['atk','atkCD','roll','rollCD','hot','inv','coyote','buffer','land','parryWindow','dodgeWindow','counterTime'])p[k]=Math.max(0,p[k]-dt);
 let a=auto?pilot():input();if(a.jump)p.buffer=.14;
 let wasGround=p.ground;if(p.ground){p.coyote=.12;p.jumps=0}
 if(p.buffer>0&&p.roll<=0&&(p.coyote>0||p.jumps<2)){p.vy=p.jumps===0?-690:-625;p.jumps++;p.ground=false;p.coyote=0;p.buffer=0;p.crouch=false;sfx('jump');burst(p.x+20,p.y+p.h,8,PAPER,120);if(p.jumps===2)ring(p.x+20,p.y+p.h,MINT,50)}
 if(a.roll&&p.rollCD<=0){p.roll=.31;p.rollCD=.75;p.atkId++;p.parryWindow=0;p.dodgeWindow=auto?0:COUNTER.rollStart;if(a.left!==a.right)p.face=a.right?1:-1;sfx('roll');burst(p.x+20,p.y+58,8,PAPER)}
 p.crouch=p.roll<=0&&(a.down||!isStandingRoom());
 let axis=(a.right?1:0)-(a.left?1:0);if(axis&&p.roll<=0)p.face=axis;
 if(p.roll>0){p.vx=p.face*735;if(p.vy>100)p.vy=100}else p.vx=mix(p.vx,axis*(p.crouch?150:p.hot>0?355:310),Math.min(1,dt*(p.ground?18:10)));
 if(a.attack)doAttack(!auto&&(pressed.has('KeyJ')||pressed.has('KeyZ')));if(a.hot)activateHot();physics(p,dt);p.x=clamp(p.x,30,WW-110);p.anim+=Math.abs(p.vx)*dt/40;if(!wasGround&&p.ground){p.land=.15;burst(p.x+20,p.y+p.h,6,PAPER,100)}
 if(boss.active&&boss.hp>0)p.x=clamp(p.x,3820,5170-p.w);
 if(p.y>820)hurt(1,true);
 for(const w of walls){if(w.hp<=0)continue;const hit=(p.atk>0&&overlap(attackBox(),w))||(p.roll>0&&overlap({x:p.x-12,y:p.y,w:p.w+24,h:p.h},w));if(hit&&w.lastHit!==p.atkId){w.lastHit=p.atkId;w.hp-=p.hot>0?4:p.damage;burst(w.x+28,w.y+65,14,'#b4a0c6');sfx('hit');shake=6;if(w.hp<=0){float('路障击破！',w.x-30,w.y-25,INK,25);burst(w.x+28,w.y+65,30,'#b4a0c6',250);sfx('break');score+=80}}}
 updateEnemies(dt);updateBoss(dt);updateShots(dt);
 for(const c of coins){if(c.got)continue;if(Math.hypot(c.x-(p.x+21),c.y-(p.y+35))<48){c.got=true;score+=10;sfx('coin');burst(c.x,c.y,6,YELLOW,100)}}
 for(const c of chilis)if(!c.got&&Math.hypot(c.x-(p.x+21),c.y-(p.y+40))<50){c.got=true;p.heat=clamp(p.heat+45,0,100);float('奶力 +45',c.x,c.y-15,'#df6749',20);sfx('coin')}
 for(const b of benches)if(!b.active&&Math.abs(p.x-b.x)<80&&p.y>460){b.active=true;checkpoint=b.id;p.hp=p.maxHp;p.heat=Math.max(p.heat,80);p.inv=1;float('补给站 · 满血存档',b.x,b.y-110,'#397d69',24);say('挑一个本局强化，再继续出发！',3);ring(p.x+20,p.y+40,MINT,150);sfx('save');openUpgrade();break}
 let nz=p.x<1500?0:p.x<3780?1:2;if(nz!==zone){zone=nz;zoneT=3}
 if(p.x>450)event('first',()=>say('刀盾狗挡正面！二段跳绕背，或用 L 爆发。',3));
 if(p.x>1200)event('gap',()=>say('前面没路？空格还能再跳一次。',3));
 if(p.x>1700)event('parry',()=>say('弹幕贴近时点按攻击，精准反弹接重击。',3.5));
 if(p.x>1900)event('hot',()=>say('能量果补充奶力，按 L 爆发破墙！',3.5));
 if(p.x>2140)event('roof',()=>say('前方低顶通道，按 K 翻滚或 S 蹲行。',3));
 if(p.x>3785&&!boss.active){boss.active=true;boss.state='idle';boss.timer=1.2;boss.talk='草地牛：不许走！';boss.talkT=3;shots=[];zoneT=3;say('冲锋将至，翻滚反击；撞墙后也能出手。',4);tone(100,.4,'sawtooth',.15)}
 cam=mix(cam,clamp(p.x-(boss.active?420:370),0,WW-W),Math.min(1,dt*5));
 if(p.hot>0&&Math.random()<dt*22)particles.push({x:p.x+rnd(0,40),y:p.y+60,vx:rnd(-35,35),vy:rnd(-180,-70),life:.4,max:.4,size:rnd(4,10),col:'#f79668',rot:0});
 pressed.clear();
}
function updateFX(dt){shake=Math.max(0,shake-dt*26);for(const s of particles){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=320*dt;s.rot+=dt*3}particles=particles.filter(s=>s.life>0);for(const v of texts){v.life-=dt;v.y+=v.vy*dt}texts=texts.filter(v=>v.life>0);for(const r of rings){r.life-=dt;r.r=mix(r.r,r.max,dt*10)}rings=rings.filter(v=>v.life>0)}
function openUpgrade(){keys.clear();pressed.clear();if(auto){chooseUpgrade(checkpoint===1?'power':'guard',true);return}state='upgrade';$('upgrade')?.classList.remove('hidden');document.querySelector('[data-upgrade]')?.focus();}
function chooseUpgrade(kind,demo=false){if(!demo&&state!=='upgrade')return;if(!['power','guard','haste'].includes(kind))return;
 if(kind==='power')p.damage++;if(kind==='guard'){p.maxHp=Math.min(7,p.maxHp+1);p.hp=p.maxHp;}if(kind==='haste')p.attackScale*=.82;
 buffs.push(kind);$('upgrade')?.classList.add('hidden');state='play';pressed.clear();keys.clear();C.focus();say({power:'奶力拳 +1！下一击更有劲。',guard:'最大生命 +1！补满再出发。',haste:'攻击间隔减少 18%！连击更快。'}[kind],2.5);}
function finish(){if(state!=='play')return;state='win';$('demoBar').classList.add('hidden');$('stage').classList.remove('playing');const clean=flag&&!flagBroken;
 $('rank').textContent=clean?'无伤挑战 · 奶龙做到了':deaths===0?'一命通关 · 奶龙先锋':'闯关完成 · 越战越勇';$('winTitle').textContent=assisted?'演示通关，轮到你啦！':'奶龙，冲出包围！';
 $('stats').innerHTML=[['用时',formatTime(elapsed)],['击退梗怪',kills+' 只'],['收集星星',coins.filter(c=>c.got).length+' / '+coins.length]].map(([s,v])=>`<div class="stat"><strong>${v}</strong><span>${s}</span></div>`).join('');
 $('winText').textContent=assisted?'自动试玩或接管演示不会计入个人纪录。':`复活 ${deaths} 次 · 反弹 ${deflects} 次 · 最高 ${maxCombo} 连击。再来挑战更快或无伤通关！`;
 $('win').classList.remove('hidden');const rec={time:elapsed,score,deaths};if(!assisted&&(!best||elapsed<best.time)){best=rec;try{localStorage.setItem(SAVE,JSON.stringify(rec))}catch{}}keys.clear();pressed.clear();}

function formatTime(v){return `${Math.floor(v/60)}:${String(Math.floor(v%60)).padStart(2,'0')}`}
