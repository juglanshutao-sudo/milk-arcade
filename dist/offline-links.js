// Static hosts resolve directory URLs. Local files need the index filename.
if(location.protocol==='file:'){
  const localIndex = anchor => {
    const href=anchor.getAttribute('href');
    if(!href||!/^([^:#?]+\/)([?#].*)?$/.test(href)||href.startsWith('//'))return;
    anchor.setAttribute('href',href.replace(/\/(?=[?#]|$)/,'/index.html'));
  };
  const fix = root => {
    if(root.nodeType!==1)return;
    if(root.tagName==='A')localIndex(root);
    root.querySelectorAll('a[href]').forEach(localIndex);
  };
  new MutationObserver(records=>{for(const record of records){if(record.type==='attributes')localIndex(record.target);else record.addedNodes.forEach(fix);}}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
  fix(document.documentElement);
}
