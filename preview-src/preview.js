/* ---------- PREVIEW: map hero shows the selected area's photo ---------- */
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
