/* ===== FUSION ACCUEIL : nouveaux articles Firestore + réparation photos ===== */
(function(){
  var FB_KEY = 'AIzaSyAnLLXpUC35OleB0hCLUXnLU0lMiesY7j4';
  var PID = 'project-f4477c80-7c55-4db7-b2e';
  var FS_ARTS = {};
  var inRender = false;
  var isFixing = false;

  // 1. Forcer l'affichage des images (enlever opacity:0)
  var st = document.createElement('style');
  st.textContent = 'img[data-ok="0"]{opacity:1 !important;}';
  document.head.appendChild(st);

  function val(f){
    if(!f) return undefined;
    if('stringValue' in f) return f.stringValue;
    if('integerValue' in f) return Number(f.integerValue);
    if('doubleValue' in f) return f.doubleValue;
    if('booleanValue' in f) return f.booleanValue;
    if('timestampValue' in f) return Date.parse(f.timestampValue) || 0;
    if('nullValue' in f) return null;
    if('arrayValue' in f) return (f.arrayValue.values || []).map(val);
    if('mapValue' in f){ var o={}, m=f.mapValue.fields||{}; for(var k in m) o[k]=val(m[k]); return o; }
    return undefined;
  }
  function fields(f){
    var o={}; if(!f) return o;
    for(var k in f){ var v=val(f[k]); if(v!==undefined) o[k]=v; }
    return o;
  }
  function imgOk(u){ return typeof u==='string' && (/^https?:\/\//i.test(u) || /^data:image\//i.test(u)); }
  function cleanApiId(id){ return String(id||'').replace(/^fs_art_/i,''); }
  function imgUrlFor(id, existing){
    if(imgOk(existing) && existing.indexOf('/api/img?') < 0) return existing;
    return location.origin + '/api/img?id=' + encodeURIComponent(cleanApiId(id) || id);
  }

  // 2. Charger les articles depuis Firestore
  async function chargerFirestore(){
    try{
      var url = 'https://firestore.googleapis.com/v1/projects/'+PID+'/databases/(default)/documents/articles?pageSize=300&key='+FB_KEY;
      var r = await fetch(url, {cache:'no-store'});
      if(!r.ok) return;
      var j = await r.json();
      var docs = j.documents || [];
      var now = Date.now();
      docs.forEach(function(d, idx){
        var o = fields(d.fields);
        var id = d.name.split('/').pop();
        if(!id || !o.name) return;
        var rawImg = imgOk(o.img) ? o.img : '';
        FS_ARTS[id] = {
          id: id,
          name: o.name || 'Article',
          price: Number(o.price) || 0,
          cat: o.cat || 'Homme / femme',
          desc: o.desc || '',
          date: Number(o.date) || (now - idx*1000),
          shopId: o.shopId || '',
          shopName: o.shopName || 'BOUBA STOR',
          owner: o.owner || '',
          phone: o.phone || '',
          img: rawImg || imgUrlFor(id),
          stock: o.stock !== false
        };
      });
      fusionnerDansS();
    }catch(e){ console.warn('fusion:', e); }
  }

  function fusionnerDansS(){
    if(!window.S) return false;
    S.products = S.products || {};
    var changed = false;
    Object.keys(FS_ARTS).forEach(function(id){
      var a = FS_ARTS[id];
      if(!S.products[id]){
        S.products[id] = Object.assign({}, a);
        changed = true;
      } else {
        var p = S.products[id];
        var bad = !p.img || p.img.indexOf('icon-')>-1 || p.img.indexOf('data:image/gif')>-1;
        if(bad && a.img){ p.img = a.img; changed = true; }
        if(!p.shopName && a.shopName){ p.shopName=a.shopName; changed=true; }
        if(!p.phone && a.phone){ p.phone=a.phone; changed=true; }
      }
    });
    return changed;
  }

  if(typeof window.renderStore === 'function'){
    var _rs = window.renderStore;
    window.renderStore = function(){
      if(inRender) return _rs.apply(this, arguments);
      inRender = true;
      try{ fusionnerDansS(); }catch(e){}
      var res = _rs.apply(this, arguments);
      inRender = false;
      setTimeout(fixImages, 150);
      return res;
    };
  }
  if(typeof window.renderAll === 'function'){
    var _ra = window.renderAll;
    window.renderAll = function(){
      try{ fusionnerDansS(); }catch(e){}
      return _ra.apply(this, arguments);
    };
  }

  // 3. Réparer les images (grille + fiche ?a=ID)
  function fixImages(){
    if(isFixing) return;
    isFixing = true;
    try{
      document.querySelectorAll('img[data-ok="0"], img[data-ig-dead]').forEach(function(im){
        im.setAttribute('data-ok','1');
        im.style.opacity='1';
        var pid = im.getAttribute('data-pid') || im.getAttribute('data-aid');
        if(pid && (!im.src || im.src.indexOf('icon-')>-1 || im.src.indexOf('data:image/gif')>-1)){
          im.src = imgUrlFor(pid);
        }
      });

      document.querySelectorAll('#grid .card').forEach(function(c){
        var pid = c.getAttribute('data-pid') || c.getAttribute('data-aid');
        if(!pid) return;
        var im = c.querySelector('img');
        if(!im) return;
        im.setAttribute('data-ok','1');
        im.style.opacity='1';
        var src = im.getAttribute('src') || '';
        var bad = !src || src.indexOf('icon-')>-1 || src.indexOf('data:image/gif')>-1 || src.indexOf('og-bouba')>-1;
        if(bad){
          var p = (window.S && S.products && S.products[pid]) || FS_ARTS[pid];
          var good = p && imgOk(p.img) ? p.img : imgUrlFor(pid);
          if(good && im.getAttribute('data-fix-src') !== good){
            im.setAttribute('data-fix-src', good);
            im.onerror = function(){ this.onerror=null; };
            im.src = good;
          }
        }
      });

      var qs = new URLSearchParams(location.search);
      var paramId = qs.get('a') || qs.get('id');
      if(paramId){
        var goodMain = imgUrlFor(paramId);
        var containers = document.querySelectorAll('div, section, article');
        var modal = null;
        for(var i=0;i<containers.length;i++){
          var txt = containers[i].textContent || '';
          if((txt.indexOf('Ajouter au panier')>-1 || txt.indexOf('Vendu par')>-1) && txt.length < 2500){
            modal = containers[i];
            break;
          }
        }
        if(modal){
          var imgs = modal.querySelectorAll('img');
          var fixedMain = false;
          imgs.forEach(function(im){
            var r = im.getBoundingClientRect();
            if(r.width >= 80 || r.height >= 80 || !fixedMain){
              im.setAttribute('data-ok','1');
              im.style.opacity='1';
              im.style.visibility='visible';
              im.style.display='block';
              im.style.width='100%';
              im.style.maxHeight='260px';
              im.style.objectFit='contain';
              im.style.borderRadius='14px';
              var src = im.getAttribute('src')||'';
              if(!src || src.indexOf('icon-')>-1 || src.indexOf('data:image/gif')>-1 || src.indexOf('og-bouba')>-1){
                im.onerror = null;
                im.src = goodMain;
              }
              fixedMain = true;
            }
          });
          if(!fixedMain){
            var divs = modal.querySelectorAll('div');
            for(var j=0;j<divs.length;j++){
              var d = divs[j], rd = d.getBoundingClientRect();
              if(rd.width > 150 && rd.height > 140 && d.querySelectorAll('button').length===0 && d.children.length===0 && !d.getAttribute('data-img-added')){
                d.setAttribute('data-img-added','1');
                var ni = document.createElement('img');
                ni.src = goodMain;
                ni.style.cssText = 'width:100%;height:100%;object-fit:contain;border-radius:14px;background:#111';
                d.appendChild(ni);
                break;
              }
            }
          }

          // Réparer les articles "Vous aimerez aussi"
          var cards = modal.querySelectorAll('div');
          cards.forEach(function(card){
            var txt = (card.textContent||'').trim();
            if(!txt || txt.length > 80) return;
            var m = txt.match(/([A-Za-zÀ-ÿ0-9\s\/'-]+?)\s*(\d[\d\s]{2,})\s*F/i);
            if(!m) return;
            var nom = m[1].trim();
            if(nom.length < 2 || card.querySelectorAll('button').length) return;
            var pool = Object.assign({}, FS_ARTS, (window.S && S.products) ? S.products : {});
            var found = null;
            Object.keys(pool).forEach(function(k){
              var it = pool[k];
              if(it && it.name && it.name.toLowerCase().indexOf(nom.toLowerCase())>-1) found = it;
            });
            if(!found) return;
            var url = imgOk(found.img) ? found.img : imgUrlFor(found.id);
            var ex = card.querySelector('img');
            if(ex){
              ex.setAttribute('data-ok','1');
              ex.style.opacity='1';
              if(!ex.src || ex.src.indexOf('icon-')>-1 || ex.src.indexOf('data:image/gif')>-1) ex.src = url;
            } else if(!card.getAttribute('data-rec-img')){
              card.setAttribute('data-rec-img','1');
              var ni = document.createElement('img');
              ni.src = url;
              ni.style.cssText = 'width:100%;height:140px;object-fit:cover;border-radius:10px;background:#222;margin-bottom:8px;display:block';
              ni.onerror = function(){ this.onerror=null; };
              card.insertBefore(ni, card.firstChild);
            }
          });
        }
      }
    }finally{
      setTimeout(function(){ isFixing=false; }, 150);
    }
  }

  chargerFirestore();
  setInterval(function(){ chargerFirestore(); fixImages(); }, 4000);
  window.addEventListener('load', function(){ setTimeout(fixImages, 400); });
})();
