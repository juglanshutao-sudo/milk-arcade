(function(root){'use strict';
const duration=60,keys=['d','f','j','k'];
function chart(){const out=[],beat=60/108;for(let n=0,t=2;t<59;t+=beat,n++){const lane=[0,2,1,3,2,0,3,1,0,1,2,3][n%12];out.push({id:out.length,lane,time:t,state:'pending'});if(n>=24&&n%8===7)out.push({id:out.length,lane:(lane+2)%4,time:t,state:'pending'})}return out}
class Track{
 constructor(){this.notes=chart();this.time=0;this.hp=100;this.score=0;this.combo=0;this.best=0;this.perfect=0;this.good=0;this.misses=0;this.status='playing';this.last={text:'等待第一拍',until:1.5,lane:-1};this.lastInput=[-10,-10,-10,-10]}
 judge(lane){if(this.status!=='playing'||!Number.isInteger(lane)||lane<0||lane>3)return null;if(this.time-this.lastInput[lane]<.075)return null;this.lastInput[lane]=this.time;const note=this.notes.filter(n=>n.lane===lane&&n.state==='pending'&&Math.abs(n.time-this.time)<=.18).sort((a,b)=>Math.abs(a.time-this.time)-Math.abs(b.time-this.time))[0];if(!note){this.combo=0;this.hp=Math.max(0,this.hp-2);this.last={text:'空拍',until:this.time+.5,lane};if(!this.hp)this.status='lose';return{grade:'empty',points:0}}
 const delta=Math.abs(note.time-this.time),perfect=delta<=.075;note.state='hit';this.combo++;this.best=Math.max(this.best,this.combo);this[perfect?'perfect':'good']++;const points=(perfect?100:60)+Math.min(50,Math.floor(this.combo/10)*5);this.score+=points;this.hp=Math.min(100,this.hp+(perfect?.8:.3));this.last={text:perfect?'PERFECT':'GOOD',until:this.time+.65,lane};return{grade:perfect?'perfect':'good',points,delta};
 }
 tick(dt){if(this.status!=='playing')return;this.time=Math.min(duration,this.time+dt);for(const n of this.notes)if(n.state==='pending'&&this.time>n.time+.18){n.state='miss';this.combo=0;this.misses++;this.hp=Math.max(0,this.hp-6);this.last={text:'MISS',until:this.time+.55,lane:n.lane}}if(this.hp<=0)this.status='lose';else if(this.time>=duration)this.status='win'}
 accuracy(){const judged=this.perfect+this.good+this.misses;return judged?Math.round((this.perfect+this.good*.6)/judged*100):100}
}
const api={duration,keys,chart,Track};if(typeof module!=='undefined')module.exports=api;root.RhythmEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
