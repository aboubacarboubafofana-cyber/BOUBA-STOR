/* ===== ROBOT ARTICLES : affiche aussi les nouveaux articles (Firestore + RTDB) sur l'accueil ===== */
(function(){
  var KEY = 'AIzaSyAnLLXpUC35OleB0hCLUXnLU0lMiesY7j4';
  var PID = 'project-f4477c80-7c55-4db7-b2e';
  var RTDB = 'https://project-f4477c80-7c55-4db7-b2e-default-rtdb.europe-west1.firebasedatabase.app';
  var MAP = {};
  var lastCount = -1;
  var busy = false;

  function val(f){
    if(!f) return undefined;
    if('stringValue' in f) return f.stringValue;
    if('integerValue' in f) return Number(f.integerValue);
    if('doubleValue' in f) return f.doubleValue;
    if('booleanValue' in f) return f.booleanValue;
    if('timestampValue' in f) return Date.parse(f.timestampValue) || 0;
    if('nullValue' in f) return null;
    if('arrayValue' in f) return (f.arrayValue.values || []).map(val);
    if('mapValue' in f){
      var o = {}, m = f.mapValue.fields || {};
      for(var k in m) o[k] = val(m[k]);
      return o;
    }
    return undefined;
  }

  function fields(f){
    var o = {};
    if(!f) return o;
    for(var k in f){ var v = val(f[k]); if(v !== undefined) o[k] = v; }
    return o;
  }

  async function chargerFirestore(){
    try{
      var url = 'https://firestore.googleapis.com/v1/projects/' + PID + '/databases/(default)/documents/articles?pageSize=300&key=' + KEY;
      var r = await fetch(url, {cache:'no-store'});
      if(!r.ok) return [];
      var j = await r.json();
      var docs = j.documents || [];
      return docs.map(function(d){
        var o = fields(d.fields);
        o.id = d.name.split('/').pop();
        return o;
      }).filter(function(a){ return a && a.id && a.name; });
    }catch(e){ return []; }
  }

  async function chargerRTDB(){
    try{
      var r = await fetch(RTDB + '/products.json?key=' + KEY, {cache:'no-store'});
      if(!r.ok) return {};
      var j = await r.json();
      return (j && typeof j === 'object') ? j : {};
    }catch(e){ return {}; }
  }

  function localiserProduits(){
    var out = {};
    try{
      if(window.S && window.S.products){
        for(var k in window.S.products){
          var p = window.S.products[k];
          if(p && p.id) out[p.id] = p;
        }
      }
    }catch(e){}
    return out;
  }

  function imgValide(u){
    return typeof u === 'string' && (/^https?:\/\//i.test(u) || /^data:image\//i.test(u));
  }

  async function fusionner(){
    if(busy) return;
    busy = true;
    try{
      var rtdb = await chargerRTDB();
      var fsArts = await chargerFirestore();
      var local = localiserProduits();
      var merged = {};

      // 1. Articles Firestore (boutiques)
      fsArts.forEach(function(a){
        var img = imgValide(a.img) ? a.img : '';
        merged[a.id] = {
          id: a.id,
          name: a.name || 'Article',
          price: Number(a.price) || 0,
          cat: a.cat || 'Homme / femme',
          desc: a.desc || '',
          date: Number(a.date) || Date.now(),
          shopId: a.shopId || '',
          shopName: a.shopName || 'BOUBA STOR',
          owner: a.owner || '',
          phone: a.phone || '',
          img: img || (location.origin + '/api/img?id=' + encodeURIComponent(a.id)),
          stock: a.stock !== false,
          _src: 'fs'
        };
      });

      // 2. Produits Realtime Database
      Object.keys(rtdb).forEach(function(id){
        var p = rtdb[id];
        if(!p || !p.name) return;
        var ex = merged[id] || {};
        var img = imgValide(p.img) ? p.img : (ex.img || (location.origin + '/api/img?id=' + encodeURIComponent(id)));
        merged[id] = Object.assign({}, ex, {
          id: id,
          name: p.name || ex.name,
          price: Number(p.price || ex.price || 0),
          cat: p.cat || ex.cat || 'Homme / femme',
          desc: p.desc || ex.desc || '',
          date: Number(p.date || ex.date || 0),
          shopId: p.shopId || ex.shopId || '',
          shopName: p.shopName || ex.shopName || 'BOUBA STOR',
          owner: p.owner || ex.owner || '',
          phone: p.phone || ex.phone || '',
          img: img,
          stock: p.stock !== false,
          _src: 'rtdb'
        });
      });

      // 3. Produits locaux (S.products)
      Object.keys(local).forEach(function(id){
        var p = local[id];
        if(!p || !p.name) return;
        var ex = merged[id] || {};
        var img = imgValide(p.img) ? p.img : (ex.img || (location.origin + '/api/img?id=' + encodeURIComponent(id)));
        merged[id] = Object.assign({}, p, ex, {
          id: id,
          name: p.name || ex.name,
          price: Number(p.price || ex.price || 0),
          cat: p.cat || ex.cat || 'Homme / femme',
          date: Number(p.date || ex.date || Date.now()),
          img: img,
          _src: 'local'
        });
      });

      MAP = merged;

      if(window.S){
        window.S.products = window.S.products || {};
        var modifie = false;
        var ids = Object.keys(MAP);
        ids.forEach(function(id){
          var a = MAP[id];
          var cur = window.S.products[id];
          if(!cur){
            window.S.products[id] = a;
            modifie = true;
          } else {
            var curImg = cur.img || '';
            var mauvaise = (!curImg || curImg.indexOf('icon-') > -1 || curImg.indexOf('data:image/gif') > -1);
            if(mauvaise && imgValide(a.img) && a.img.indexOf('/api/img') < 0){
              cur.img = a.img;
              modifie = true;
            }
          }
        });

        if(modifie || ids.length !== lastCount){
          lastCount = ids.length;
          if(typeof renderStore === 'function') renderStore();
        }
      }
    }catch(e){
      console.warn('robot-articles:', e);
    }
    busy = false;
  }

  fusionner();
  setInterval(fusionner, 3000);
})();
