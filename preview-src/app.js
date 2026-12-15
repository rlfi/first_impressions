
/* ================= GUEST EXPERIENCE 2.0 PREVIEW ================= */
var PX = {
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  map:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  pin:'<path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  people:'<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.6"/><path d="M15 20a5 5 0 0 1 7.5-4.3"/>',
  book:'<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H11v17H5.5A2.5 2.5 0 0 0 3 22.5z"/><path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H13v17h5.5a2.5 2.5 0 0 1 2.5 2.5z"/>',
  chat:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H7l-4 3V11.5A8.5 8.5 0 0 1 11.5 3h1A8.5 8.5 0 0 1 21 11.5z"/>',
  text:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H7l-4 3V11.5A8.5 8.5 0 0 1 11.5 3h1A8.5 8.5 0 0 1 21 11.5z"/><path d="M8 10h8M8 14h5"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  q:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.5V14M12 17.5v.01"/>',
  hand:'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3 14.5a1.5 1.5 0 0 1 2.4-1.8L8 15"/>',
  baby:'<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/><path d="M10.5 8h.01M13.5 8h.01"/>',
  ext:'<path d="M14 4h6v6M10 14L20 4M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  arr:'<path d="M9 6l6 6-6 6"/>', check:'<path d="M5 12l5 5L20 7"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  leaf:'<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15"/><path d="M5 19l7-7"/>'
};
var pxI = n => `<svg class="i" viewBox="0 0 24 24">${PX[n]}</svg>`;

/* ---------- HOME ---------- */
(function(){
  document.getElementById('lx-bell').innerHTML = pxI('bell');
  const now = new Date(), h = now.getHours();
  document.getElementById('lx-greet').innerHTML = `Good ${h<12?'morning':h<17?'afternoon':'evening'},<br><i>Team.</i>`;
  document.getElementById('lx-date').textContent = now.toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'}).toUpperCase();
  const q = (icon,color,bg,label,act) => `<div class="lx-q" onclick="${act}"><div class="lx-qi" style="background:${bg};color:${color}">${pxI(icon)}</div>${label}</div>`;
  const row = (icon,color,bg,title,sub,act,href) => `<${href?`a href="${href}" target="_blank"`:`div onclick="${act}"`} class="lx-row"><div class="lx-ri" style="background:${bg};color:${color}">${pxI(icon)}</div><div><div class="lx-rt">${title}</div><div class="lx-rs">${sub}</div></div><span class="lx-arr">${pxI(href?'ext':'arr')}</span></${href?'a':'div'}>`;
  document.getElementById('lx-body').innerHTML =
    `<div class="lx-sec">Quick Access</div>
     <div class="lx-quick">
       ${q('pin','#F0A323','#FEF2DF','Campus<br>Map',"go('map')")}
       ${q('people','#7C5CBF','#EFE9FB','Find a<br>Ministry',"go('ministry')")}
       ${q('book','#4A90D9','#E8F2FC','Guest<br>Guide',"go('guide')")}
       ${q('chat','#E35660','#FDEAEC','Ask<br>ResLife',"go('chat')")}
     </div>
     <div class="lx-sec" style="margin-top:22px">Serving</div>
     <div class="lx-card">
       ${row('text','#E35660','#FDEAEC','Contact Your Captain',"Text if you can't serve","go('captains')")}
       ${row('phone','#16A394','#E2F6F2','Important Contacts','Staff &amp; emergency info',"go('contacts')")}
       ${row('q','#4A90D9','#E8F2FC','Quick Answers','Common questions',"go('search')")}
       ${row('hand','#3FB37F','#E6F7EE','Catch Team','Serve dates &amp; positions',"location.href='catch-team.html?theme=2'")}
     </div>
     <div id="cap-slot"></div>
     <div class="lx-sec" style="margin-top:22px">ResLife</div>
     <div class="lx-card">
       ${row('ext','#7C5CBF','#EFE9FB','ResLife Website','Ministries &amp; more','', 'https://reslife.org/')}
       ${row('cal','#0F7A6E','#E2F6F2','Classes &amp; Events',"See what's coming up",'', 'https://reslife.churchcenter.com/registrations/events')}
     </div>`;
})();

/* ---------- FIND A MINISTRY: grouped by audience ---------- */
var PX_GROUPS = [
  {k:'adults', t:'Adults', s:'Services, classes &amp; coffee', icon:'people', photo:'photos/adults.jpg', bg:'linear-gradient(135deg,#1E3A5F,#0E1B2C)',
    match:m=>!/school|grade|pre-k/i.test(m.title)},
  {k:'students', t:'Students', s:'Middle &amp; High School', icon:'star', photo:'photos/students.jpg?v=3', bg:'linear-gradient(135deg,#5B3F99,#2B1F4F)',
    match:m=>/school/i.test(m.title)},
  {k:'kids', t:'Kids', s:'6 weeks – 5th grade', icon:'baby', photo:'photos/kids.jpg', bg:'linear-gradient(135deg,#C2702A,#6E3A12)',
    match:m=>/grade|pre-k/i.test(m.title)}
];
var pxOpen = {adults:true, students:false, kids:false};
function buildMinistryToggle(){
  const labels=[{k:'sunam',l:'Sunday AM'},{k:'sunpm',l:'Sunday PM'},{k:'wed',l:'Wednesday'}];
  document.getElementById('ministry-toggle').innerHTML = labels.map(o=>
    `<button class="${o.k===currentDay?'active':''}" onclick="setDay('${o.k}')">${o.l}</button>`).join('');
}
function pxToggleGroup(k){ pxOpen[k]=!pxOpen[k]; renderMinistryList(); }
function renderMinistryList(){
  if (!PX_GROUPS) return;
  const items = ministries[currentDay].map((m,i)=>({m,i}));
  document.getElementById('ministry-list').innerHTML = dayNoteHTML(currentDay) + PX_GROUPS.map(g=>{
    const rows = items.filter(x=>g.match(x.m));
    if (!rows.length) return '';
    return `<div class="px-cat ${pxOpen[g.k]?'open':''}" style="background:linear-gradient(180deg,rgba(8,14,24,.05) 0%,rgba(8,14,24,.35) 45%,rgba(8,14,24,.82) 100%),url('${g.photo}') center/cover,${g.bg}" onclick="pxToggleGroup('${g.k}')">
        <div><div class="pc-t">${g.t}</div><div class="pc-s">${g.s} · ${rows.length}</div></div>
        <div class="pc-a">${pxI('arr')}</div></div>
      <div class="px-cat-list ${pxOpen[g.k]?'open':''}"><div class="list-card">${rows.map(({m,i})=>`
        <div class="list-row" onclick="openMinistry('${currentDay}',${i})">
          <div class="row-badge" style="background:${m.bg};color:${m.color};">${ic(m.icon)}</div>
          <div class="row-text"><h4>${m.title}</h4><p>${pinSvgSmall()}${m.loc}${m.pastor?' · '+m.pastor:''}</p></div>
          <div class="chev">${ic('chevron')}</div>
        </div>`).join('')}</div></div>`;
  }).join('') + '<div style="height:16px"></div>';
}

/* ---------- GUIDE: progress + collapsible sections ---------- */
let pxChecks = {}; try{ pxChecks = JSON.parse(localStorage.getItem('pxGuide')||'{}'); }catch(e){}
let pxGuideOpen = -1;
var PX_GTHUMB = ['g-welcome','g-initiative','g-available','g-visitors'];
function pxSaveChecks(){ try{ localStorage.setItem('pxGuide', JSON.stringify(pxChecks)); }catch(e){} }
function renderGuide(){
  const total = guideSections.reduce((n,s)=>n+s.items.length,0);
  const done = Object.values(pxChecks).filter(Boolean).length;
  const secsDone = guideSections.filter((s,si)=>s.items.every((_,ii)=>pxChecks[si+'-'+ii])).length;
  const pct = total ? Math.round(done/total*100) : 0;
  const C = 2*Math.PI*32;
  document.getElementById('guide-body').innerHTML = `
    <div class="px-prog">
      <div class="px-ring"><svg viewBox="0 0 76 76" width="76" height="76"><circle cx="38" cy="38" r="32" fill="none" stroke="#ECE9E3" stroke-width="7"/>
        <circle cx="38" cy="38" r="32" fill="none" stroke="#34C759" stroke-width="7" stroke-linecap="${pct?'round':'butt'}" stroke-dasharray="${C*pct/100} ${C}" transform="rotate(-90 38 38)"/></svg><b>${pct}%</b></div>
      <div style="flex:1"><div class="px-pt">Your Training Progress</div><div class="px-ps">${secsDone} of ${guideSections.length} sections complete</div><div class="px-bar"><i style="width:${pct}%"></i></div></div>
    </div>` +
    guideSections.map((s,si)=>{
      const all = s.items.every((_,ii)=>pxChecks[si+'-'+ii]);
      return `<div class="px-sec ${pxGuideOpen===si?'open':''}">
        <div class="px-sh" onclick="pxGuideOpen=(pxGuideOpen===${si}?-1:${si});renderGuide()">
          <div class="px-thumb ${PX_GTHUMB[si]?'':'px-thumb-ic'}" style="${PX_GTHUMB[si]?`background-image:url(photos/${PX_GTHUMB[si]}.jpg)`:''}">${PX_GTHUMB[si]?'':ic(s.icon)}${all?`<span class="px-tick">${pxI('check')}</span>`:''}</div>
          <div><div class="px-st">${s.title}</div><div class="px-sc">${s.items.length} practices</div></div>
          <div class="px-sa">${pxI('arr')}</div></div>
        <div class="px-items">${s.items.map((t,ii)=>{const on=pxChecks[si+'-'+ii];
          return `<div class="px-it ${on?'on':''}" onclick="pxChecks['${si}-${ii}']=!pxChecks['${si}-${ii}'];pxSaveChecks();renderGuide()"><div class="px-cb">${on?pxI('check'):''}</div><span>${t}</span></div>`;}).join('')}</div>
      </div>`;}).join('') +
    doorMapSectionHTML() +
    `<div class="px-quote"><div>See a need.<br>Fill a need.</div><small>PHILIPPIANS 2:4</small></div>
     <button class="px-reset" onclick="if(confirm('Reset your checklist?')){pxChecks={};pxSaveChecks();renderGuide();}">Reset checklist</button><div style="height:20px"></div>`;
}
renderGuide();

/* ---------- NURSERY ---------- */
function buildNurseryToggle(){
  document.getElementById('nursery-toggle').innerHTML = `
    <button class="${nurseryLevel==='lower'?'active':''}" onclick="setNurseryLevel('lower')">Lower Level</button>
    <button class="${nurseryLevel==='upper'?'active':''}" onclick="setNurseryLevel('upper')">Upper Level</button>`;
}
function renderNursery(){
  const list = nurseryLevel==='lower'?nurseryLower:nurseryUpper;
  const lvl = nurseryLevel==='lower'?'Lower Level':'Upper Level';
  document.getElementById('nursery-grid').innerHTML = list.map(([name,emoji])=>`
    <div class="animal-card"><img class="animal-ill" src="illus3d/${name==='The Big Room'?'big-room':name.toLowerCase()}.png" alt=""><span class="name">${name}</span><span class="lvl">${lvl}</span><span class="an-arr"><svg class="i" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></div>`).join('');
}
buildNurseryToggle(); renderNursery(); buildMinistryToggle(); renderMinistryList();

/* ---------- AREA PHOTOS (real ResLife photos where we have them) ---------- */
var AREA_PHOTOS = [
  [/^Worship Center: Balcony/, 'photos/areas/balcony.jpg'],
  [/^Worship Center/, 'photos/areas/worship-center.jpg'],
  [/^Olive Tree/, 'photos/areas/olive-tree.jpg'],
  [/^ResCenter$/, 'photos/areas/rescenter.jpg'],
  [/^Community Room$/, 'photos/areas/community-room.jpg'],
  [/^Chapel$/, 'photos/areas/chapel.jpg'],
  [/^Noah/, 'photos/areas/noahs-ark.jpg'],
  [/^ResKids$/, 'photos/areas/reskids.jpg'],
  [/^The Zone/, 'photos/areas/reskids.jpg'],
  [/^Oneighty/, 'photos/areas/oneighty.jpg'],
  [/^Guest Services – Atrium/, 'photos/areas/gs-atrium.jpg'],
  [/^Guest Services – Main Entrance/, 'photos/doors/door-k.jpg'],
  [/Ground Floor \(9th/, 'photos/areas/ground-floor.jpg'],
  [/^Atrium$/, 'photos/areas/atrium.jpg?v=2']
];
function areaPhoto(name){ const hit = AREA_PHOTOS.find(([re])=>re.test(name||'')); return hit ? hit[1] : null; }
(function(){
  const origSel = selectRoom;
  selectRoom = function(id){
    origSel(id);
    const ph = areaPhoto(roomById(id).name), card = document.querySelector('#room-detail-slot .room-detail');
    if (ph && card) card.insertAdjacentHTML('afterbegin', `<div class="rd-banner" style="background-image:url(${ph})"></div>`);
  };
  if (typeof selectedRoom!=='undefined' && selectedRoom) selectRoom(selectedRoom);
  const origMin = openMinistry;
  openMinistry = function(day, i){
    if (ministries[day][i] && ministries[day][i].url) return origMin(day, i);
    origMin(day, i);
    const m = ministries[day][i]; let ph = null;
    if (m.mapRoom){ const r = roomById(m.mapRoom); ph = r && areaPhoto(r.name); }
    if (!ph) ph = {'Free Coffee':'photos/areas/community-room.jpg'}[m.title] || null;
    ph = ({'sunpm:Main Service':'photos/sunday-night.jpg'})[day+':'+m.title] || ph;
    const hero = document.querySelector('#md-body .detail-hero');
    const brand = {'Iglesia Vida':'photos/iglesia-vida.jpg'}[m.title];
    if (hero && brand){ hero.classList.add('has-brand'); hero.insertAdjacentHTML('afterbegin', `<img class="md-brand" src="${brand}" alt="${m.title}">`); ph = null; }
    if (hero && /ResKids|Zone/.test(m.loc||'')){ hero.classList.add('is-reskids'); hero.insertAdjacentHTML('afterbegin','<img class="rk-logo" src="photos/reskids-white.png" alt="ResKids">'); }
    if (ph && hero){ hero.classList.add('has-photo'); hero.style.setProperty("--ph", `linear-gradient(180deg,rgba(14,27,44,.3),rgba(14,27,44,.9)),url(${ph}) center/cover`); }
  };
})();

/* ---------- SEARCH: keyword matching + quick answers ---------- */
var PX_STOP = new Set('where whats what is are the a an closest nearest near how do does i im to find can for my of in at on and me get there it you your go with show tell about please s'.split(' '));
var PX_SYN = {bathroom:'restroom',bathrooms:'restroom',toilet:'restroom',toilets:'restroom',washroom:'restroom',restrooms:'restroom',elevators:'elevator',kids:'kid',children:'kid',child:'kid',cafe:'café'};
function pxTokens(q){
  return q.toLowerCase().replace(/[’']/g,'').split(/[^a-z0-9é]+/).filter(Boolean)
    .map(w=>PX_SYN[w]||w).filter(w=>!PX_STOP.has(w))
    .map(w=>w.length>4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0,-1) : w).filter(w=>w.length>2 || /\d/.test(w));
}
runSearch = function(){
  const raw = document.getElementById('search-input').value.trim();
  const q = raw.toLowerCase();
  const defaultEl = document.getElementById('search-default');
  const resultsEl = document.getElementById('search-results');
  if(!q){ defaultEl.style.display=''; resultsEl.style.display='none'; return; }
  defaultEl.style.display='none'; resultsEl.style.display='';
  const toks = pxTokens(q);
  const scored = searchIndex.map(it=>{
    const t = it.title.toLowerCase(), s = it.sub.toLowerCase();
    let sc = (t.includes(q)?10:0) + (s.includes(q)?4:0);
    toks.forEach(w=>{ if(t.includes(w)) sc+=3; else if(s.includes(w)) sc+=1; });
    return {it, sc};
  }).filter(x=>x.sc>0).sort((a,b)=>b.sc-a.sc).slice(0,12).map(x=>x.it);
  const qn = ' '+toks.join(' ')+' ';
  const answers = chatRules.filter(r=>r.kw.some(k=>{ const kt = pxTokens(k).join(' '); const kw = new RegExp('(^|[^a-z0-9])'+k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z0-9]|$)'); return (kt && qn.includes(' '+kt+' ')) || kw.test(q); })).slice(0,2);
  const esc = s => s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const dm = q.match(/\b(?:door|entrance|entry)\s*([a-z])\b/);
  const dL = dm && guestDoors.includes(dm[1].toUpperCase()) ? dm[1].toUpperCase() : null;
  let html = dL ? `<div class="list-card px-door-hit"><div class="list-row" onclick="showDoorOutside('${dL}')">
      ${DOOR_PHOTOS[dL] ? `<div class="px-door-ph" style="background-image:url('${DOOR_PHOTOS[dL]}')"></div>` : `<div class="door-badge">${dL}</div>`}
      <div class="row-text"><h4>Door ${dL}</h4><p>See it on the outside map</p></div>
      <div class="chev">${ic('chevron')}</div></div></div>` : '';
  html += answers.map(r=>`<div class="sr-answer"><div class="sr-k">Quick answer</div><div class="sr-a">${r.a}</div>${/restroom|elevator/.test(r.kw.join(' '))?`<button class="sr-btn" onclick="go('map')">Open Campus Map</button>`:''}</div>`).join('');
  if (scored.length) html += `<div class="list-card">${scored.map(m=>`
    <div class="list-row" onclick="searchIndex_click(${searchIndex.indexOf(m)})">
      <div class="row-badge" style="background:${m.bg};color:${m.color};">${ic(m.icon)}</div>
      <div class="row-text"><h4>${m.title}</h4><p>${m.sub}</p></div>
      <div class="chev">${ic('chevron')}</div>
    </div>`).join('')}</div>`;
  if (!html) html = `<div class="cta-block"><p>No results for "${esc(raw)}".</p></div>`;
  resultsEl.innerHTML = html;
};

/* ---------- MAP: expand the campus map full screen (pins stay live) ---------- */
function pxZoomFoot(){
  const z = document.getElementById('zoomer'); if(!z || !z.classList.contains('open') || !z.dataset.map) return;
  const r = roomById(selectedRoom);
  document.getElementById('zm-foot').innerHTML = r ? `<div class="zm-chip"><span class="zm-dot" style="background:${r.color}"></span><span class="zm-name">${r.name}</span>
    <button onclick="closeZoom();setTimeout(()=>document.getElementById('room-detail-slot').scrollIntoView({behavior:'smooth'}),80)">Details</button></div>` : '';
  z.classList.toggle('has-foot', !!r);
}
function pxExpandMap(){
  if (currentFloor==='outside') { openDoorMap(); return; }
  const holder = document.getElementById(currentFloor==='upper' ? 'floor-upper-wrap' : 'floor-main-wrap');
  const el = holder.querySelector('.map-img-wrap'); if(!el) return;
  openZoom(currentFloor==='upper' ? 'Main Level' : 'Level 1', el, ()=>{ holder.appendChild(el); document.getElementById('zoomer').dataset.map=''; });
  document.getElementById('zoomer').dataset.map = '1';
  pxZoomFoot();
}
(function(){
  const mw = document.querySelector('#screen-map .map-wrap');
  mw.insertAdjacentHTML('beforeend', `<button class="map-exp" onclick="pxExpandMap()"><svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>Expand</button>`);
  mw.querySelectorAll('.map-img').forEach(img=>img.addEventListener('click', ()=>{ if(!document.getElementById('zoomer')?.classList.contains('open')) pxExpandMap(); }));
  const prev = selectRoom;
  selectRoom = function(id){ prev(id); pxZoomFoot(); };
})();

/* ---------- CONTACTS: every phone number becomes a tap-to-call button ---------- */
(function(){
  const body = document.getElementById('contacts-body'); if(!body) return;
  const PHONE = /(\(?\d{3}\)?[\s.\-]?\d{3}[.\-]\d{4})(\s*OPT\.?\s*(\d))?/g;
  const CALL = '<svg class="i" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>';
  const walk = el => {
    [...el.childNodes].forEach(n=>{
      if (n.nodeType===3 && PHONE.test(n.nodeValue)){
        PHONE.lastIndex = 0;
        const html = n.nodeValue.replace(PHONE, (all, num, optPart, opt)=>{
          const digits = num.replace(/\D/g,'');
          return `<a class="ux-call" href="tel:+1${digits}${opt?','+opt:''}">${CALL}<span>${num}${opt?' · opt '+opt:''}</span></a>`;
        });
        const span = document.createElement('span'); span.innerHTML = html; n.replaceWith(...span.childNodes);
      } else if (n.nodeType===1 && n.tagName!=='A') walk(n);
    });
  };
  walk(body);
  const a = body.querySelector('.alert-card .a-head'); if (a) a.lastChild.textContent = ' IF YOU NEED HELP NOW';
  body.querySelectorAll('.alert-card p').forEach(p=>{
    const t = p.lastChild; if (t && t.nodeType===3 && /^\s*—\s*/.test(t.nodeValue)){
      const s = document.createElement('small'); s.className='ux-note'; s.textContent = t.nodeValue.replace(/^\s*—\s*/,''); s.textContent = s.textContent.charAt(0).toUpperCase()+s.textContent.slice(1); t.replaceWith(s);
    }
  });
})();

/* ---------- HOME: captain sign-up banner sits under the Serving rows ---------- */
(function(){ const b=document.getElementById('cap-banner'), slot=document.getElementById('cap-slot'); if(b&&slot) slot.appendChild(b); })();
/* ---------- MAP: hero shows the selected area's photo ---------- */
(function(){
  const hero = document.querySelector('#screen-map .ph-hero'); if(!hero) return;
  const eye = hero.querySelector('.ph-eye'), h = hero.querySelector('.ph-h'), sub = hero.querySelector('.ph-sub');
  const def = {eye:eye.innerHTML, h:h.innerHTML, sub:sub.innerHTML};
  const layer = document.createElement('div'); layer.className = 'ph-swap'; hero.insertBefore(layer, hero.firstChild);
  function reset(){ hero.classList.remove('has-area'); eye.innerHTML=def.eye; h.innerHTML=def.h; sub.innerHTML=def.sub; }
  function show(r){
    const ph = areaPhoto(r.name);
    if(!ph){ reset(); return; }
    layer.style.backgroundImage = `url(${ph})`;
    hero.classList.add('has-area');
    eye.innerHTML = 'CAMPUS MAP · ' + (r.floor==='upper' ? 'MAIN LEVEL' : 'LEVEL 1');
    h.textContent = r.name.replace(/\s*\((Door|Doors)[^)]*\)\s*$/,'');
    sub.textContent = 'Suggested entrance: ' + r.entrance;
  }
  const sel = selectRoom; selectRoom = function(id){ sel(id); const r = roomById(id); if(r) show(r); };
  const sf = setFloor; setFloor = function(f){ sf(f); reset(); };
})();
