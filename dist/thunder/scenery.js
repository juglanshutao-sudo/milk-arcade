'use strict';
const sceneryImage=new Image();sceneryImage.src='assets/cloud-islands-v4.webp';
const sceneThemes=[{name:'翡翠云海',wash:'rgba(8,46,47,.19)',sky:'#164b55',water:'#167c7b'},{name:'落日空域',wash:'rgba(106,49,49,.27)',sky:'#474552',water:'#597568'},{name:'雷暴前线',wash:'rgba(23,21,67,.43)',sky:'#202e50',water:'#374c70'}];
const reduceSceneryMotion=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function sceneIndex(wave){return Math.min(2,Math.floor(Math.max(0,wave-1)/4))}
function paintScenery(c,t,wave,px){const n=sceneIndex(wave),theme=sceneThemes[n],clock=reduceSceneryMotion?0:t;c.save();const bg=c.createLinearGradient(0,0,0,720);bg.addColorStop(0,theme.sky);bg.addColorStop(1,theme.water);c.fillStyle=bg;c.fillRect(0,0,480,720);
 if(sceneryImage.complete&&sceneryImage.naturalWidth){const width=516,height=774,scroll=(clock*9)%(height*2),drift=reduceSceneryMotion?0:Math.sin(clock*.12)*5+(px-240)*.012;for(let j=-1;j<3;j++){const y=j*height+scroll-height;c.save();c.translate(-18+drift,y);if(Math.abs(j)%2){c.translate(0,height);c.scale(1,-1)}c.drawImage(sceneryImage,0,0,width,height);c.restore()}}
 c.fillStyle=theme.wash;c.fillRect(0,0,480,720);
 // Slow foreground mist, kept out of the main flight lane.
 for(let i=0;i<5;i++){const x=i%2?485:-10,y=((i*181+clock*(14+i))%960)-120;c.save();c.translate(x,y);c.scale(1.5,1);c.fillStyle='rgba(220,238,222,.045)';for(let k=0;k<4;k++){c.beginPath();c.ellipse((i%2?-1:1)*k*19,k%2*12,45+k*8,23+k*3,0,0,Math.PI*2);c.fill()}c.restore()}
 // Distant sparkling water and translucent current lines, no gameplay-like particles.
 c.strokeStyle='rgba(197,237,217,.06)';c.lineWidth=.7;for(let i=0;i<10;i++){const x=85+(i*73)%320,y=(i*83+clock*17)%780;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+16,y+8,x+23,y+30);c.stroke()}
 const shade=c.createLinearGradient(0,0,0,720);shade.addColorStop(0,'rgba(4,21,29,.58)');shade.addColorStop(.18,'rgba(4,21,29,.05)');shade.addColorStop(.75,'rgba(4,21,29,.07)');shade.addColorStop(1,'rgba(4,21,29,.6)');c.fillStyle=shade;c.fillRect(0,0,480,720);c.restore()
}
function syncSceneUI(wave,mode,energy){const n=sceneIndex(wave);document.body.dataset.state=mode;document.body.dataset.biome=String(n);document.getElementById('zoneName').textContent=sceneThemes[n].name;document.getElementById('zoneIndex').textContent=String(n+1).padStart(2,'0');document.getElementById('burst').classList.toggle('ready',mode==='play'&&energy>=100)}
