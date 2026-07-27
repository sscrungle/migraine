// app.js - simple single-user migraine tracker using localStorage
(function(){
  const STORAGE_KEY = 'migraine_entries_v1';
  const DRAFT_KEY = 'migraine_draft_v1';

  // DOM refs
  const views = {home:el('home'), quick:el('quick'), history:el('history'), deep:el('deep')};
  const navHome = el('nav-home'), navQuick = el('nav-quick'), navHistory = el('nav-history'), navDeep = el('nav-deep');

  // form fields
  const form = el('log-form');
  const fields = ['date','time','intensity','duration','symptoms','activity','cycle','foods','meds','triggers','notes'];

  // init
  navHome.onclick = ()=>show('home');
  navQuick.onclick = ()=>openQuick();
  navHistory.onclick = ()=>show('history');
  navDeep.onclick = ()=>show('deep');

  el('new-entry').onclick = ()=>startNew();
  el('done').onclick = ()=>{ show('home'); renderHistory(); };
  el('intensity').oninput = ()=>el('intensity-val').textContent = el('intensity').value;
  el('deep-run').onclick = ()=>renderDeepDive();

  // wire inputs to autosave
  fields.forEach(id => {
    const node = el(id);
    if(!node) return;
    node.addEventListener('input', autosaveDraft);
    node.addEventListener('change', autosaveDraft);
  });

  document.addEventListener('click', (e)=>{
    const item = e.target.closest('.history-item');
    if(item && !e.target.closest('.history-actions')){
      loadEntry(item.dataset.id);
    }
  });

  // delete handler
  document.addEventListener('click', (e)=>{
    if(e.target.matches('.delete-btn')){
      const id = e.target.dataset.id;
      if(confirm('Delete this entry?')){ deleteEntry(id); renderHistory(); show('history'); }
    }
  });

  // helpers
  function el(id){return document.getElementById(id)}

  function readStorage(){
    try{ return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }catch(e){return []}
  }
  function writeStorage(arr){ localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); }

  function saveEntry(entry){
    const all = readStorage();
    const idx = all.findIndex(x=>x.id===entry.id);
    if(idx>=0) all[idx]=entry; else all.unshift(entry);
    writeStorage(all);
  }

  function deleteEntry(id){
    const all = readStorage().filter(e=>e.id!==id);
    writeStorage(all);
    // clear draft if it was the deleted one
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY)||'null');
    if(draft && draft.id===id){ localStorage.removeItem(DRAFT_KEY); }
  }

  function startNew(){
    const entry = blankEntry();
    localStorage.setItem(DRAFT_KEY, JSON.stringify(entry));
    populateForm(entry);
    show('quick');
  }

  function blankEntry(){
    return {
      id: uuid(),
      date: todayISO(),
      time: '',
      intensity: 5,
      duration: '',
      symptoms: '',
      activity: '',
      cycle: 'unknown',
      foods: '',
      meds: '',
      triggers: '',
      notes: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  }

  function autosaveDraft(){
    let draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if(!draft){ draft = blankEntry(); }
    fields.forEach(id=>{ const n = el(id); if(n) draft[id]=n.value; });
    draft.intensity = Number(draft.intensity||5);
    draft.updated_at = new Date().toISOString();
    // immediately persist as an official entry so history updates live
    saveEntry(draft);
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    renderHistory();
  }

  function populateForm(entry){
    el('entry-id').value = entry.id;
    fields.forEach(id=>{ const n = el(id); if(n) n.value = entry[id] || ''; });
    el('intensity-val').textContent = el('intensity').value;
  }

  function loadEntry(id){
    const all = readStorage();
    const entry = all.find(e=>e.id===id);
    if(!entry) return alert('Entry not found');
    // make it the draft too
    localStorage.setItem(DRAFT_KEY, JSON.stringify(entry));
    populateForm(entry);
    show('quick');
  }

  function renderHistory(){
    const list = el('history-list'); list.innerHTML='';
    const all = readStorage();
    if(all.length===0){ list.innerHTML='<div class="muted">No entries yet.</div>'; return; }
    all.forEach(e=>{
      const d = document.createElement('div'); d.className='history-item'; d.dataset.id=e.id;
      const left = document.createElement('div'); left.className='history-meta';
      left.innerHTML = `<strong>${e.date}</strong> • Intensity: ${e.intensity} ${e.activity?'<br/>'+escapeHtml(e.activity):''}`;
      const right = document.createElement('div'); right.className='history-actions';
      right.innerHTML = `<button class="delete-btn" data-id="${e.id}">Delete</button>`;
      d.appendChild(left); d.appendChild(right); list.appendChild(d);
    });
  }

  function renderDeepDive(){
    const out = el('deep-output');
    const all = readStorage();
    if(all.length===0){ out.innerHTML = '<p class="muted">No data to analyze yet. Add some entries first.</p>'; return; }

    // foods analysis
    const foodMap = {};
    all.forEach(e=>{
      const foods = (e.foods||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
      foods.forEach(f=>{
        if(!foodMap[f]) foodMap[f] = {count:0,totalIntensity:0};
        foodMap[f].count++; foodMap[f].totalIntensity += (Number(e.intensity)||0);
      });
    });

    let foodLines = [];
    Object.keys(foodMap).sort((a,b)=>foodMap[b].count-foodMap[a].count).slice(0,8).forEach(f=>{
      const info = foodMap[f];
      const avg = (info.totalIntensity/info.count).toFixed(1);
      foodLines.push(`${capitalize(f)} happened ${info.count} time(s) — average intensity ${avg}`);
    });

    // cycle analysis
    const cycleMap = {};
    all.forEach(e=>{
      const c = e.cycle || 'unknown';
      if(!cycleMap[c]) cycleMap[c] = {count:0,totalIntensity:0};
      cycleMap[c].count++; cycleMap[c].totalIntensity += (Number(e.intensity)||0);
    });
    const cycleLines = Object.keys(cycleMap).map(c=>{
      const info = cycleMap[c]; return `${capitalize(c)}: ${info.count} entries, avg intensity ${(info.totalIntensity/info.count).toFixed(1)}`;
    });

    // triggers
    const trigMap = {};
    all.forEach(e=>{
      const ts = (e.triggers||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
      ts.forEach(t=>{ if(!trigMap[t]) trigMap[t]={count:0}; trigMap[t].count++; });
    });
    const trigLines = Object.keys(trigMap).sort((a,b)=>trigMap[b].count-trigMap[a].count).slice(0,8).map(t=>`${capitalize(t)}: ${trigMap[t].count}`);

    // narrative
    let narrative = `<h3>Summary</h3>`;
    narrative += `<p>You have ${all.length} logged migraine event(s). Here are the notable patterns:</p>`;
    if(foodLines.length) narrative += `<h4>Foods & Drinks</h4><ul>${foodLines.map(l=>`<li>${escapeHtml(l)}</li>`).join('')}</ul>`;
    if(trigLines.length) narrative += `<h4>Suspected Triggers</h4><ul>${trigLines.map(l=>`<li>${escapeHtml(l)}</li>`).join('')}</ul>`;
    if(cycleLines.length) narrative += `<h4>Cycle Phase</h4><ul>${cycleLines.map(l=>`<li>${escapeHtml(l)}</li>`).join('')}</ul>`;

    // suggestion
    narrative += `<h4>Suggestions</h4><p>Try noting when you consume the items above and whether intensity changes. Use the Quick Log to capture context in the moment. If you want, export your data for a backup.</p>`;

    out.innerHTML = narrative;
  }

  // utilities
  function todayISO(){ const d=new Date(); return d.toISOString().slice(0,10); }
  function uuid(){ return 'id-'+Math.random().toString(36).slice(2,10)+'-'+Date.now().toString(36).slice(-6); }
  function capitalize(s){ if(!s) return ''; return s[0].toUpperCase()+s.slice(1); }
  function escapeHtml(s){ return (s||'').toString().replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c])); }

  function show(name){ Object.keys(views).forEach(k=>{ views[k].hidden = (k!==name); });
    if(name==='home') renderHome(); if(name==='history') renderHistory(); if(name==='deep') renderDeepDive(); }

  function renderHome(){
    const q = randomQuestion(); el('home-question').textContent = q;
  }

  function randomQuestion(){
    const qs = [
      "How are ya feeling?",
      "Hope you're doing okay today.",
      "Sending calm vibes — how's your head?",
      "Quick check-in: any new triggers lately?",
      "Remember to breathe — how are you feeling?"
    ];
    return qs[Math.floor(Math.random()*qs.length)];
  }

  // load draft if exists
  function openQuick(){
    let draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if(!draft){ draft = blankEntry(); localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); saveEntry(draft); }
    populateForm(draft); show('quick');
  }

  // startup
  (function init(){
    renderHome(); renderHistory();
    // ensure draft exists
    if(!localStorage.getItem(DRAFT_KEY)){
      const d = blankEntry(); localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); saveEntry(d);
    }
  })();

})();
