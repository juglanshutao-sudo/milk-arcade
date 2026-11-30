// Canvas presentation only. All collisions, clocks and progression live in game.js.
const ADVENTURE_PALETTE={ink:'#214f42',coral:'#f18465'};
const zoneNames=['奶油原野','梗怪哨站','草地牛山谷'];
function rr(x,y,w,h,r=10,fill=PAPER,stroke=INK,lw=3){if(w<=0||h<=0)return;g.beginPath();g.roundRect(x,y,w,h,Math.min(r,Math.abs(w)/2,Math.abs(h)/2));if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}}
function ellipse(x,y,rx,ry,fill,stroke=null,lw=3){if(rx<=0||ry<=0)return;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}}
function line(x,y,xx,yy,col=INK,lw=3){g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.strokeStyle=col;g.lineWidth=lw;g.lineCap='round';g.stroke()}
function path(pts,fill,stroke=INK,lw=3){g.beginPath();pts.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.lineJoin='round';g.stroke()}}
function txt(s,x,y,size=20,col=INK,align='left',weight=800){g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';g.font=`${weight} ${size}px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif`;g.fillText(String(s),x,y)}
function star(x,y,r,col=YELLOW,rotation=0){const ps=[];for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2+rotation,rad=i%2?r*.46:r;ps.push([x+Math.cos(a)*rad,y+Math.sin(a)*rad])}path(ps,col,ADVENTURE_PALETTE.ink,1.5)}
function heart(x,y,full=true,s=1){g.save();g.translate(x,y);g.scale(s,s);g.beginPath();g.moveTo(0,9);g.bezierCurveTo(-26,-7,-11,-25,0,-12);g.bezierCurveTo(11,-25,26,-7,0,9);g.fillStyle=full?ADVENTURE_PALETTE.coral:'#dedecb';g.fill();g.strokeStyle=full?'#be7564':'#b9c2ad';g.lineWidth=2;g.stroke();if(full)line(-10,-10,-7,-13,'#fff1db',2.5);g.restore()}
function label(s,x,y,w,fill=YELLOW,angle=0){g.save();g.translate(x,y);g.rotate(angle);rr(-w/2+2,-17,w,36,11,'#36554a20',null);rr(-w/2,-22,w,36,11,fill,ADVENTURE_PALETTE.ink,1.5);txt(s,0,-4,15,ADVENTURE_PALETTE.ink,'center');g.restore()}
function adMixColor(a,b,n){const ac=a.slice(1).match(/../g).map(v=>parseInt(v,16)),bc=b.slice(1).match(/../g).map(v=>parseInt(v,16));return '#'+ac.map((v,i)=>Math.round(v+(bc[i]-v)*n).toString(16).padStart(2,'0')).join('')}
function bush(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);g.beginPath();g.moveTo(-57,0);g.bezierCurveTo(-74,-29,-42,-54,-20,-31);g.bezierCurveTo(-26,-74,27,-77,30,-36);g.bezierCurveTo(58,-57,83,-22,61,0);g.closePath();g.fillStyle='#a3c6a5';g.fill();g.strokeStyle='#779d7e';g.lineWidth=1.5;g.stroke();line(-12,-5,-12,-25,'#729b78',2);line(-12,-18,-24,-27,'#729b78',2);line(32,-8,40,-27,'#729b78',2);g.restore()}
function adMushroom(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);rr(-6,-19,12,23,5,'#fff2c9','#b7ad85',1.2);g.beginPath();g.moveTo(-23,-17);g.quadraticCurveTo(-17,-50,3,-43);g.quadraticCurveTo(22,-43,27,-17);g.closePath();g.fillStyle='#e2a28b';g.fill();g.strokeStyle='#bb8b73';g.lineWidth=1.5;g.stroke();ellipse(-8,-30,4,3,'#fff3d5');ellipse(11,-28,3,4,'#fff3d5');line(-18,-17,22,-17,'#f6dbc0',3);g.restore()}
function adFlag(x,y,height=125,col='#df8975'){line(x,y,x,y-height,'#8c9e7d',4);ellipse(x,y-height-4,4,4,'#f0c967');const sway=quietMotion.matches?0:Math.sin(t*2+x*.005)*4;path([[x+1,y-height],[x+43,y-height+8+sway],[x+33,y-height+25+sway],[x+1,y-height+25]],col,'#a9a57c',1.2)}
const fieldInk = {
  pine: '#153e38', oat: '#f8f0d3',
  gold: '#f5bd45', rust: '#b8432b', aqua: '#136965'
};
const quietMotion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : {matches:false};
const compactView = typeof matchMedia === 'function' ? matchMedia('(max-width: 700px)') : {matches:false};
const portraitView = typeof matchMedia === 'function' ?
  matchMedia('(max-width: 700px) and (orientation: portrait)') : {matches:false};
function fitAdventureCanvas() {
  // Physics and the world map retain their authored 1280 coordinate system.
  const targetWidth=portraitView.matches?H:W;
  if(C.width!==targetWidth)C.width=targetWidth;
  if(C.height!==H)C.height=H;
}
fitAdventureCanvas();
function redrawAfterOrientation() {
  fitAdventureCanvas();
  if(p&&!document.hidden&&state!=='menu')render();
}
if(portraitView.addEventListener)portraitView.addEventListener('change',redrawAfterOrientation);
else if(portraitView.addListener)portraitView.addListener(redrawAfterOrientation);
const fieldThemes = [
  {sky:'#efeccd', sun:'#e8b960', ridge:'#b4c7a8', fold:'#88ac89', field:'#719e79', stroke:'#678c75'},
  {sky:'#e2ebda', sun:'#e3bd8d', ridge:'#abc6b4', fold:'#85ada0', field:'#669991', stroke:'#6e9183'},
  {sky:'#f3ddbf', sun:'#de8c61', ridge:'#cab5a0', fold:'#a9a691', field:'#848f79', stroke:'#948877'}
];
function fieldTheme(camera) {
  const gates = [1100, 3240];
  const start = camera < gates[1] ? 0 : 1;
  const amount = clamp((camera - gates[start]) / 420, 0, 1);
  if (amount <= 0) return fieldThemes[start];
  if (amount >= 1) return fieldThemes[start + 1];
  const colors = {};
  for (const key of Object.keys(fieldThemes[start])) {
    colors[key] = adMixColor(fieldThemes[start][key], fieldThemes[start + 1][key], amount);
  }
  return colors;
}
// A registered two-ink ridge: the small off-register outline follows the same silhouette.
function ridge(camera, speed, base, height, color, contour, rocky = false) {
  const span = rocky ? 328 : 426;
  const offset = camera * speed;
  const first = Math.floor(offset / span) - 1;
  const end = Math.ceil((offset + W) / span) + 1;
  function trace(down) {
    const y = base + down;
    g.moveTo(first * span - offset, y);
    for (let i = first; i < end; i++) {
      const x = i * span - offset;
      const tall = height * (.76 + .23 * Math.cos(i * 2.54 + speed));
      if (rocky) {
        g.lineTo(x + span * .27, y - tall * .83);
        g.lineTo(x + span * .48, y - tall);
        g.lineTo(x + span * .66, y - tall * .46);
        g.lineTo(x + span, y);
      } else {
        g.bezierCurveTo(x + span * .32, y - tall * 1.65,
                        x + span * .68, y - tall * .7, x + span, y);
      }
    }
  }
  g.beginPath(); trace(0);
  g.lineTo(end * span - offset, H); g.lineTo(first * span - offset, H);
  g.closePath(); g.fillStyle = color; g.fill();
  g.save();
  g.strokeStyle = contour; g.lineWidth = 1.8;
  for (const depth of [9, 21]) { g.beginPath(); trace(depth); g.stroke(); }
  g.restore();
}
function windmill(x, foot, size, rotation) {
  g.save(); g.translate(x, foot); g.scale(size, size);
  path([[-29,0],[-15,-106],[12,-106],[25,0]],'#9baa83',null);
  path([[-23,-102],[0,-126],[23,-102]],'#7e9676',null);
  g.translate(0,-98); g.rotate(rotation);
  for (let i=0;i<4;i++) {
    line(0,0,66,-15,'#849972',2.4);
    path([[13,-5],[63,-16],[68,-6],[33,6]],'#a6af88','#8c9f79',1);
    g.rotate(Math.PI/2);
  }
  ellipse(0,0,5,5,'#768f71'); g.restore();
}
function lookout(x, foot, size) {
  g.save(); g.translate(x,foot); g.scale(size,size);
  for (const lean of [-1,1]) {
    line(lean*39,0,lean*23,-129,'#71988a',5);
    line(lean*27,-78,-lean*36,-13,'#84a79a',4);
  }
  path([[-41,-127],[-37,-164],[40,-164],[36,-127]],'#89aa98',null);
  path([[-54,-165],[2,-197],[51,-165]],'#688e80',null);
  line(0,-194,0,-225,'#709485',3);
  path([[1,-222],[35,-217],[2,-207]],'#c19477',null); g.restore();
}
function canyon(x,foot,size) {
  g.save(); g.translate(x,foot); g.scale(size,size);
  const profile = [[-109,0],[-80,-57],[-55,-72],[-53,-111],[-37,-118],[-30,-170],[8,-175],[15,-137],[33,-131],[38,-78],[69,-61],[96,0]];
  path(profile,'#bbac93',null);
  path([[-34,-161],[-30,-170],[8,-175],[13,-148],[-6,-144]],'#ddc2a0',null);
  for (const [x1,y1,x2,y2] of [[-49,-102,23,-109],[-36,-115,10,-123],[-72,-55,52,-65],[-29,-151,6,-157]]) {
    line(x1,y1,x2,y2,'#a89984',2.5);
  }
  g.restore();
}
function background(menu=false) {
  const camera = menu ? 160 : cam;
  const colors = fieldTheme(camera);
  g.fillStyle = colors.sky; g.fillRect(0,0,W,H);
  const sx = 960-camera*.045;
  ellipse(sx+3,175,71,71,'#fbebc5');
  ellipse(sx,171,71,71,colors.sun);
  // Horizontal ink cuts define the sun's lower edge.
  g.save(); g.beginPath(); g.arc(sx,171,71,0,Math.PI*2); g.clip();
  for(let row=0;row<8;row++) {
    const y=188+row*7;
    line(sx-72,y,sx+72,y,colors.sky,1.5+row*.25);
  }
  g.restore();
  for (let i=0;i<7;i++) {
    const x=((i*237+130-camera*.075)%1660+1660)%1660-180;
    const y=151+(i%3)*37;
    line(x,y,x+45+(i%4)*20,y,'#fff8df',3);
    line(x+16,y+7,x+59,y+7,'#fff8df',1.8);
  }
  ridge(camera,.13,449,137,colors.ridge,colors.sky);
  const horizon = camera*.32;
  windmill(405-horizon,486,.74,quietMotion.matches ? -.4 : -.4+t*.1);
  windmill(730-horizon,485,.45,quietMotion.matches ? .3 : .3+t*.1);
  lookout(1310-horizon,485,.75);
  lookout(1580-horizon,487,.45);
  canyon(1730-horizon,493,1.08);
  canyon(2170-horizon,490,.84);
  canyon(2500-horizon,500,1.5);
  ridge(camera,.36,518,96,colors.fold,colors.ridge,camera>3220);
  ridge(camera,.52,600,78,colors.field,colors.fold,camera>3280);
}
function adBottle(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);rr(-10,-28,20,33,5,'#fff9e5','#9fae8c',1.4);rr(-7,-35,14,9,3,'#92b69a',null);rr(-9,-16,18,12,2,'#bad8af',null);star(0,-10,4,'#f6ce63');g.restore()}
function trailPost(x,y,caption) {
  if (x+130<cam||x-130>cam+W) return;
  const width=caption.length*18+33;
  line(x,y+10,x,599,'#988865',5);
  path([[x-width/2,y-14],[x+width/2,y-14],[x+width/2+12,y],[x+width/2,y+14],[x-width/2,y+14]],'#ddd1a5','#9c956f',1.5);
  txt(caption,x,y,16,'#596952','center');
}
function printGround(surface) {
  const {x,y,w,h}=surface;
  const start=Math.max(x,cam-20), end=Math.min(x+w,cam+W+20);
  g.fillStyle='#345c51'; g.fillRect(x,y,w,h);
  g.fillStyle='#57816a'; g.fillRect(x,y+12,w,17);
  g.fillStyle='#f0d798'; g.fillRect(x,y+4,w,8);
  g.fillStyle='#294e41'; g.fillRect(x,y,w,4);
  const firstHatch=Math.ceil((start+14)/39)*39;
  for(let hx=firstHatch;hx<end-10;hx+=39) {
    line(hx,y+17,hx-8,y+24,'#82a27e',1.6);
  }
  const cell=111, first=Math.floor(start/cell);
  g.save(); g.beginPath(); g.rect(x,y+30,w,h-30); g.clip(); g.strokeStyle='#4f7664'; g.lineWidth=2;
  for(let row=0;row<3;row++) {
    g.beginPath();
    for(let i=first-1;i<=Math.ceil(end/cell)+1;i++) {
      const hx=i*cell, hy=y+40+row*28+Math.sin(i*1.72+row)*9;
      if (i===first-1) g.moveTo(hx,hy);
      else g.quadraticCurveTo(hx-cell*.45,hy+13,hx,hy);
    }
    g.stroke();
  }
  g.restore();
}
function drawWorld(){
 g.save();g.translate(-cam,0);
 if(window.AdventurePractice?.active) {
   // Target and distance ticks belong to this arena, with a single unobstructed firing lane.
   const x=840, y=410;
   line(x,y+40,x,599,'#9ead88',4);
   for (const [radius,fill] of [[42,'#d4cea5'],[30,'#b3c3a2'],[16,'#d4cea5'],[5,'#b49a72']]) {
     ellipse(x,y,radius,radius,fill);
   }
   for (const ground of solids) if (ground.y===FLOOR) printGround(ground);
   for(let mark=340;mark<=840;mark+=50) {
     const major=(mark-340)%100===0;
     line(mark,603,mark,major?615:610,'#e6d9a0',2);
   }
   g.restore(); return;
 }
 for(let i=0;i<27;i++) {
   const x=i*219+75;
   if(x<cam-100||x>cam+W+100)continue;
   if(x<1480) {
     if(i%2===0)bush(x,599,.46);
     else adMushroom(x,598,.72);
   } else if(x<3700 && i%2===0) {
     adFlag(x,599,94,'#bc8e68');
   } else if(x>3700) {
     path([[x-28,600],[x-10,578],[x+4,575],[x+23,600]],'#a29c7d',null);
     line(x-11,588,x+5,582,'#d8c9a1',1.6);
   }
 }
 trailPost(274,486,'向右出发');
 trailPost(1065,329,'二段跳');
 trailPost(1809,288,'反弹弹幕');
 trailPost(2315,384,'翻滚穿过');
 trailPost(2875,389,'二段跳');
 // Narrow striped posts show the two bounds of the boss arena.
 for(const x of [3816,5170]) {
   if(x<cam-100||x>cam+W+100)continue;
   path([[x-8,599],[x-5,444],[x+4,439],[x+8,599]],'#678779',null);
   for(let y=458;y<545;y+=21)line(x-4,y+6,x+4,y,'#f1d59c',5);
   adFlag(x,444,61,'#c6805b');
 }
 for(const s of solids) {
   if(s.x+s.w<cam-35||s.x>cam+W+35)continue;
   if(s.y===600) { printGround(s); continue; }
   if(s.roof) {
     g.fillStyle='#355f53';g.fillRect(s.x,s.y,s.w,s.h);
     g.fillStyle='#385c50';g.fillRect(s.x,s.y+s.h-6,s.w,6);
     for(let x=s.x+8;x<s.x+s.w;x+=36) {
       path([[x,s.y+s.h-6],[x+15,s.y+s.h-6],[x+22,s.y+s.h],[x+7,s.y+s.h]],'#edc475',null);
     }
   }else {
     path([[s.x,s.y],[s.x+s.w,s.y],[s.x+s.w-5,s.y+s.h-4],[s.x+10,s.y+s.h],[s.x,s.y+s.h-5]],'#365e52','#25483f',2);
     for(let x=s.x+19;x<s.x+s.w-9;x+=34)line(x,s.y+10,x-6,s.y+15,'#a3b695',2);
   }
   g.fillStyle='#f0d798';g.fillRect(s.x,s.y,s.w,7);
   line(s.x,s.y,s.x+s.w,s.y,'#35574c',3);
 }
 for(const [x,width] of [[1320,160],[2930,170]]) {
   if(x+width<cam||x>cam+W)continue;
   g.fillStyle='#a4b4a2';g.fillRect(x,628,width,H-628);
   for(let row=0;row<5;row++) {
     for(let i=0;i<3;i++) {
       const left=x+6+i*46+(row%2)*9;
       line(left,641+row*14,left+24,641+row*14,'#c8d0b3',2);
     }
   }
 }
 for(const w of walls){if(w.hp<=0||w.x+w.w<cam-40||w.x>cam+W+40)continue;rr(w.x,w.y,w.w,w.h,7,'#d6c299','#a28e69',2);for(let j=1;j<4;j++)line(w.x+2,w.y+j*w.h/4,w.x+w.w-2,w.y+j*w.h/4,'#b9a47c',2);line(w.x+w.w*.52,w.y+3,w.x+w.w*.35,w.y+37,'#9b8765',2.5);line(w.x+w.w*.35,w.y+37,w.x+w.w*.68,w.y+59,'#9b8765',2.5);line(w.x+w.w*.68,w.y+59,w.x+w.w*.3,w.y+101,'#9b8765',2.5);star(w.x+w.w/2,w.y+63,10,'#f1cc65');txt('可击碎',w.x+w.w/2,w.y-15,12,'#8b8063','center');if(w.hp<(w.max||4))line(w.x+4,w.y+80,w.x+w.w-7,w.y+35,'#9b8765',2)}
 for(const b of benches){if(b.x<cam-180||b.x>cam+W+180)continue;line(b.x-28,b.y,b.x-28,b.y-38,'#8a9c75',5);line(b.x+45,b.y,b.x+45,b.y-38,'#8a9c75',5);rr(b.x-43,b.y-43,104,13,4,'#bcd1a4','#849b75',1.5);rr(b.x-43,b.y-79,104,29,7,'#c5dab4','#91aa7f',1.5);txt('休息站',b.x+9,b.y-64,15,'#52744d','center');adBottle(b.x+90,b.y-7,1.15);if(b.active)label('已保存进度 ✓',b.x+8,b.y-119,138,'#c4dfb5',-.035);else{g.save();g.globalAlpha=.6+.2*Math.sin(t*3);star(b.x+8,b.y-114,10,'#f8dfa1',t*.3);g.restore();txt('靠近回血 / 存档',b.x+8,b.y-142,12,'#668960','center',650)}}
 // This gate stays visible after the boss falls; entering it ends the level.
 const open=boss.hp<=0;rr(5368,347,158,253,69,'#adc19a','#7f9d78',3);rr(5384,363,126,237,57,open?'#f4e5ad':'#d5d8b4','#91a583',1.5);if(open){const glow=g.createLinearGradient(5380,380,5500,600);glow.addColorStop(0,'#fff9d5');glow.addColorStop(1,'#e9ce7b');g.fillStyle=glow;g.beginPath();g.roundRect(5394,377,106,223,49);g.fill();for(let i=0;i<4;i++){const fy=421+(i*43+t*18)%150;star(5411+(i%2)*63,fy,4,'#fff6cb',t*.5)}}txt(open?'终 点':'出口',5447,449,29,open?'#8b8153':'#8f9b7a','center');txt(open?'→':'击败草地牛',5447,499,open?43:13,open?'#9a8a51':'#91a080','center');adFlag(5346,600,194,'#e6b189');adFlag(5550,600,194,'#c5b375');
 for(const c of coins){if(c.got||c.x<cam-40||c.x>cam+W+40)continue;const y=c.y+Math.sin(t*3+c.seed)*4;ellipse(c.x+1,y+3,13,14,'#927e4e18');ellipse(c.x,y,12,14,'#f2cd67','#bc9d4c',1.8);ellipse(c.x-1,y-1,8.5,10.5,null,'#ffedaa',1.7);star(c.x,y,5,'#e0ae44');}
 for(const c of chilis){if(c.got||c.x<cam-40||c.x>cam+W+40)continue;g.save();g.translate(c.x,c.y+Math.sin(t*3)*5);g.save();g.globalAlpha=.23;ellipse(0,0,23+Math.sin(t*4)*2,23,'#f2d48a');g.restore();ellipse(0,0,15,16,'#e6ac72','#bf9361',1.8);ellipse(-5,-5,4,5,'#f9d99c');line(0,-14,3,-24,'#8ca16a',2.5);g.save();g.translate(6,-21);g.rotate(-.5);ellipse(0,0,7,3.5,'#9dbd7e');g.restore();star(1,2,6,'#f8e1a0');txt('能量果',0,-37,11,'#a38b58','center');g.restore()}
 g.restore();
}
function drawHero(x,y,scale=1,mode='normal',face=1,anim=0,attack=0,roll=0){
 g.save();g.translate(x,y);g.scale(scale*face,scale);const actor=mode!=='menu'&&mode!=='portrait',hot=mode==='hot',running=actor&&p&&Math.abs(p.vx)>20,air=actor&&p&&!p.ground,land=actor&&p?clamp((p.land||0)/.15,0,1):0;
 if(roll>0){g.translate(0,17);g.save();g.globalAlpha=.36;ellipse(0,0,30,27,hot?'#efaa73':'#f3d87f');g.restore();g.rotate(quietMotion.matches?-.28:-face*t*24);MilkArt.draw(g,'hero',-28,-32,56,64);g.restore();return}
 const bob=mode==='menu'?Math.sin(t*2)*1.5:running&&p.ground?-Math.abs(Math.sin(anim*2))*3:0;
 const squeeze=mode==='crouch'?.64:land>.01?1-land*.16:air?(p.vy<0?1.07:.95):1;
 const breadth=mode==='crouch'?1.1:land>.01?1+land*.13:air?(p.vy<0?.94:1.04):1;
 g.translate(0,33+bob);g.rotate(mode==='menu'?Math.sin(t*1.1)*.02:running?Math.sin(anim*2)*.026:0);g.scale(breadth,squeeze);
 if(hot){g.save();g.globalAlpha=.4;ellipse(0,-34,32,39,'#f2cc6b');g.restore()}
 MilkArt.draw(g,'hero',-33,-83,66,85);
 if(mode==='hurt'){g.save();g.globalAlpha=.14;ellipse(0,-34,25,32,'#f6bd94');g.restore()}
 if(attack>0){g.save();g.globalAlpha=clamp(attack*5,0,1);g.beginPath();g.arc(4,-32,54,-1.04,.98);g.strokeStyle=hot?'#eeb478':'#f5db8e';g.lineWidth=9;g.stroke();g.beginPath();g.arc(4,-32,61,-.82,.74);g.strokeStyle='#fff6cc';g.lineWidth=3;g.stroke();g.restore()}
 g.restore();
}
function bubble(s,x,y,wmax=330,fill=PAPER){if(!s)return;g.save();g.font='750 17px "Microsoft YaHei","Noto Sans CJK SC",sans-serif';const w=Math.min(wmax,g.measureText(s).width+28);rr(x-w/2+2,y-17,w,38,12,'#41624d22',null);rr(x-w/2,y-20,w,38,12,fill,'#8fa68b',1.4);path([[x-10,y+17],[x-5,y+28],[x+8,y+17]],fill,'#8fa68b',1.2);line(x-8,y+17,x+6,y+17,fill,3);txt(s,x,y-1,Math.min(16,(w-20)/s.length),ADVENTURE_PALETTE.ink,'center',750);g.restore()}
// The silhouettes follow the local MilkArt source crops, in percent. Draw all parts in
// the source aspect ratio so ears, hooves and gaps stay registered at any actor size.
const actorArt = {
  dog: {ratio:696/428, foot:99, homeFace:-1},
  penguin: {ratio:335/728, foot:99, homeFace:-1},
  crisp100: {
    ratio:720/965, foot:96, homeFace:0,
    outline:[[8,1],[12,3],[30,9],[51,10],[67,9],[87,2],[89,2],[87,12],[85,19],[90,28],[92,40],[93,48],[97,59],[97,69],[94,76],[87,82],[80,85],[76,93],[73,95],[63,95],[60,90],[43,90],[40,94],[36,96],[28,96],[24,94],[21,90],[20,85],[12,81],[7,77],[4,71],[3,65],[4,58],[7,51],[6,44],[6,36],[8,29],[11,21],[10,14]]
  },
  grassCow: {
    ratio:390/490, foot:98, homeFace:0,
    outline:[[11,12],[16,10],[29,11],[37,7],[48,3],[51,2],[57,4],[66,7],[72,11],[83,10],[92,10],[89,15],[84,18],[77,20],[79,28],[80,43],[79,47],[88,49],[95,51],[97,54],[95,59],[91,67],[88,67],[86,64],[88,59],[83,59],[83,68],[87,75],[92,80],[90,91],[89,97],[83,97],[81,94],[82,87],[73,85],[62,86],[49,87],[34,85],[22,85],[19,87],[18,95],[17,98],[11,98],[10,93],[8,82],[10,77],[17,70],[18,61],[15,60],[16,65],[14,68],[10,66],[6,59],[3,56],[4,52],[8,50],[17,48],[21,46],[20,40],[21,33],[22,24],[24,20],[19,19],[14,17]]
  },
  banana: {
    ratio:470/590,foot:96,homeFace:0,
    outline:[[28,5],[29,3],[38,2],[40,4],[43,13],[51,16],[59,19],[64,24],[69,30],[72,40],[76,46],[81,49],[86,57],[89,66],[90,78],[89,86],[94,88],[92,91],[81,92],[76,90],[77,87],[81,86],[82,78],[80,68],[77,63],[74,60],[71,58],[71,68],[78,75],[78,78],[74,79],[70,77],[67,78],[62,83],[60,87],[62,91],[62,94],[59,96],[52,96],[49,94],[46,91],[40,91],[38,95],[33,96],[27,95],[25,92],[26,86],[28,81],[23,76],[18,78],[16,77],[18,73],[22,69],[22,61],[17,54],[15,57],[13,66],[13,77],[15,86],[19,89],[19,92],[14,94],[8,93],[7,90],[9,87],[7,81],[5,73],[5,66],[6,57],[9,51],[14,48],[20,45],[21,35],[23,26],[27,19],[30,16],[30,11]]
  },
  kangaroo: {
    ratio:580/868,foot:100,homeFace:1,
    outline:[[0,62],[3,57],[10,47],[15,39],[20,29],[25,19],[29,12],[29,8],[32,6],[37,5],[41,7],[45,7],[48,4],[52,2],[57,2],[59,4],[59,7],[64,7],[69,9],[74,12],[80,17],[90,19],[95,21],[91,24],[85,26],[74,28],[69,31],[70,39],[71,50],[73,61],[74,77],[75,91],[76,100],[3,100],[4,85],[6,78],[2,74]]
  },
  knightCat: {
    ratio:730/905,foot:96,homeFace:-1,
    outline:[[12,0],[17,0],[17,13],[21,6],[29,3],[40,1],[47,2],[52,7],[55,14],[55,23],[54,29],[60,31],[64,36],[73,40],[83,47],[92,55],[98,67],[100,75],[96,77],[87,76],[77,73],[70,68],[64,64],[63,74],[61,81],[58,82],[55,78],[50,76],[49,86],[51,91],[48,95],[41,96],[37,93],[38,87],[36,81],[36,78],[26,79],[24,87],[19,91],[11,91],[10,89],[13,85],[15,78],[14,74],[17,67],[17,63],[9,66],[12,59],[15,52],[12,51],[12,47],[6,46],[5,42],[7,39],[11,36],[6,36],[4,34],[6,32],[12,32]]
  },
  feidudu: {
    ratio:1,foot:95,homeFace:-1,
    outline:[[0,51],[17,50],[19,49],[19,44],[20,43],[21,49],[36,48],[39,44],[44,42],[45,39],[39,37],[35,34],[34,31],[35,27],[39,24],[42,21],[43,15],[44,6],[46,1],[49,0],[51,5],[51,13],[57,12],[62,8],[68,4],[74,1],[76,2],[77,5],[73,11],[66,17],[61,20],[63,24],[61,33],[63,38],[65,43],[78,44],[92,42],[93,44],[94,55],[92,57],[86,56],[80,52],[72,51],[69,53],[67,60],[64,66],[63,72],[65,88],[67,93],[65,95],[53,95],[52,93],[52,81],[50,76],[49,83],[48,91],[44,93],[35,93],[33,91],[35,88],[39,87],[40,75],[39,68],[39,60],[37,59],[34,62],[30,63],[25,62],[23,60],[22,54],[18,55],[12,54],[0,54]]
  },
  niulai: {
    ratio:400/735,foot:98,homeFace:0,
    outline:[[20,4],[21,2],[23,3],[24,6],[30,10],[36,9],[44,7],[54,7],[62,9],[68,10],[74,6],[76,2],[78,2],[78,5],[74,9],[70,12],[80,12],[78,15],[74,18],[70,20],[69,25],[67,30],[75,32],[82,35],[87,40],[91,49],[93,56],[94,63],[92,65],[90,65],[90,61],[87,64],[85,62],[85,58],[79,55],[74,51],[75,59],[77,67],[76,78],[73,91],[76,95],[77,97],[72,98],[60,98],[58,95],[57,91],[55,82],[50,72],[46,77],[43,86],[40,93],[39,97],[36,98],[20,98],[20,96],[24,92],[24,87],[22,78],[21,67],[21,54],[22,48],[18,53],[12,59],[11,65],[8,65],[8,61],[6,64],[5,62],[6,55],[8,49],[11,43],[15,38],[22,34],[30,32],[29,27],[27,22],[28,19],[22,19],[17,16],[16,13],[23,13],[27,14],[24,10]]
  }
};
function traceOutline(points,x,y,w,h) {
  const p=points[0];
  g.moveTo(x+w*p[0]/100,y+h*p[1]/100);
  for(let i=1;i<points.length;i++) {
    g.lineTo(x+w*points[i][0]/100,y+h*points[i][1]/100);
  }
  g.closePath();
}
function cutout(key,bodyW,bodyH,facing) {
  const art=actorArt[key];
  const h=Math.min(bodyH*1.17,bodyW*1.2/art.ratio), w=h*art.ratio;
  const x=-w/2, y=-h*art.foot/100;
  g.save();
  if(art.homeFace && facing!==art.homeFace)g.scale(-1,1);
  if(art.outline) {
    g.beginPath(); traceOutline(art.outline,x,y,w,h);
    g.strokeStyle='#314f4270';g.lineWidth=1.6;g.lineJoin='round';g.stroke();
    g.clip();
  }
  MilkArt.draw(g,key,x,y,w,h);
  g.restore();
}
function chargeMarker(x,y,size) {
  path([[x,y-size*.62],[x+size*.59,y+size*.43],[x-size*.59,y+size*.43]],'#df5c32',fieldInk.pine,2);
  line(x,y-size*.28,x,y+size*.06,'#fff7dc',size*.11);
  ellipse(x,y+size*.26,size*.07,size*.07,'#fff7dc');
}
function drawEnemy(e) {
  if(e.hp<=0)return;
  const x=e.x+e.w/2-cam, foot=e.y+e.h;
  const wind=e.wind>0, dash=e.dash>0, stunned=e.stun>0;
  const art=actorArt[e.art], spriteH=Math.min(e.h*1.17,e.w*1.2/art.ratio);
  g.save();g.translate(x,foot);
  ellipse(0,3,e.w*.49,e.ground?4:2.5,'#214b414d');
  if(wind||dash) {
    const from=e.face*(e.w/2+4), to=from+e.face*(wind?58:30);
    line(from,-3,to,-3,fieldInk.rust,4);
    path([[to,-3],[to-e.face*12,-10],[to-e.face*12,3]],fieldInk.rust,null);
  }
  g.save();
  if(wind) {
    const preload=clamp(1-e.wind/.55,0,1);
    g.translate(-e.face*preload*5,0);g.scale(1+preload*.12,1-preload*.12);
  }else if(dash) {
    g.rotate(e.face*.13);
  }else if(stunned && !quietMotion.matches) {
    g.rotate(Math.sin(t*13)*.055);
  }else if(e.ground && !quietMotion.matches) {
    g.rotate(Math.sin(t*6+e.x*.01)*.025);
  }
  if(e.flash>0)g.globalAlpha=.77;
  cutout(e.art,e.w,e.h,e.face);
  g.restore();
  if(wind||dash) {
    chargeMarker(0,-spriteH-(portraitView.matches?20:16),portraitView.matches?35:26);
  }else if(stunned) {
    star(0,-spriteH-10,7,fieldInk.gold,0);
  }else{
    path([[0,-spriteH-6],[5,-spriteH-12],[-5,-spriteH-12]],'#cb5839',null);
    if(Math.abs(p.x-e.x)<(portraitView.matches?600:370)&&!e.bubbleT)txt(MilkArt.names[e.art].split(' · ')[0],0,-spriteH-25,portraitView.matches?27:16,fieldInk.pine,'center',800);
  }
  if(e.hp<e.maxHp)meter(-e.w/2,9,e.w,4,e.hp/e.maxHp,fieldInk.rust,'#e1d5b4');
  g.restore();
  if(e.bubbleT>0 && !wind && !dash)bubble(e.bubble,x,e.y-48,210,'#fff3d8');
}
function drawBoss(){
 if(!boss.active&&p.x<3300)return;const x=boss.x+boss.w/2-cam,y=boss.y+boss.h/2,dead=boss.hp<=0,stunned=boss.state==='stunned',dash=boss.state==='dash',wind=boss.state==='wind';
 // Telegraphs are beneath the boss, aligned to the actual ground plane.
 if(wind&&!dead&&boss.seq%3!==2){const edge=boss.face<0?3820:5170,start=boss.face<0?edge:boss.x+boss.w,width=boss.face<0?boss.x-edge:edge-start;g.save();g.globalAlpha=.7;rr(start-cam,585,Math.max(0,width),14,2,'#d35c3f',null);g.restore();for(let xx=start+20;xx<start+width;xx+=77){const xxScreen=xx-cam;path([[xxScreen-boss.face*7,584],[xxScreen+boss.face*5,590],[xxScreen-boss.face*7,596]],'#ffefb9',null)}}
 if(wind&&!dead&&boss.seq%3===2) {
   // A bilateral ground signal matches the two shockwaves; never show the one-way charge stripe here.
   const extent=82+clamp(1-boss.timer,0,1)*90;
   ellipse(x,595,extent,11,null,fieldInk.rust,4);
   ellipse(x,595,extent+9,15,null,'#f3cd85',2);
 }
 g.save();g.translate(x,y);
 ellipse(0,boss.h/2+3,boss.w*.55,7,'#224a4255');
 g.save();g.translate(0,boss.h/2);
 if(dead){g.rotate(-.63);g.scale(1,.66);g.globalAlpha=.55}
 else if(wind){const load=clamp(1-boss.timer,0,1);g.translate(-boss.face*5*load,0);g.scale(1+load*.13,1-load*.15)}
 else if(dash){g.rotate(boss.face*.14)}
 if(boss.flash>0)g.globalAlpha=.75;
 cutout(boss.art||'grassCow',boss.w,boss.h,boss.face);g.restore();
 if(stunned){for(let i=0;i<3;i++){const a=t*3+i*Math.PI*2/3;star(Math.cos(a)*50,-boss.h/2-39+Math.sin(a)*7,7,'#edcf72',a)}}
 if(wind){chargeMarker(0,-boss.h/2-28,portraitView.matches?48:38);for(let i=0;i<3;i++)line(-boss.face*(boss.w/2+12+i*11),-19+i*12,-boss.face*(boss.w/2+29+i*11),-19+i*12,'#d7b77f',2.5)}
 if(dash){for(let i=0;i<3;i++)line(-boss.face*(boss.w/2+8),-26+i*23,-boss.face*(boss.w/2+42+i*12),-26+i*23,'#c3aa7f',3)}
 g.restore();if(boss.talkT>0)bubble(boss.talk,clamp(x,185,W-185),boss.y-92,350,wind?'#ffe9c8':'#fff7df');
}
function adDrawShot(s) {
  const x=s.x-cam;
  if (x+s.w< -80||x>W+80) return;
  g.save(); g.translate(x+s.w/2,s.y+s.h/2);
  const ink=s.reflected?fieldInk.aqua:fieldInk.rust;
  if (s.kind==='wave') {
    path([[-s.w/2,s.h/2],[-s.w*.19,-s.h*.16],[-s.w*.06,-s.h*.05],[s.w*.13,-s.h*.58],[s.w/2,s.h/2]],
      s.reflected?'#a4d1a5':'#ed965a',ink,3);
    line(-s.w*.37,s.h*.36,s.w*.37,s.h*.36,'#ffedba',3);
  } else {
    const close=preciseProjectileInReach(s), direction=s.vx<0?-1:1;
    for(let i=0;i<2;i++) {
      line(-direction*(s.w/2+5),i*9-4,-direction*(s.w/2+21+i*6),i*9-4,ink,2.5);
    }
    rr(-s.w/2,-s.h/2,s.w,s.h,4,close?fieldInk.gold:fieldInk.oat,ink,2.5);
    if(close) {
      // The second outline is the timing cue, so colour perception isn't required.
      rr(-s.w/2-5,-s.h/2-5,s.w+10,s.h+10,5,null,fieldInk.pine,2.5);
    }
    txt(s.word||'!',0,0,Math.min(18,(s.w-6)/String(s.word||'!').length),fieldInk.pine,'center');
  }
  g.restore();
}
function drawActors(){
 for(const e of enemies)if(e.x>cam-100&&e.x<cam+W+100)drawEnemy(e);drawBoss();for(const s of shots)adDrawShot(s);
 const px=p.x+p.w/2-cam,py=p.y+p.h/2;let floor=600;for(const s of solids)if(p.x+p.w>s.x&&p.x<s.x+s.w&&s.y>=p.y+p.h-2&&s.y<floor)floor=s.y;if(p.y<620)ellipse(px,floor+2,clamp(28-(floor-p.y-p.h)*.025,10,28),4,'#45614622');
 if(p.hot>0){g.save();g.globalAlpha=.16;ellipse(px,py,43+Math.sin(t*22)*2,50,'#f2b368');g.restore();for(let i=0;i<3;i++){const a=t*2+i*2.1;star(px+Math.cos(a)*31,py+Math.sin(a)*35,3.5,'#f0cf7b',a)}}
 if(p.inv>0){ellipse(px,py,34,42,null,'#fff6db',2)}
 drawHero(px,py,1,p.crouch?'crouch':p.hot>0?'hot':p.inv>.7?'hurt':'normal',p.face,p.anim,p.atk,p.roll);
 if(p.atk>0){g.save();g.translate(px,py);g.scale(p.face,1);g.globalAlpha=Math.min(1,p.atk*6);g.beginPath();g.arc(9,0,74,-1.02,1.0);g.strokeStyle=p.hot>0?'#eeb178':'#f4d685';g.lineWidth=12;g.stroke();g.beginPath();g.arc(9,0,82,-.85,.75);g.strokeStyle='#fff7d2';g.lineWidth=3.5;g.stroke();star(75,19,8,p.hot>0?'#efbd84':'#f2cf73',t);g.restore()}

}
function drawFX(){g.save();g.translate(-cam,0);for(const s of quietMotion.matches?[]:particles){g.save();g.globalAlpha=clamp(s.life/s.max,0,1);g.translate(s.x,s.y);g.rotate(s.rot);rr(-s.size/2,-s.size/2,s.size,s.size,1.5,s.col,null);g.restore()}for(const r of quietMotion.matches?[]:rings){g.globalAlpha=clamp(r.life/.4,0,1);ellipse(r.x,r.y,r.r,r.r*.7,null,r.col,3)}g.globalAlpha=1;for(const v of texts){g.save();g.globalAlpha=Math.min(1,v.life*2);g.strokeStyle='#fff8e2';g.lineWidth=5;g.lineJoin='round';g.font=`900 ${v.size}px "Microsoft YaHei","Noto Sans CJK SC",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.strokeText(v.s,v.x,v.y);txt(v.s,v.x,v.y,v.size,v.col,'center',900);g.restore()}g.restore()}
function meter(x, y, width, height, fraction, ink, base) {
  g.fillStyle = base; g.fillRect(x,y,width,height);
  if (fraction > 0) {
    g.fillStyle = ink; g.fillRect(x,y,width*clamp(fraction,0,1),height);
  }
}
function printPlate(x, y, width, height, fill, cut = 8) {
  path([[x,y],[x+width,y],[x+width,y+height-cut],[x+width-cut,y+height],[x,y+height]],fill,null);
}
function portraitHint(message,counter) {
  if (!message) return;
  const fontSize=27, maxWidth=650, lines=[];
  g.save(); g.font='800 '+fontSize+'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
  let current='';
  for (const glyph of message) {
    if (current && g.measureText(current+glyph).width>maxWidth) {
      lines.push(current); current=glyph;
    } else current+=glyph;
  }
  if(current)lines.push(current);
  g.restore();
  const maxLine=Math.max(...lines.map(line=>line.length));
  const boxWidth=Math.min(688,Math.max(170,maxLine*fontSize+30));
  const height=14+lines.length*34, y=H-height-14, left=(H-boxWidth)/2;
  printPlate(left,y,boxWidth,height,counter?fieldInk.gold:fieldInk.pine);
  lines.forEach((row,i)=>txt(row,H/2,y+8+i*34+17,fontSize,counter?fieldInk.pine:fieldInk.oat,'center'));
  if(counter)meter(left,y+height-4,boxWidth-9,4,p.counterTime/2,fieldInk.pine,'#ddb055');
}
function drawPortraitHUD() {
  const {pine, oat, gold}=fieldInk;
  const practice=Boolean(window.AdventurePractice?.active);
  printPlate(14,12,692,66,pine);
  heart(41,49,true,.92);
  txt(p.hp+'/'+p.maxHp,64,45,30,oat);
  const fuel=p.hot>0?p.hot/5:p.heat/100;
  txt(p.hot>0?'爆发':p.heat>=60?'爆发就绪':'奶力',146,36,27,oat);
  meter(146,56,114,7,fuel,p.hot>0?'#ffa270':gold,'#809583');
  if(p.hot<=0)line(214,53,214,66,oat,2);
  line(285,26,285,63,'#7c9382',1.5);
  txt(practice?'反击练习':zoneNames[zone],307,45,31,oat);
  if(!practice) {
    star(595,45,13,gold);
    txt(String(coins.filter(c=>c.got).length),622,45,30,oat);
  }
  if (boss.active && boss.hp>0) {
    const exposed=boss.state==='stunned'||boss.state==='words';
    const cue=boss.state==='wind'?(boss.seq%3===2?'震地 · 跳跃':'冲锋 · 闪避'):
      exposed?'破绽 · 攻击':boss.state==='dash'?'冲锋中':'草地牛';
    printPlate(135,88,450,65,pine);
    txt(cue,153,111,28,exposed?gold:boss.state==='wind'?'#ffb594':oat);
    txt(boss.hp+'/'+boss.max,566,111,27,oat,'right');
    meter(153,135,414,6,boss.hp/boss.max,exposed?gold:'#ff8762','#688176');
  } else if(flag) {
    printPlate(14,88,133,39,oat);
    txt(flagBroken?'无伤中断':'无伤挑战',81,106,26,pine,'center');
  }
  if(deadT>0) {
    printPlate(210,319,300,74,pine);
    txt('返回存档点',360,355,37,oat,'center');
  } else {
    const counter=p.counterTime>0;
    const message=counter?'点攻击 · 强化反击':voice.time>0&&state==='play'?voice.text:'';
    portraitHint(message,counter);
  }
}

function drawHUD() {
  if(portraitView.matches){ drawPortraitHUD(); return; }
  const compact=compactView.matches;
  const practice=Boolean(window.AdventurePractice?.active);
  const scale=compact ? 2 : 1;
  const width=W/scale, height=H/scale;
  const ink=fieldInk.pine, paper=fieldInk.oat, punch=fieldInk.gold;
  const margin=compact ? 10 : 22;
  g.save(); g.scale(scale,scale);
  // A short instrument strip leaves the sky and the combat lane unobstructed.
  const leftWidth=compact ? 148 : 204;
  const top=compact ? 8 : 16;
  printPlate(margin,top,leftWidth,compact?44:65,ink);
  heart(margin+19,top+(compact?14:22),true,compact?.67:.88);
  txt(p.hp+' / '+p.maxHp,margin+35,top+(compact?14:22),compact?15:23,paper);
  const gaugeX=margin+11, gaugeY=top+(compact?31:47), gaugeW=compact?78:99;
  const heat=p.hot>0 ? p.hot/5 : p.heat/100;
  meter(gaugeX,gaugeY,gaugeW,compact?6:7,heat,p.hot>0?'#ff9261':punch,'#4c6a56');
  if (p.hot<=0) line(gaugeX+gaugeW*.6,gaugeY-2,gaugeX+gaugeW*.6,gaugeY+8,paper,1.5);
  txt(p.hot>0?'爆发中':p.heat>=60?'L 爆发':'奶力',gaugeX+gaugeW+8,gaugeY+2,compact?14:17,paper);
  const stageWidth=compact?150:222, stageX=(width-stageWidth)/2;
  printPlate(stageX,top,stageWidth,practice?(compact?25:38):(compact?38:55),paper);
  txt(practice?'反击练习':zoneNames[zone],width/2,top+(compact?12:19),compact?17:25,ink,'center',900);
  if (!practice) {
    const mapX=stageX+14, mapW=stageWidth-28, mapY=top+(compact?28:41);
    meter(mapX,mapY,mapW,2,clamp(p.x/5450,0,1),ink,'#aab6a0');
    for (const position of [1550,3520,5450]) {
      const dotX=mapX+position/5450*mapW;
      ellipse(dotX,mapY+1,3,3,p.x>=position ? ink : paper,ink,1.2);
    }
    const mark=mapX+clamp((p.x+p.w/2)/5450,0,1)*mapW;
    path([[mark,mapY-5],[mark+4,mapY],[mark,mapY+5],[mark-4,mapY]],fieldInk.rust,null);
    const statsWidth=compact?121:191, right=width-margin-statsWidth;
    printPlate(right,top,statsWidth,compact?31:46,paper);
    const statsY=top+(compact?15:22);
    star(right+(compact?14:22),statsY,compact?8:11,punch);
    txt(String(coins.filter(c=>c.got).length).padStart(2,'0'),right+(compact?26:38),statsY,compact?16:23,ink);
    line(right+statsWidth*.47,statsY-7,right+statsWidth*.47,statsY+7,'#aab6a0',1);
    txt(formatTime(elapsed),right+statsWidth*.72,statsY,compact?16:22,ink,'center');
  }
  if (flag) {
    const y=top+(compact?43:62);
    txt(flagBroken?'无伤中断':'无伤挑战',width-margin,y,compact?14:18,ink,'right');
  }
  if (combo>=2) {
    txt(combo+' 连击',width-margin,top+(compact?69:95),compact?17:23,ink,'right',900);
  }
  if (boss.active && boss.hp>0) {
    const bw=compact?230:395, x=(width-bw)/2, y=top+(compact?47:70);
    const warn=boss.state==='wind', exposed=boss.state==='stunned'||boss.state==='words';
    printPlate(x,y,bw,compact?37:52,ink);
    const stateText=warn ? (boss.seq%3===2?'震地 · 跳跃':'冲锋 · 闪避') :
      exposed ? '破绽 · 攻击' : boss.state==='dash'?'冲锋中':'草地牛';
    txt(stateText,x+10,y+(compact?12:18),compact?16:20,warn?'#ffad7d':exposed?punch:paper);
    txt(boss.hp+' / '+boss.max,x+bw-10,y+(compact?12:18),compact?14:19,paper,'right');
    meter(x+10,y+(compact?26:35),bw-20,5,boss.hp/boss.max,exposed?punch:'#f07c58','#53756a');
  }
  let hint=voice.time>0 && state==='play' && deadT<=0 ? voice.text : '';
  const counter=p.counterTime>0;
  if (counter) hint='J 强化反击';
  if (hint) {
    const size=compact?17:21, length=counter?(compact?128:175):Math.min(width-2*margin,[...hint].length*size+32);
    const x=(width-length)/2, barHeight=compact?28:37, y=height-(compact?9:18)-barHeight;
    printPlate(x,y,length,barHeight,counter?punch:ink);
    txt(hint,width/2,y+barHeight*.5,size,counter?ink:paper,'center',850);
    if (counter) meter(x,y+barHeight-3,length-8,3,p.counterTime/2,ink,'#e2a82d');
  }
  if (deadT>0) {
    printPlate(width/2-117,height*.5-28,234,56,ink);
    txt('返回存档点',width/2,height*.5,compact?23:28,paper,'center');
  }
  g.restore();
}
function drawMenu(){
 // The title screen controls and player portrait are drawn in HTML.
 background(true); printGround({x:0,y:585,w:W,h:160});
}

function render() {
  fitAdventureCanvas();
  g.clearRect(0,0,C.width,C.height);
  if (state==='menu') { drawMenu(); return; }
  g.save();
  {
    const portrait=portraitView.matches;
    const practice=Boolean(window.AdventurePractice?.active);
    // At launch the same shot establishes the player and first enemy. Once underway,
    // move the player to the forward third and keep enough room to read incoming fire.
    const opening=clamp((p.x-140)/480,0,1);
    const zoom=portrait?(practice?1.02:1.01+.12*opening):(compactView.matches?1.38:1.16);
    const viewportW=C.width/zoom, viewportH=H/zoom;
    const ahead=portrait?(practice?viewportW*.22:60+(viewportW*.30-60)*opening):viewportW*.31;
    const left=clamp(p.x-cam-ahead,0,W-viewportW);
    const top=clamp(p.y-70,0,Math.min(148,H-viewportH));
    g.scale(zoom,zoom); g.translate(-left,-top);
  }
  if (shake>0 && !quietMotion.matches) {
    g.translate(Math.sin(t*100)*shake*.4,Math.cos(t*83)*shake*.24);
  }
  background(); drawWorld(); drawActors(); drawFX();
  g.restore(); drawHUD();
}
