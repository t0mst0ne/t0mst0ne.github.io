'use strict';
(() => {
  const {deck}=JSON.parse(document.getElementById('deck-data').textContent);
  const $=s=>document.querySelector(s);
  const all=[...document.querySelectorAll('.slide')];
  let current=0,returnFocus=new Map();
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function render(index,updateURL=true){
    current=clamp(Number.isFinite(index)?Math.trunc(index):0,0,all.length-1);
    all.forEach((s,i)=>{s.hidden=i!==current;s.classList.toggle('active',i===current)});
    all[current].querySelectorAll('.gallery-frame:not([hidden]) img').forEach(img=>{img.loading='eager'});
    $('#counter').textContent=`${String(current+1).padStart(2,'0')} / ${all.length}`;
    $('#prev').disabled=current===0;$('#next').disabled=current===all.length-1;
    $('#progress-fill').style.width=`${(current+1)/all.length*100}%`;
    document.title=`${current+1}/${all.length} · ${all[current].dataset.title}｜${deck.title}`;
    if(updateURL){const u=new URL(location.href);u.searchParams.delete('source');u.hash=`slide=${current+1}`;history.replaceState(null,'',u)}
    buildToc();
  }
  function show(id){const d=$(id);if(d.open)return;returnFocus.set(d,document.activeElement);d.showModal();if(id==='#toc-dialog')$('#toc-search').focus()}
  function close(d){d.close();const f=returnFocus.get(d);if(f&&f.isConnected&&!f.closest('[hidden]'))f.focus()}
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>close(b.closest('dialog'))));
  document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('cancel',e=>{e.preventDefault();close(d)});d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close(d)}})});
  function go(index){render(index);const target=all[current].querySelector('h2,h1');if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}}
  function buildToc(){
    const q=$('#toc-search').value.trim().toLocaleLowerCase();
    const candidates=all.map((s,i)=>({s,i})).filter(({s})=>s.textContent.toLocaleLowerCase().includes(q));
    $('#toc-grid').innerHTML=candidates.map(({s,i})=>`<button class="toc-item" data-index="${i}" aria-current="${current===i}"><span>SLIDE ${String(i+1).padStart(2,'0')}</span>${esc(s.dataset.title)}</button>`).join('');
    $('#toc-status').textContent=q?`找到 ${candidates.length} 張投影片`:'';
    $('#toc-grid').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{close($('#toc-dialog'));go(Number(b.dataset.index))}));
  }
  document.querySelectorAll('.figure-gallery').forEach(g=>{
    const frames=[...g.querySelectorAll('.gallery-frame')],buttons=[...g.querySelectorAll('[data-figure-select]')];
    function select(n){frames.forEach((f,i)=>{f.hidden=i!==n});frames[n].querySelector('img').loading='eager';buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));g.querySelector('.gallery-counter').textContent=`${n+1} / ${frames.length}`}
    buttons.forEach(b=>b.addEventListener('click',()=>select(Number(b.dataset.figureSelect))));
    g.querySelectorAll('.figure-zoom').forEach(b=>b.addEventListener('click',()=>{const img=b.querySelector('img');$('#zoom-title').textContent='教學圖片放大';$('#zoom-image').src=img.src;$('#zoom-image').alt=img.alt;show('#zoom-dialog')}));
  });
  document.querySelectorAll('.bayes-lab').forEach(lab=>{
    const slider=lab.querySelector('.bayes-range');
    function update(){
      const p=Number(slider.value)/100,tp=1000*p*.9,fn=1000*p*.1,fp=1000*(1-p)*.1,tn=1000*(1-p)*.9;
      lab.querySelector('.bayes-pretest').textContent=`${slider.value}%`;
      lab.querySelector('.bayes-summary').textContent=`陽性預測值 PPV ${(100*tp/(tp+fp)).toFixed(1)}% · 陰性預測值 NPV ${(100*tn/(tn+fn)).toFixed(1)}%`;
      lab.querySelector('.bayes-grid').innerHTML=[[`真陽性`,tp],[`偽陽性`,fp],[`偽陰性`,fn],[`真陰性`,tn]].map(([name,n])=>`<div><span>${name}</span><strong>${Math.round(n)} 人</strong></div>`).join('');
    }
    slider.addEventListener('input',update);update();
  });
  $('#prev').addEventListener('click',()=>render(current-1));$('#next').addEventListener('click',()=>render(current+1));
  $('#toc-open').addEventListener('click',()=>show('#toc-dialog'));$('#toc-search').addEventListener('input',buildToc);
  $('#print').addEventListener('click',()=>window.print());
  async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else $('#app-status').textContent='此瀏覽器未提供全螢幕功能。'}catch{$('#app-status').textContent='無法啟動全螢幕，請使用瀏覽器全螢幕選項。'}}
  $('#fullscreen').addEventListener('click',fullscreen);
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(Number(b.dataset.go))));
  document.querySelectorAll('.quiz-options button').forEach(b=>b.addEventListener('click',()=>{const q=b.closest('.quiz'),answer=Number(q.dataset.answer),option=Number(b.dataset.option);q.querySelectorAll('button').forEach(x=>{x.classList.remove('correct','incorrect');x.setAttribute('aria-pressed','false')});b.classList.add(option===answer?'correct':'incorrect');b.setAttribute('aria-pressed','true');q.querySelector('.quiz-feedback').textContent=(option===answer?'答對了。':'請再想一想。')+q.querySelector('.quiz-feedback').dataset.explanation}));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){const dialogs=[...document.querySelectorAll('dialog[open]')];if(dialogs.length){e.preventDefault();close(dialogs.at(-1));return}}
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(e.target.closest('input,textarea,select,[contenteditable=true]'))return;
    const open=[...document.querySelectorAll('dialog[open]')];
    if(open.length)return;
    if(e.target.closest('button,a')&&e.key===' ')return;
    const key=e.key.toLowerCase();
    if(['arrowright','pagedown',' '].includes(key)){e.preventDefault();render(current+1)}
    else if(['arrowleft','pageup'].includes(key)){e.preventDefault();render(current-1)}
    else if(key==='home'){e.preventDefault();render(0)}
    else if(key==='end'){e.preventDefault();render(all.length-1)}
    else if(key==='g')show('#toc-dialog');else if(key==='f')fullscreen();
  });
  function fromHash(){const m=location.hash.match(/^#slide=(\d+)$/);render(m?Number(m[1])-1:0,false)}
  window.addEventListener('hashchange',fromHash);fromHash();
})();
