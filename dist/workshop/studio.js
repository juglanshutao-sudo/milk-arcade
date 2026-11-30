/* A working chroma monitor. Every preview uses the same live mask at a different crop. */
(function(){
  const ink='#193e35',paper='#fff4ce';
  function monitor(state){
    const [key,protect,feather]=state;
    const defects=key===2&&protect===0;
    const circles=(radius,color)=>[[109,57],[148,54]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="'+color+'"/>').join('');
    const layer='<g id="chromaframe"><rect width="240" height="240" fill="'+(key===2?'url(#check)':key===1?'#85a983':'#6d9f67')+'"/>'+
      '<image width="240" height="240" href="../assets/cast/nailong-cutout.png" mask="url(#hold)" '+(feather===2?'filter="url(#soft)" opacity=".78"':feather===1?'filter="url(#fine)"':'')+'/>'+
      (key===2&&protect===2?[[109,57],[148,54]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="9" fill="none" stroke="#5aaa57" stroke-width="2"/>').join(''):'')+'</g>';
    function viewport(x,y,w,h,box,label){return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+box+'" preserveAspectRatio="xMidYMid slice"><use href="#chromaframe"/></svg><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" stroke="#b5c7ab"/><text x="'+(x+4)+'" y="'+(y+h+13)+'" fill="'+paper+'" font-size="10">'+label+'</text>';}
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 358 207" role="img" aria-label="根据当前色键、遮片和羽化设置绘制的绿幕监视器"><defs><pattern id="check" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#a5afa5"/><path d="M0 0h8v8H0zm8 8h8v8H8z" fill="#d1d6c8"/></pattern><mask id="hold"><rect width="240" height="240" fill="white"/>'+(defects?circles(6,'black'):'')+'</mask><filter id="soft"><feGaussianBlur stdDeviation="4"/></filter><filter id="fine"><feGaussianBlur stdDeviation=".65"/></filter>'+layer+'</defs>'+
      viewport(2,3,221,180,'0 12 273 223','合成画面')+viewport(234,3,121,74,'92 39 73 43','眼周放大')+viewport(234,100,121,73,'58 65 56 33','手臂边缘')+'</svg>';
  }
  function rows(state){
    const [k,m,e]=state;
    return [['背景',['仍有绿幕','残留浅绿','已清除'][k],k===2],['双眼',k===2&&!m?'被误扣':m===2?'眼周残留绿圈':m===1?'已保护':'尚无保护片',m===1],['轮廓',['边缘有锯齿','半透明软边','主体过软'][e],e===1]];
  }
  function actionLabel(i,s){return [s[0]===2?'重置色键':'收紧色键',['画眼部保护片','扩大保护片','收回大遮片'][s[1]],['羽化硬边','增加羽化','收回羽化'][s[2]],'撤掉保护片'][i];}
  globalThis.ChromaStudio={monitor,rows,actionLabel};
})();
