(() => {
  "use strict";
  function track(size, markers) {
    return Array.from({length:size}, (_, position) =>
      Object.keys(markers).filter(label => markers[label] === position).join("") || "·"
    ).join("　");
  }
  const boards = {
762: (q) => ["顶　"+[...q].map(x=>x==="白"?"○":"●").join("　")+"　底","目标　○　●　○"],
764: (a,b,h,m) => ["甲线　"+track(3,{子:a}),"乙线　"+track(3,{子:b}),"王冠　"+["公用池","甲列","乙列"][h]+"　已升变　"+(m&1?"甲":"□")+(m&2?"乙":"□")],
767: (t,h) => ["桌面　"+([...t].join("　")||"空"),"口袋　"+([...h].join("　")||"空")],
770: (q,i,done) => ["当前分界　"+q.slice(0,i)+" │ "+q.slice(i),done?"已落刀":"可继续移动刀口"],
771: (q,h) => ["牌列　"+([...q].join("　")||"空"),"手牌　"+([...h].join(" → ")||"尚未取牌")],
774: (q) => [...q].reverse().map((c,i)=>"砝码　"+"▰".repeat(+c)+"　"+c).concat(q?["━━━━　底座"]:["━━━━　空底座"])
  };
  function game(id, title, goal, rule, labels, initial, win, turns, view) {
    view = view || boards[id];
    registerGame({ id, title, goal, rule, labels: labels.split("｜"), initial,
      win: state => win(...state),
      actions: turns.map(([label, move]) => [label, state => move(...state) || null]),
      ...(view ? {view: state => view(...state)} : {})
    });
  }

  game(761,"翻桌角的两枚骰","让两枚骰的顶面合计八，且两枚数字相差二。","摇左骰相当于把最左一面翻到顶部；碰右骰会让它朝相反方向滚，同时顶动左骰一步。数字按两条不同的循环出现。","左骰刻位｜右骰刻位",[0,0],(a,b)=>[1,2,3,4][a]+[2,5,4,3][b]===8&&Math.abs([1,2,3,4][a]-[2,5,4,3][b])===2,[
    ["拨左骰",(a,b)=>[(a+1)%4,b]],["碰右骰",(a,b)=>[(a+1)%4,(b+3)%4]]],(a,b)=>["桌上朝天的点数　"+[1,2,3,4][a]+"　"+[2,5,4,3][b]]);
  game(762,"套圈的叠层账","翻开一叠圆片，使最上与最下是白片，中间露一枚黑片。","掀起上面两片时会翻转顺序，并把它们的颜色一起翻面。另可将底片原样递到顶部。","片堆由顶至底",["黑黑黑"],q=>q==="白黑白",[
    ["掀双片",q=>[q.slice(0,2).split("").reverse().map(x=>x==="白"?"黑":"白").join("")+q[2]]],["底片上送",q=>[q[2]+q.slice(0,2)]]]);
  game(763,"磁钮连带弹射","把己方两颗磁钮聚到同一格。","磁钮有同极和异极。同极弹射推开另一钮一格，异极则将它吸近一格。桌边会挡住超出的位移。","左钮｜右钮｜异极",[0,4,0],(a,b)=>a===b,[
    ["翻边磁极",(a,b,p)=>[a,b,1-p]],["推左钮",(a,b,p)=>[Math.min(4,a+1),Math.max(0,Math.min(4,b+(p?-1:1))),p]],["推右钮",(a,b,p)=>[Math.max(0,Math.min(4,a+(p?1:-1))),Math.max(0,b-1),p]]]);
  game(764,"共用一枚王子","让两条队列各获得一次合法升变。","两列的棋子每次前进一格；终点升变要借一枚公共王冠。一列戴冠时另一列不能升变，退回王冠会留下升变记录。","甲格｜乙格｜谁戴冠｜升变记录",[0,1,0,0],(a,b,h,m)=>m===3,[
    ...[0,1].map(i=>["推进"+(i?"乙列":"甲列"),(a,b,h,m)=>{let v=[a,b];if(v[i]>=2||m&(1<<i))return null;v[i]++;return [...v,h,m]}]),...["甲","乙"].map((l,i)=>["加冕"+l,(a,b,h,m)=>!h&&[a,b][i]===2&&[a,b,i+1,m|1<<i]]),["归还皇冠",(a,b,h,m)=>h&&[a,b,0,m]]]);
  // The chooser values a flavour less after tasting it in the first round.
  const snackNames = ["梅糕", "栗饼", "豆酥"];
  function plateValue(mask, weights) {
    return weights.reduce((sum,n,i)=>sum+((mask & (1<<i)) ? n : 0),0);
  }
  function tastes(eaten) {
    return [2,5,2].map((v,i)=>(eaten & (1<<i)) ? 1 : v);
  }
  const plateText = mask => snackNames.filter((_,i)=>mask & (1<<i)).join("、") || "空";
  game(765,"分点心的人后拿","两轮分盘后，替奶龙留下至少九点点心。","每轮各有梅、栗、豆一块，奶龙估值依次为一、三、四点。把点心移到左右两盘，不能留空盘。草地牛先拿它估值更高的一盘，同分拿左盘；上轮吃过的口味，本轮在它眼里只值一点。","轮数｜左盘｜草地牛尝过｜奶龙点数",[0,0,0,0],(round,mask,eaten,score)=>round===2&&score>=9,[
    ...snackNames.map((name,i)=>["挪动"+name,(round,mask,eaten,score)=>round<2&&[round,mask^(1<<i),eaten,score]]),
    ["请草地牛选盘",(round,left,eaten,score)=>{
      if(round===2||left===0||left===7)return null;
      const right=7^left, pref=tastes(eaten);
      const chosen=plateValue(left,pref)>=plateValue(right,pref)?left:right;
      return [round+1,0,chosen,score+plateValue(7^chosen,[1,3,4])];
    }]
  ],(round,left,eaten,score)=>["第 "+Math.min(round+1,2)+" 轮　奶龙已得 "+score+" 点",
    "左盘："+(round===2?"收盘":plateText(left)),"右盘："+(round===2?"收盘":plateText(7^left)),
    "牛对梅、栗、豆的估值："+tastes(eaten).join(" / ")]);
  game(766,"桌角落子票","让自己的棋子成为唯一能翻过边界的棋子。","甲乙两子默认同向前行。你只能把当前领先的棋子推回一格，或让两子按各自步幅一起滑行；乙先越过四格会判负。","己子｜敌子",[0,1],(a,b)=>a>=4&&b<4,[
    ["同时发车",(a,b)=>a<4&&b<4&&[a+2,b+1]],["拉回领先者",(a,b)=>a<4&&b<4&&(a===b?null:a>b?[a-1,b]:[a,b-1])]]);
  game(767,"上家留下的口袋","抽走桌底唯一的金扣，保住手里已有的铜扣。","可摸最前暗扣放进口袋，也可打出当前口袋最旧的扣。打扣会把桌前暗扣免费送给对手。开局口袋已装一枚铜扣。","桌扣｜口袋",["石木金","铜"],(t,h)=>h.includes("金")&&h.includes("铜"),[
    ["摸取暗扣",(t,h)=>t&&h.length<3&&[t.slice(1),h+t[0]]],["打出最旧扣",(t,h)=>t&&h&&[t.slice(1),h.slice(1)]],["调袋换序",(t,h)=>h.length>1&&[t,h.slice(1)+h[0]]]]);
  game(768,"折返跳珠","让弹珠越过敌珠后回落在原来的洞。","单跳跨过相邻敌珠会把它移到出发洞；反弹挡板把珠送回两格，只有一块挡板，可先调左右。","奶龙珠｜敌珠｜挡板朝向｜已越敌",[0,1,-1,0],(p,e,d,k)=>p===0&&k,[
    ["跨过敌珠",(p,e,d,k)=>Math.abs(p-e)===1&&2*e-p>=0&&2*e-p<4&&[2*e-p,p,d,1]],["拨挡板",(p,e,d,k)=>[p,e,-d,k]],["让挡板弹回",(p,e,d,k)=>p+2*d>=0&&p+2*d<4&&[p+2*d,e,d,k]]]);
  game(769,"软木塞压阵","让三只塞子的顶面齐平。","压下某一塞会把它底部排出的空气分给紧邻的一塞。泄气孔只放掉最右塞的一格高度。","左高｜中高｜右高",[4,0,2],(a,b,c)=>a===b&&b===c&&a>0,[
    ["左压向中",(a,b,c)=>a>0&&[a-1,b+1,c]],["中压向右",(a,b,c)=>b>0&&[a,b-1,c+1]],["右孔泄气",(a,b,c)=>c>0&&[a,b,c-1]],["倒置整排",(a,b,c)=>[c,b,a]]]);
  game(770,"截断长龙","把四节长龙恰好分成两段，各有一枚龙眼。","只能在相邻节之间下刀，刀会切开从左数指定缝；也可以先将一节尾巴卷到头部。两段长度必须相等且眼数各一。","龙身｜刀缝｜已分段",["睛睛节节",1,0],(s,i,k)=>Boolean(k),[
    ["尾卷到头",(s,i,k)=>[s[3]+s.slice(0,3),i,k]],["移刀一缝",(s,i,k)=>[s,i%3+1,k]],["落刀",(s,i,k)=>i===2&&s.slice(0,i).split("睛").length===2&&[s,i,1]]]);
  game(771,"石板轮号","让奶龙拿到的石牌序列按小、中、大依序增加。","每次收一张牌后对手拿队首。你可在取前逆转全队，逆转后的顺序将一直保留。","石牌队列｜已收",["216354",""],(q,h)=>h.length===3&&h[0]<h[1]&&h[1]<h[2],[
    ["倒转石牌列",(q,h)=>q.length>1&&[q.split("").reverse().join(""),h]],["收首牌",(q,h)=>q&&[q.slice(2),h+q[0]]]]);
  game(772,"两面封蜡印","在一张折叠的比赛证上正反盖出不同印记。","合拢时盖章会穿透两个面；展开时只能盖外面。翻面换可见面，盖章色随盖印次数交替。","正面｜反面｜是否合拢｜下个印色",[0,0,1,1],(a,b)=>a===1&&b===2,[
    ["开合证件",(a,b,k,c)=>[a,b,1-k,c]],["翻证",(a,b,k,c)=>[b,a,k,c]],["落印",(a,b,k,c)=>[c,k?c:b,k,3-c]]]);
  game(773,"倒扣竞拍牌","让两次揭牌总和刚好为七。","可从牌堆顶或底揭牌；揭牌后，剩余牌会把相邻的两个位置交换一次。","暗堆｜已揭｜点和",["26315",0,0],(q,k,sum)=>k===2&&sum===7,[
    ...["顶揭","底揭"].map((l,i)=>[l,(q,k,sum)=>{if(k>=2||!q)return null;let a=q.split(""),v=Number(i?a.pop():a.shift());if(a.length>1)[a[0],a[1]]=[a[1],a[0]];return [a.join(""),k+1,sum+v]}])]);
  game(774,"底座承重塔","叠起三层后让下层的承重余量都大于零。","从大小重块中自由挑选。每次叠新块都给已有底座增加重量，各块承重上限等于自身重量的三倍；同一块只能使用一次。","从底到顶",[""],s=>s.length===3,[
    ...[1,2,3,4].map(n=>["放"+n+"号砝码",s=>{if(s.includes(String(n)))return null;let v=[...s].map(Number).concat(n);return v.every((x,i)=>v.slice(i+1).reduce((a,b)=>a+b,0)<3*x)&&[v.join("")]}]),["撤下顶块",s=>s&&[s.slice(0,-1)]]]);
  game(775,"封袋猜珠奇偶","让两个袋的珠数同为奇数，并各留一枚押注。","摇袋会把一颗珠从较多袋滚入较少袋；押注时要从该袋取走一颗作为标记，取过即封袋。","甲袋｜乙袋｜封袋掩码",[5,3,0],(a,b,m)=>m===3&&a%2&&b%2,[
    ["摇动连通双袋",(a,b,m)=>!m&&a!==b&&(a>b?[a-1,b+1,m]:[a+1,b-1,m])],["押甲并封袋",(a,b,m)=>!(m&1)&&a&&[a-1,b,m|1]],["押乙并封袋",(a,b,m)=>!(m&2)&&b&&[a,b-1,m|2]]]);

})();

