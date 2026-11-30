(function(root){'use strict';
const W=720,H=720,TAU=Math.PI*2;
function random(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const UPGRADES=[
{id:'power',name:'浓缩奶球',icon:'✦',text:'奶球伤害 +25%，闪电与环绕星弹也会变强。',tag:'伤害',max:8,apply:s=>s.damage*=1.25},
{id:'speed',name:'咕嘟连发',icon:'»',text:'攻击间隔缩短 15%，更快发射自动追敌奶球。',tag:'射速',max:7,apply:s=>s.interval*=.85},
{id:'multi',name:'奶球分裂',icon:'⋔',text:'每次额外发射 1 枚奶球，扩散覆盖面增加。',tag:'弹道',max:4,apply:s=>s.projectiles++},
{id:'pierce',name:'一奶贯穿',icon:'↗',text:'每枚奶球额外穿透 1 个敌人。',tag:'穿透',max:3,apply:s=>s.pierce++},
{id:'lightning',name:'雷鸣奶泡',icon:'ϟ',text:'每 2.8 秒释放闪电，连击附近敌人；重复选择增加目标。',tag:'闪电',max:4,apply:s=>s.lightning++},
{id:'orbit',name:'星环奶弹',icon:'◉',text:'增加 1 颗绕身旋转的奶力星弹，持续撞击附近敌人。',tag:'环绕',max:3,apply:s=>s.orbits++},
{id:'health',name:'满杯续命',icon:'♥',text:'生命上限 +25，并立即恢复 35 点生命。',tag:'生存',max:4,apply:s=>s.maxHp+=25},
{id:'move',name:'奶油滑步',icon:'➜',text:'移动速度 +15%，闪避冲刺冷却缩短 0.5 秒。',tag:'机动',max:4,apply:s=>{s.move*=1.15;s.dashCD=Math.max(2,s.dashCD-.5)}},
{id:'magnet',name:'吸奶体质',icon:'◎',text:'经验吸取范围 +35，之后获取经验 +15%。',tag:'成长',max:3,apply:s=>{s.magnet+=35;s.xpGain+=.15}},
{id:'crit',name:'会心一笑',icon:'✧',text:'暴击率 +12%，暴击造成双倍伤害。',tag:'暴击',max:5,apply:s=>s.crit+=.12}
];
class Game{
constructor(seed=Date.now()){this.rng=random(seed);this.reset()}
reset(){this.state='menu';this.time=0;this.player={x:360,y:390,hp:120,inv:0,dash:0,dashTimer:0,dashX:0,dashY:-1};this.stats={damage:18,interval:.58,projectiles:1,pierce:0,lightning:0,orbits:0,maxHp:120,move:180,dashCD:5,magnet:55,xpGain:1,crit:.06};this.enemies=[];this.shots=[];this.hostile=[];this.drops=[];this.effects=[];this.level=1;this.xp=0;this.nextXp=8;this.kills=0;this.score=0;this.chosen={};this.cards=[];this.fireTimer=0;this.spawnTimer=.6;this.lightTimer=2;this.healTimer=27;this.bossSpawned=false;this.bossDefeated=false;this.bossHp=0;this.bossMax=1;this.id=0;this.message='';this.eventId=0;this.lastDir={x:0,y:-1};return this}
start(){this.reset();this.state='play';return this}
notify(text){this.message=text;this.eventId++}
pause(){if(this.state==='play'){this.state='pause';return true}if(this.state==='pause'){this.state='play';return true}return false}
needXp(){return Math.floor(8+Math.pow(this.level,1.25)*4)}
rollCards(){const pool=UPGRADES.filter(u=>(this.chosen[u.id]||0)<u.max);this.cards=[];while(this.cards.length<3&&pool.length){const i=Math.floor(this.rng()*pool.length);this.cards.push(pool.splice(i,1)[0].id)}if(!this.cards.length)this.cards=['health'];this.state='upgrade';this.notify('选择一份奶力强化')}
addXp(amount){this.xp+=amount*this.stats.xpGain;if(this.state==='play'&&this.xp>=this.nextXp){this.xp-=this.nextXp;this.level++;this.nextXp=this.needXp();this.rollCards()}}
choose(id){if(this.state!=='upgrade'||!this.cards.includes(id))return false;const u=UPGRADES.find(x=>x.id===id);u.apply(this.stats);this.chosen[id]=(this.chosen[id]||0)+1;if(id==='health')this.player.hp=Math.min(this.stats.maxHp,this.player.hp+35);this.cards=[];this.state='play';this.notify(u.name+' 已生效');if(this.xp>=this.nextXp)this.addXp(0);return true}
dash(dx=0,dy=0){const p=this.player;if(this.state!=='play'||p.dash>0)return false;if(Math.hypot(dx,dy)<.01){dx=this.lastDir.x;dy=this.lastDir.y}const d=Math.hypot(dx,dy)||1;p.dashX=dx/d;p.dashY=dy/d;p.dashTimer=.2;p.inv=Math.max(p.inv,.38);p.dash=this.stats.dashCD;this.notify('奶油滑步！');return true}
spawn(kind,boss=false){if(this.enemies.length>=90&&!boss)return null;const a=this.rng()*TAU,r=375,phase=Math.floor(this.time/30),e={id:++this.id,kind,boss,x:clamp(360+Math.cos(a)*r,16,W-16),y:clamp(360+Math.sin(a)*r,16,H-16),r:boss?37:kind==='niulai'?21:17,hp:boss?1450:(kind==='niulai'?66:34)*(1+phase*.13),maxHp:0,speed:boss?36:kind==='niulai'?39:48+phase*4,shot:1+this.rng()*2,charge:boss?4:3+this.rng()*2,mode:'walk',timer:0,dx:0,dy:0,hit:0,orbitHit:0};e.maxHp=e.hp;this.enemies.push(e);if(boss){this.bossSpawned=true;this.bossHp=e.hp;this.bossMax=e.hp;this.notify('草地牛登场 · 躲开蓄力冲锋')}return e}
hurtPlayer(amount){if(this.state!=='play'||this.player.inv>0)return false;this.player.hp=Math.max(0,this.player.hp-amount);this.player.inv=.8;this.effects.push({kind:'hurt',x:this.player.x,y:this.player.y,t:.4,max:.4,text:'−'+amount});if(this.player.hp<=0){this.state='dead';this.notify('奶龙倒下了，下次再来！')}return true}
hurtEnemy(e,amount,critical=false){if(e.hp<=0)return false;e.hp-=amount;e.hit=.14;if(e.boss)this.bossHp=Math.max(0,e.hp);this.effects.push({kind:'number',x:e.x,y:e.y-18,t:.5,max:.5,text:String(Math.round(amount)),crit:critical});if(e.hp<=0){this.kills++;this.score+=e.boss?1500:e.kind==='niulai'?40:25;this.drops.push({x:e.x,y:e.y,type:'xp',value:e.boss?35:e.kind==='niulai'?3:2});if(this.drops.length>220){const first=this.drops.shift();this.drops[0].value+=first.value||1}if(e.boss){this.bossDefeated=true;this.bossHp=0;this.hostile=[];this.notify('草地牛已击退！坚持到 3 分钟即可撤离');if(this.time>=180)this.win()}return true}return false}
win(){this.state='win';this.score+=2000;this.notify('奶龙击退了梗怪，成功突围！')}
nearest(x,y,max=Infinity,except=new Set()){let best=null,dist=max;for(const e of this.enemies){if(e.hp<=0||except.has(e.id))continue;const d=Math.hypot(e.x-x,e.y-y);if(d<dist){best=e;dist=d}}return best}
fire(){const p=this.player,target=this.nearest(p.x,p.y);if(!target)return;const angle=Math.atan2(target.y-p.y,target.x-p.x);for(let i=0;i<this.stats.projectiles;i++){const a=angle+(i-(this.stats.projectiles-1)/2)*.15,crit=this.rng()<this.stats.crit;this.shots.push({x:p.x,y:p.y,vx:Math.cos(a)*430,vy:Math.sin(a)*430,life:1.9,r:5,pierce:this.stats.pierce,damage:this.stats.damage*(crit?2:1),crit,hitIds:new Set()})}if(this.shots.length>250)this.shots.splice(0,this.shots.length-250)}
lightning(){let source=this.player;const used=new Set();for(let i=0;i<this.stats.lightning+1;i++){const target=this.nearest(source.x,source.y,250,used);if(!target)break;used.add(target.id);this.effects.push({kind:'lightning',x:source.x,y:source.y,x2:target.x,y2:target.y,t:.25,max:.25});this.hurtEnemy(target,this.stats.damage*1.4);source=target}}
update(dt,input={}){if(this.state!=='play')return;dt=clamp(dt,0,.05);this.time+=dt;const p=this.player,s=this.stats;p.inv=Math.max(0,p.inv-dt);p.dash=Math.max(0,p.dash-dt);let ix=input.x||0,iy=input.y||0;const im=Math.hypot(ix,iy);if(im>1){ix/=im;iy/=im}if(im>.01)this.lastDir={x:ix,y:iy};if(p.dashTimer>0){p.dashTimer-=dt;p.x+=p.dashX*610*dt;p.y+=p.dashY*610*dt}else{p.x+=ix*s.move*dt;p.y+=iy*s.move*dt}p.x=clamp(p.x,23,W-23);p.y=clamp(p.y,25,H-25);
if(this.time>=150&&!this.bossSpawned)this.spawn('niulai',true);if(this.time>=180&&this.bossDefeated){this.win();return}
this.spawnTimer-=dt;if(this.spawnTimer<=0&&this.time<180){const phase=Math.floor(this.time/30);this.spawn(this.rng()<.25+phase*.04?'niulai':'feidudu');if(phase>=2&&this.rng()<.35)this.spawn('feidudu');this.spawnTimer=Math.max(.34,1.15-phase*.14)}
this.healTimer-=dt;if(this.healTimer<=0){this.drops.push({x:80+this.rng()*560,y:80+this.rng()*560,type:'heal',value:24});this.healTimer=30;this.notify('狗奶补给出现 · 靠近恢复生命')}
this.fireTimer-=dt;if(this.fireTimer<=0){this.fire();this.fireTimer=s.interval}if(s.lightning){this.lightTimer-=dt;if(this.lightTimer<=0){this.lightning();this.lightTimer=2.8}}
for(const e of this.enemies){if(e.hp<=0)continue;e.hit=Math.max(0,e.hit-dt);e.orbitHit=Math.max(0,e.orbitHit-dt);let dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;e.charge-=dt;
if(e.kind==='niulai'&&e.mode==='walk'&&e.charge<=0){e.mode='warning';e.timer=e.boss?1.1:.8;e.dx=dx/d;e.dy=dy/d;e.charge=e.boss?5:5.5}
if(e.mode==='warning'){e.timer-=dt;if(e.timer<=0){e.mode='charge';e.timer=e.boss?.8:.55}}
else if(e.mode==='charge'){e.x+=e.dx*(e.boss?340:280)*dt;e.y+=e.dy*(e.boss?340:280)*dt;e.timer-=dt;if(e.timer<=0)e.mode='walk'}
else{const stop=e.kind==='feidudu'&&d<210;if(!stop){e.x+=dx/d*e.speed*dt;e.y+=dy/d*e.speed*dt}}
e.x=clamp(e.x,12,W-12);e.y=clamp(e.y,12,H-12);
if(e.kind==='feidudu'||e.boss){e.shot-=dt;if(e.shot<=0){const base=Math.atan2(p.y-e.y,p.x-e.x),count=e.boss?9:1;for(let k=0;k<count;k++){const a=e.boss?base+(k-(count-1)/2)*.31:base;this.hostile.push({x:e.x,y:e.y,vx:Math.cos(a)*(e.boss?118:96),vy:Math.sin(a)*(e.boss?118:96),r:e.boss?6:5,life:7})}e.shot=e.boss?2.6:3.3+this.rng()*1.2}}
if(distance(e,p)<e.r+12)this.hurtPlayer(e.boss?24:12);if(this.state!=='play')return;
if(s.orbits&&e.orbitHit<=0){for(let i=0;i<s.orbits;i++){const a=this.time*2.6+i*TAU/s.orbits,o={x:p.x+Math.cos(a)*66,y:p.y+Math.sin(a)*66};if(distance(e,o)<e.r+12){this.hurtEnemy(e,s.damage*.85);e.orbitHit=.4;break}}}}
for(const b of this.shots){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;for(const e of this.enemies){if(e.hp<=0||b.hitIds.has(e.id)||b.life<=0)continue;if(distance(b,e)<e.r+b.r){b.hitIds.add(e.id);this.hurtEnemy(e,b.damage,b.crit);b.pierce--;if(b.pierce<0)b.life=0}}}this.shots=this.shots.filter(b=>b.life>0&&b.x>-30&&b.x<W+30&&b.y>-30&&b.y<H+30);
for(const b of this.hostile){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(distance(b,p)<b.r+10){if(this.hurtPlayer(9))b.life=0;if(this.state!=='play')return}}this.hostile=this.hostile.filter(b=>b.life>0&&b.x>-20&&b.x<W+20&&b.y>-20&&b.y<H+20).slice(-300);
this.enemies=this.enemies.filter(e=>e.hp>0);for(const d of this.drops){const dist=distance(d,p),range=d.type==='heal'?38:s.magnet;if(dist<range){const speed=dist<22?0:240;d.x+=(p.x-d.x)/(dist||1)*speed*dt;d.y+=(p.y-d.y)/(dist||1)*speed*dt;if(dist<24){d.dead=true;if(d.type==='heal'){p.hp=Math.min(s.maxHp,p.hp+d.value);this.notify('狗奶补给 +24 生命')}else this.addXp(d.value);if(this.state!=='play')break}}}this.drops=this.drops.filter(d=>!d.dead);for(const f of this.effects)f.t-=dt;this.effects=this.effects.filter(f=>f.t>0).slice(-100)}
}
const api={Game,UPGRADES,W,H,clamp,distance,random};if(typeof module!=='undefined')module.exports=api;root.MilkSurvivor=api;
})(typeof globalThis!=='undefined'?globalThis:this);
