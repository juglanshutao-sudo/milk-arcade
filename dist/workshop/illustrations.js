(function(){
  'use strict';
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paper='#fff0bd',gold='#f6c75e',mint='#92bfa6',shadow='#244d40';
  const line=(x,y,X,Y,color=paper,stroke=2)=>'<path d="M'+x+' '+y+' L'+X+' '+Y+'" stroke="'+color+'" stroke-width="'+stroke+'" fill="none"/>';
  const rect=(x,y,w,h,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" fill="'+fill+'"/>';
  const circle=(x,y,r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
  const txt=(x,y,t,color=paper,size=12)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="middle" font-family="system-ui,sans-serif" font-size="'+size+'">'+esc(t)+'</text>';
  function plate(id,s,labels,history){
    let drawing='';
    if(id===101){
      for(let i=0;i<8;i++){
        const x=5+24*i;
        drawing+=rect(x,50,22,45,(s[0]&&i>3||s[1]&&i%4>1)?mint:paper)+txt(x+11,112,i+1);
        if(s[2]&(1<<i))drawing+=circle(x+11,72,5,shadow);
      }
    }else if(id===163){
      for(let r=0;r<2;r++){
        const y=55+48*r;drawing+=line(10,y,190,y,mint,1);
        for(let i=0;i<5;i++){const x=21+35*i;if(s[1+r]&(1<<i))drawing+=line(x,y,x,y-24,s[3]&(1<<i)?mint:gold,5);drawing+=txt(x,y+13,i+1,mint,9);}
      }
    }else if(id===342){
      for(let i=0;i<3;i++){
        const x=34+65*i,r=9+3*s[i];drawing+=circle(x,70,r,i===2?gold:paper)+circle(x,70,r*.65,shadow)+circle(x+2,71,r*.4,i===2?gold:paper);
        drawing+=line(x-r,83,x-r-6,91)+line(x+r,83,x+r+6,91)+txt(x,115,['小蟹','中蟹','大蟹'][i]);
      }
    }else if(id===633){
      const bg=['#75a765','#9cba80',shadow][s[0]];
      drawing+=rect(32,14,137,100,bg)+'<image x="35" y="10" width="130" height="110" href="../assets/cast/nailong-cutout.png" opacity="'+(s[2]===2?.65:1)+'"/>';
      if(s[0]===2&&!s[1])drawing+=circle(96,42,4,shadow)+circle(105,42,4,shadow);
      drawing+=txt(100,130,['原始边缘','半透明边缘','过度羽化'][s[2]]);
    }else if(id===954){
      s[0].forEach((n,i)=>{const x=7+47*i,col=s[1]&(1<<i)?gold:mint;drawing+='<path d="M'+x+' 41h40l-8 30h-24z" fill="'+col+'"/>'+txt(x+20,60,n,shadow,14)+line(x+20,72,x+20,81,col,3);});
      drawing+=txt(100,107,'订单 '+(s[2]===0?'五两':s[2]===1?'七两':'已完成'),paper,16);
    }else{
      const data=s.map((v,i)=>({name:labels[i]||'',v})).filter(({v})=>typeof v==='number'&&Number.isFinite(v)).slice(0,5);
      if(data.length){
        const width=160/data.length;
        data.forEach(({name,v},i)=>{const cx=20+width*(i+.5);const r=Math.min(24,width*.36);drawing+=circle(cx,60,r+2,mint)+circle(cx,60,r,shadow)+txt(cx,65,String(v).length>4?'…':v,gold,14)+txt(cx,109,name.slice(0,4),paper,10);});
      }else{
        const vals=s.slice(0,3);vals.forEach((v,i)=>{const y=40+i*30;drawing+=rect(13,y-14,174,21,shadow)+txt(100,y,Array.isArray(v)?v.join(' · ').slice(0,18):String(v).slice(0,18),paper,12);});
      }
    }
    return '<svg aria-hidden="true" viewBox="0 0 200 140" xmlns="http://www.w3.org/2000/svg">'+drawing+'</svg>';
  }
  globalThis.WorkshopPlate=plate;
})();
