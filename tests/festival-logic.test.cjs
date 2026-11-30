/* Play through each logic game using its rendered grid and action buttons. */
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../dist/festival/pack-logic.js'),'utf8');
const seq=n=>Array.from({length:n},(_,i)=>i);
function make(id,random=()=>0){
  const games=[],math=Object.create(Math);math.random=random;
  vm.runInNewContext(source,{Math:math,registerGame:g=>games.push(g)});
  assert.equal(games.length,13);
  const a={buttons:{},result:null,status(t){this.note=t;},finish(won,msg){this.result={won,msg};},grid(c,arr,cb){this.cols=c;this.cells=arr;this.cb=cb;},button(label,fn){this.buttons[label]=fn;}};
  games.find(g=>g.id===id).create(a);
  a.tap=i=>{if(!a.result&&!a.cells[i].disabled)a.cb(i);};
  a.press=label=>{if(!a.result){assert(a.buttons[label],label);a.buttons[label]();}};
  a.win=()=>assert.equal(a.result?.won,true,id+' — '+a.note);
  return a;
}
const options=(i,size)=>[i-size,i+1,i+size,i-1].filter((j,k)=>j>=0&&j<size*size&&(k!==1||i%size!==size-1)&&(k!==3||i%size!==0));
test('lights / 实际按格熄灯',()=>{
  const a=make('lights'),neigh=seq(16).map(i=>[i,...options(i,4)].reduce((m,v)=>m|(1<<v),0));
  const initial=a.cells.reduce((m,c,i)=>c.text==='✦'?m|(1<<i):m,0);
  for(let mask=0;mask<65536;mask++){let b=initial;for(let i=0;i<16;i++)if(mask&(1<<i))b^=neigh[i];
    if(!b){seq(16).filter(i=>mask&(1<<i)).forEach(a.tap);break;}}
  a.win();
});
test('slide8 / 从合法起局逐步滑动至顺序',()=>{
  const a=make('slide8'),start=a.cells.map(c=>Number(c.text)||0).join(''),goal='123456780';
  const todo=[start],prev=new Map([[start,null]]);
  for(let p=0;p<todo.length&&!prev.has(goal);p++){const state=todo[p],hole=state.indexOf('0');
    for(const j of options(hole,3)){const next=[...state];[next[hole],next[j]]=[next[j],'0'];const n=next.join('');
      if(!prev.has(n)){prev.set(n,[state,j]);todo.push(n);}}}
  const steps=[];let node=goal;while(node!==start){const [parent,i]=prev.get(node);steps.push(i);node=parent;}
  steps.reverse().forEach(a.tap);a.win();
});
test('nonogram / 提示合法能解',()=>{
  const a=make('nonogram');['01110','10001','10101','10001','01110'].forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')a.tap((y+1)*6+x+1);}));a.win();
});
test('pipe / 旋通管道',()=>{
  const a=make('pipe'),route=[0,1,5,4,8,9,10,6,2,3,7,11,15];
  const dir=(i,j)=>({1:2,'-1':8,4:4,'-4':1})[j-i],glyph={3:'└',5:'│',6:'┌',9:'┘',10:'─',12:'┐'};
  route.forEach((i,k)=>{const desired=(k?dir(i,route[k-1]):8)|(k<route.length-1?dir(i,route[k+1]):2);
    for(let t=0;t<4&&!a.result&&a.cells[i].text!==glyph[desired];t++)a.tap(i);});a.win();
});
test('queens / 固定旗与其余四塔无冲突',()=>{
  const a=make('queens'),fixed=a.cells.findIndex(c=>c.text==='旗');
  const offset=(fixed%5-Math.floor(fixed/5)*2+10)%5;
  seq(5).map(y=>y*5+(y*2+offset)%5).filter(i=>i!==fixed).forEach(a.tap);a.win();
});
test('codebreak / 密码包含重复值时仍有正确反馈',()=>{
  const a=make('codebreak');['月','火','火','月','验证'].forEach(a.press);assert.equal(a.cells[4].text,'2正 0偏');
  ['月','月','月','月','验证'].forEach(a.press);a.win();
});
test('bridges / 合法双桥、连通所有岛',()=>{
  const a=make('bridges'),nodes=[0,2,4,14,24,22,20,10],pairs=nodes.map((n,i)=>[n,nodes[(i+1)%8]]).concat([[10,14],[2,22]]);
  const totals=Object.fromEntries(nodes.map(i=>[i,Number(a.cells[i].text)]));
  const partial=[],load=Object.fromEntries(nodes.map(n=>[n,0]));
  function search(j){
    if(j===10){
      if(nodes.some(n=>load[n]!==totals[n]))return null;
      const seen=new Set([0]);for(let t=0;t<8;t++)pairs.forEach(([u,v],k)=>{if(partial[k]&&(seen.has(u)||seen.has(v))){seen.add(u);seen.add(v);}});
      return seen.size===8?[...partial]:null;
    }
    const [u,v]=pairs[j];
    for(let n=0;n<=2;n++){
      if(j===9&&partial[8]&&n||load[u]+n>totals[u]||load[v]+n>totals[v])continue;
      load[u]+=n;load[v]+=n;partial[j]=n;const found=search(j+1);load[u]-=n;load[v]-=n;
      if(found)return found;
    }return null;
  }
  const answer=search(0);assert(answer);
  answer.forEach((v,j)=>{for(let k=0;k<v;k++)pairs[j].forEach(a.tap);});a.win();
});
test('latin / 从已给线索解开四宫',()=>{
  const a=make('latin'),b=a.cells.map(c=>Number(c.text)||0),givens=[...b];
  function solve(){
    const k=b.indexOf(0);if(k<0)return true;
    for(let n=1;n<=4;n++){
      if(b.some((v,j)=>v===n&&(j%4===k%4||Math.floor(j/4)===Math.floor(k/4)||Math.floor(j/8)===Math.floor(k/8)&&Math.floor(j%4/2)===Math.floor(k%4/2))))continue;
      b[k]=n;if(solve())return true;b[k]=0;
    }return false;
  }
  assert(solve());b.forEach((v,i)=>{if(!givens[i]){a.press(String(v));a.tap(i);}});a.win();
});
test('hanoi / 15 步搬四盘',()=>{
  const a=make('hanoi');function move(n,l,r,s){if(!n)return;move(n-1,l,s,r);a.tap(l);a.tap(r);move(n-1,s,r,l);}move(4,0,2,1);a.win();assert.match(a.result.msg,/15/);
});
test('waterjug / 量出 4 升',()=>{
  const a=make('waterjug');['装满大杯','大杯 → 小杯','倒空小杯','大杯 → 小杯','装满大杯','大杯 → 小杯'].forEach(a.press);a.win();
});
test('mirrors / 光沿斜镜打到指定出口',()=>{
  const a=make('mirrors');[[16,'╱'],[6,'╱'],[8,'╲'],[23,'╲']].forEach(([i,g])=>{if(a.cells[i].text!==g)a.tap(i);});a.win();
});
test('pegsingle / 从十四子合法跳到一子',()=>{
  const a=make('pegsingle'),sites=seq(25).filter(i=>i%5<=Math.floor(i/5)),initial=sites.filter(i=>i).reduce((m,v)=>m|1<<v,0),jumps=[];
  for(const i of sites){const r=Math.floor(i/5),c=i%5;
    for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1]]){const tr=r+2*dr,tc=c+2*dc;if(tr>=0&&tr<5&&tc>=0&&tc<=tr)jumps.push([i,i+dr*5+dc,tr*5+tc]);}}
  const failed=new Set();function solve(mask){
    if((mask&(mask-1))===0)return [];
    if(failed.has(mask))return false;
    for(const [i,m,j] of jumps){if(!(mask&(1<<i))||!(mask&(1<<m))||mask&(1<<j))continue;
      const rest=solve(mask^(1<<i)^(1<<m)^(1<<j));if(rest)return [[i,j],...rest];}
    failed.add(mask);return false;
  }const answer=solve(initial);assert(answer);answer.forEach(([i,j])=>{a.tap(i);a.tap(j);});a.win();
});
test('flowpair / 四条无交叉线路铺满',()=>{
  const a=make('flowpair'),order=seq(25).map(i=>{const y=Math.floor(i/5);return y*5+(y%2===0?i%5:4-i%5);});order.forEach(a.tap);a.win();
});
