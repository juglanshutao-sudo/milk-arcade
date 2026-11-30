(function(root){'use strict';
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function deck(random){const out=Array.from({length:20},(_,i)=>i%5);for(let i=19;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
// This policy receives public observations only, never the hidden deck.
function cpuChoice(known,available,first=null,random=Math.random){
 if(first!==null){const value=known.get(first),same=available.find(i=>i!==first&&known.has(i)&&known.get(i)===value);if(same!==undefined)return same}
 else{for(const i of available)if(known.has(i)&&available.some(j=>j!==i&&known.has(j)&&known.get(j)===known.get(i)))return i}
 const unknown=available.filter(i=>i!==first&&!known.has(i)),choices=unknown.length?unknown:available.filter(i=>i!==first);return choices.length?choices[Math.floor(random()*choices.length)]:-1;
}
class Battle{
 constructor(seed=1){this.random=rng(seed);this.cards=deck(this.random);this.matched=new Set();this.known=new Map();this.open=[];this.turn='player';this.phase='choose';this.timer=0;this.aiDelay=.9;this.hp=[120,120];this.score=[0,0];this.pairs=[0,0];this.elapsed=0;this.status='playing';this.message='轮到奶龙，翻开两张同表情的牌';this.version=0}
 flip(index,who='player'){if(this.status!=='playing'||this.phase!=='choose'||who!==this.turn||!Number.isInteger(index)||index<0||index>=20||this.matched.has(index)||this.open.includes(index))return false;this.open.push(index);this.known.set(index,this.cards[index]);this.version++;if(this.open.length===2){this.phase='reveal';this.timer=1.05;this.message='记住这两张！双方都能看到。'}return true}
 resolve(){const [a,b]=this.open,who=this.turn==='player'?0:1;if(this.cards[a]===this.cards[b]){this.matched.add(a);this.matched.add(b);this.known.delete(a);this.known.delete(b);this.score[who]+=100;this.pairs[who]++;this.hp[1-who]=Math.max(0,this.hp[1-who]-20);this.message=`${who?'肥嘟嘟':'奶龙'}配对成功，造成20点伤害！`}else this.message='没有配对，记住位置，下次再来。';this.open=[];this.phase='choose';this.turn=who?'player':'cpu';this.aiDelay=.9;this.version++;this.checkEnd()}
 checkEnd(){if(this.hp.some(h=>h<=0)||this.matched.size===20||this.elapsed>=120){this.status=this.hp[0]===this.hp[1]?'draw':this.hp[0]>this.hp[1]?'win':'lose';this.version++}}
 tick(dt){if(this.status!=='playing')return;this.elapsed+=dt;if(this.phase==='reveal'){this.timer-=dt;if(this.timer<=0)this.resolve()}else if(this.turn==='cpu'){this.aiDelay-=dt;if(this.aiDelay<=0){const available=Array.from({length:20},(_,i)=>i).filter(i=>!this.matched.has(i)&&!this.open.includes(i)),choice=cpuChoice(this.known,available,this.open.length?this.open[0]:null,this.random);this.flip(choice,'cpu');this.aiDelay=.8}}this.checkEnd()}
}
const api={rng,deck,cpuChoice,Battle};if(typeof module!=='undefined')module.exports=api;root.MemoryEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
