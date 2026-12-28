/* ===== ROBOT CLIENTS v4 : synchronise TOUS les nouveaux comptes dans users/ ===== */
(function(){
  window.satPlatform = window.satPlatform || function(){};
  window.satFleet = window.satFleet || function(){};

  var envoyes = {};
  var dernier = 0;
  var FB_KEY = 'AIzaSyAnLLXpUC35OleB0hCLUXnLU0lMiesY7j4';
  var PID = 'project-f4477c80-7c55-4db7-b2e';
  var RTDB = 'https://project-f4477c80-7c55-4db7-b2e-default-rtdb.europe-west1.firebasedatabase.app';

  function normKey(tel){
    var d = String(tel || '').replace(/\D/g, '');
    if(d.length === 10) d = '225' + d;
    return d;
  }

  function lireMoi(){
    try{ return JSON.parse(localStorage.getItem('b_me') || 'null'); }catch(e){ return null; }
  }

  function lireEtatLocal(){
    try{ return JSON.parse(localStorage.getItem('b_state') || '{}'); }catch(e){ return {}; }
  }

  async function ecrireRTDB(key, data){
    var url = RTDB + '/users/' + encodeURIComponent(key) + '.json?key=' + FB_KEY;
    var r = await fetch(url, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data)
    });
    return r.ok;
  }

  async function syncMoi(){
    // 1. Auth anonyme automatique si possible
    try{
      if(typeof fb !== 'undefined' && fb && fb.AU && fb.auth){
        var estAdmin = (fb.auth.currentUser && typeof ADMIN_UID !== 'undefined' && fb.auth.currentUser.uid === ADMIN_UID);
        if(!estAdmin && fb.AU.signInAnonymously && !fb.auth.currentUser){
          await fb.AU.signInAnonymously(fb.auth).catch(function(){});
        }
      }
    }catch(e){}

    var aSynchroniser = {};

    // 2. Client actuel (b_me)
    var m = lireMoi();
    if(m && (m.key || m.phone)){
      var k = normKey(m.key || m.phone);
      if(k){
        m.key = k;
        m.phone = '+' + k;
        if(!m.name) m.name = 'Client';
        aSynchroniser[k] = m;
      }
    }

    // 3. Comptes inscrits via compte.html / Gmail (Firestore users/<uid>)
    if(typeof fb !== 'undefined' && fb && fb.auth && fb.auth.currentUser){
      try{
        var uid = fb.auth.currentUser.uid;
        if(uid && uid !== (typeof ADMIN_UID !== 'undefined' ? ADMIN_UID : '')){
          var r = await fetch('https://firestore.googleapis.com/v1/projects/' + PID + '/databases/(default)/documents/users/' + uid + '?key=' + FB_KEY);
          if(r.ok){
            var doc = await r.json();
            var f = doc.fields || {};
            var nom = (f.name && f.name.stringValue) || (fb.auth.currentUser.displayName || 'Client');
            var tel = (f.tel && f.tel.stringValue) || (f.phone && f.phone.stringValue) || '';
            var ville = (f.city && f.city.stringValue) || '';
            var k2 = normKey(tel);
            if(k2 && !aSynchroniser[k2]){
              var obj = { key: k2, name: nom, phone: '+' + k2, city: ville, date: Date.now(), uid: uid };
              aSynchroniser[k2] = obj;
              if(!m){
                localStorage.setItem('b_me', JSON.stringify(obj));
                if(typeof checkGate === 'function') checkGate();
                if(typeof renderAll === 'function') renderAll();
              }
            }
          }
        }
      }catch(e){}
    }

    // 4. Anciens comptes locaux (b_state.users) pas encore dans Firebase
    try{
      var st = lireEtatLocal();
      var us = st.users || {};
      Object.keys(us).forEach(function(k){
        if(!us[k]) return;
        var kk = normKey(us[k].key || us[k].phone || k);
        if(kk && !aSynchroniser[kk]){
          aSynchroniser[kk] = Object.assign({ key: kk, phone: us[k].phone || ('+'+kk), name: us[k].name || 'Client' }, us[k]);
        }
      });
    }catch(e){}

    // 5. Envoi vers Firebase users/<clé>
    var keys = Object.keys(aSynchroniser);
    for(var i=0; i<keys.length; i++){
      var key = keys[i];
      var data = aSynchroniser[key];
      var sig = key + '|' + (data.name||'') + '|' + (data.city||'');
      if(envoyes[key] === sig) continue;

      var ok = false;
      try{
        if(typeof fb !== 'undefined' && fb && fb.D){
          await fb.D.set(fb.D.ref(fb.db, 'users/' + key), data);
          ok = true;
        }
      }catch(e){}
      if(!ok){
        try{ ok = await ecrireRTDB(key, data); }catch(e){}
      }
      if(ok) envoyes[key] = sig;
    }
  }

  function lancer(){ if(Date.now() - dernier < 30000) return; dernier = Date.now(); syncMoi(); }
  setTimeout(lancer, 3000);
  document.addEventListener('click', function(){ setTimeout(lancer, 3000); });
  window.addEventListener('online', function(){ dernier = 0; setTimeout(lancer, 1000); });
})();
