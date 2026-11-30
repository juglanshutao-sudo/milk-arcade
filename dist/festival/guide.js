(() => {
  const sections=Array.from(document.querySelectorAll('main section'));
  const jumps=Array.from(document.querySelectorAll('nav a'));
  const lookup=document.getElementById('lookup');
  function filter() {
    const q=lookup.value.trim().toLowerCase(); let count=0;
    sections.forEach((section,i)=>{
      let visible=0;
      for(const entry of section.querySelectorAll('li')){
        entry.hidden=!entry.textContent.toLowerCase().includes(q);
        if (!entry.hidden) visible++;
      }
      section.hidden=!visible;jumps[i].hidden=!visible;count+=visible;
    });
    document.getElementById('found').textContent=q?'找到 '+count+' 款':'';
  }
  lookup.addEventListener('input',filter);
})();
