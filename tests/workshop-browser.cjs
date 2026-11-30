'use strict';
// Run against the unpacked site: node tests/workshop-browser.cjs
// Use --prepare for the managed preview, then open the printed file in the preview browser.
// The generated HTML is temporary and must be removed via --clean before releasing the site.
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const dist = path.resolve(__dirname, '../dist');
const fixture = path.join(dist, 'workshop-browser-check.html');

async function runChecks(plan) {
  const panel = document.querySelector('pre');
  const report = {status:'running', completed:0, routes:plan.length, actions:0, viewportPasses:{}, smoke:[], failures:[]};
  const published = () => {panel.textContent=JSON.stringify(report);};
  const check = (value,message) => {if (!value) throw new Error(message);};
  function frameAt(width,height) {
    const f=document.createElement('iframe');f.width=width;f.height=height;f.title=`Test ${width}×${height}`;
    f.style.cssText=`position:absolute;left:0;top:0;border:0;width:${width}px;height:${height}px;`;
    document.querySelector('#frames').append(f);return f;
  }
  function waitFor(doc, predicate, label) {
    if(predicate())return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const watcher=new MutationObserver(()=>{if(predicate()){clearTimeout(timer);watcher.disconnect();resolve();}});
      const timer=setTimeout(()=>{watcher.disconnect();reject(new Error('Timed out waiting for '+label));},10000);
      watcher.observe(doc.documentElement,{attributes:true,subtree:true,childList:true,characterData:true});
    });
  }
  function load(f,href,click) {
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{f.removeEventListener('load',loaded);reject(new Error('Navigation timeout '+href));},15000);
      function loaded(){clearTimeout(timeout);resolve(f.contentDocument);}
      f.addEventListener('load',loaded,{once:true});
      if(click)click();else f.src=href;
    });
  }
  async function open(f,id) {
    const doc=await load(f,'workshop/index.html?game='+id);
    await waitFor(doc,()=>!doc.getElementById('game')?.hidden && doc.getElementById('title')?.textContent,'game '+id);
    return doc;
  }
  function auditUI(doc,desktop) {
    const root=doc.documentElement;
    check(root.scrollWidth<=root.clientWidth+1,'Horizontal overflow: '+root.scrollWidth+'/'+root.clientWidth);
    if(desktop) {
      check(root.scrollHeight<=root.clientHeight+1,'Vertical overflow: '+root.scrollHeight+'/'+root.clientHeight);
      for (const selector of ['#board','#actions','.tools']) {
        const bounds=doc.querySelector(selector).getBoundingClientRect();
        check(bounds.top>=0 && bounds.bottom<=root.clientHeight+1,'Offscreen '+selector+' '+bounds.bottom+'/'+root.clientHeight);
      }
    }
  }
  function replay(doc,id,steps) {
    const query=id=>doc.getElementById(id);
    for(const [j,index] of steps.entries()) {
      const button=query('actions').querySelector('[data-action="'+index+'"]');
      check(button&&!button.disabled,`Game ${id}: action ${index} disabled at move ${j+1}`);
      button.click();
      if(j<steps.length-1)auditUI(doc,true);
      check(Number(query('steps').textContent)===j+1,`Game ${id}: click ${j+1} did not advance`);
    }
    check(query('dialog').open && query('modal-title').textContent==='挑战通过','No victory dialog '+id);
    check(query('best').textContent!=='—','Missing personal best '+id);
  }
  async function smoke(width,height) {
    const f=frameAt(width,height);const initial=await load(f,'index.html');const search=initial.querySelector('#gameSearch');
    check(search,'Missing catalog search');search.value='扣住绿眼睛';search.dispatchEvent(new Event('input',{bubbles:true}));
    const card=[...initial.querySelectorAll('#gameGrid a')].find(a=>a.textContent.includes('扣住绿眼睛'));
    check(card,'Search did not render game 633');
    const doc=await load(f,card.href,()=>card.click());await waitFor(doc,()=>doc.querySelector('#game')?.hidden===false,'normal catalog route');
    const q=id=>doc.getElementById(id);check(q('serial').textContent==='0633','Wrong route from search');
    auditUI(doc,width>=1280);const move=q('actions').querySelector('button:not(:disabled)');move.click();
    const board=q('board').innerText;q('pause').click();check(q('dialog').open&&q('modal-title').textContent==='已暂停','Pause failed');
    doc.dispatchEvent(new KeyboardEvent('keydown',{key:'1',bubbles:true}));check(q('steps').textContent==='1'&&q('board').innerText===board,'Pause failed to freeze');
    q('modal-actions').querySelector('button').click();check(!q('dialog').open,'Resume failed');q('undo').click();check(q('steps').textContent==='0','Undo failed');
    q('rules').click();check(q('modal-title').textContent==='玩法说明','Rules dialog failed');q('modal-actions').querySelector('button').click();
    const back=doc.querySelector('a[aria-label="返回游戏厅"]');const home=await load(f,back.href,()=>back.click());check(home.querySelector('#gameSearch'),'Back did not open homepage');
    report.smoke.push(width+'x'+height);f.remove();published();
  }
  try {
    for (const [w,h] of [[1280,720],[1440,900],[390,844]]) {
      try{await smoke(w,h);}catch(e){report.failures.push({smoke:w+'x'+h,message:String(e)});published();}
    }
    for (const [width,height] of [[1280,720],[1440,900]]) {
      let cursor=0;const size=width+'x'+height;report.viewportPasses[size]=0;
      const workers=Array.from({length:4},async()=>{
        const f=frameAt(width,height);
        while(cursor<plan.length){
          const [id,steps]=plan[cursor++];
          try{const doc=await open(f,id);auditUI(doc,true);replay(doc,id,steps);report.viewportPasses[size]++;report.actions+=steps.length;}
          catch(e){report.failures.push({id,size,message:String(e)});}
          report.completed++;if(report.completed%20===0)published();
        }
        f.remove();
      });
      await Promise.all(workers);published();
    }
  }catch(e){report.failures.push({fatal:String(e)});}
  report.status=report.failures.length?'failed':'passed';published();document.title=report.status+' · Arcade playback';
}
function prepare(){
 const routes=Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname,'workshop-replays.json'),'utf8')));
 assert.equal(routes.length,900,'Rebuild the full catalogue first');
 fs.writeFileSync(fixture,'<!doctype html><html lang="en"><meta charset="utf-8"><title>Arcade playback</title><h1>Arcade playback</h1><pre id="result"></pre><div id="frames" style="position:absolute;left:-2000px;top:0;overflow:hidden;width:1500px;height:950px"></div><script>('+runChecks.toString()+')('+JSON.stringify(routes)+')</script></html>');
}
async function main() {
 if(process.argv.includes('--clean')){fs.rmSync(fixture,{force:true});return;}
 prepare();if(process.argv.includes('--prepare')){console.log(path.basename(fixture));return;}
 let browser;
 try {
  const {chromium}=require('playwright');browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--allow-file-access-from-files']});
  const page=await browser.newPage();await page.goto(pathToFileURL(fixture).href);
  await page.waitForFunction(()=>['passed','failed'].some(s=>document.title.startsWith(s)),undefined,{timeout:15*60*1000});
  const report=JSON.parse(await page.locator('pre').innerText());console.log(JSON.stringify(report,null,2));assert.equal(report.status,'passed');
 }finally{await browser?.close();fs.rmSync(fixture,{force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
