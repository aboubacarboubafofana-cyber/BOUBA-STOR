/* ===== ROBOT CLIENTS v2 : enregistre TOUS les nouveaux comptes dans users/ ===== */
(function(){
  var lastSync = '';
  var FB_KEY = 'AIzaSyAnLLXpUC35OleB0hCLUXnLU0lMiesY7j4';
  var PID = 'project-f4477c80-7c55-4db7-b2e';

  function normKey(tel){
    var d = String(tel || '').replace(/\D/g, '');
    if(d.length === 10) d = '225' + d;
    return d;
  }

  function lireMoi(){
    try{ return JSON.parse(localStorage.getItem('b_me') || 'null'); }catch(e){ return null; }
  }

  async function syncMoi(){
    if(typeof fb === 'undefined' || !fb || !fb.D) return;

    // 1. Connexion anonyme automatique (indispensable pour que la base accepte l'écriture)
    try{
      var estAdmin = (fb.auth && fb.auth.currentUser && typeof ADMIN_UID !== 'undefined' && fb.auth.currentUser.uid === ADMIN_UID);
      if(!estAdmin && fb.AU && fb.AU.signInAnonymously && (!fb.auth || !fb.auth.currentUser)){
        await fb.AU.signInAnonymously(fb.auth).catch(function(){});
      }
    }catch(e){}

    var m = lireMoi();

    // 2. Si le client s'est inscrit via compte.html / Gmail (profil dans Firestore), on le récupère
    if(!m && fb.auth && fb.auth.currentUser && fb.auth.currentUser.uid !== (typeof ADMIN_UID !== 'undefined' ? ADMIN_UID : '')){
      try{
        var uid = fb.auth.currentUser.uid;
        var r = await fetch('https://firestore.googleapis.com/v1/projects/' + PID + '/databases/(default)/documents/users/' + uid + '?key=' + FB_KEY);
        if(r.ok){
          var doc = await r.json();
          var f = doc.fields || {};
          var nom = (f.name && f.name.stringValue) || (fb.auth.currentUser.displayName || 'Client');
          var tel = (f.tel && f.tel.stringValue) || (f.phone && f.phone.stringValue) || '';
          var ville = (f.city && f.city.stringValue) || (f.ville && f.ville.stringValue) || '';
          var key = normKey(tel);
          if(key){
            m = { key: key, name: nom, phone: '+' + key, city: ville, date: Date.now(), uid: uid };
            localStorage.setItem('b_me', JSON.stringify(m));
            if(typeof checkGate === 'function') checkGate();
            if(typeof renderAll === 'function') renderAll();
          }
        }
      }catch(e){}
    }

    if(!m || !(m.key || m.phone)) return;

    var key = normKey(m.key || m.phone);
    if(!key) return;

    m.key = key;
    m.phone = '+' + key;
    if(!m.name) m.name = 'Client';

    var sig = key + '|' + m.name + '|' + (m.city || '');
    if(sig === lastSync) return;
    lastSync = sig;

    // 3. Écriture dans users/<clé> (Realtime Database) -> visible dans CONTRÔLE TOTAL > Clients
    try{
      var ref = fb.D.ref(fb.db, 'users/' + key);
      var snap = await fb.D.get(ref);
      var cur = snap.val();
      if(!cur || cur.name !== m.name || cur.city !== m.city){
        await fb.D.set(ref, m);
        console.log('✅ Nouveau client synchronisé :', key, m.name);
      }
    }catch(e){
      console.warn('sync users erreur :', e);
    }
  }

  setInterval(syncMoi, 2000);
  window.addEventListener('online', function(){ lastSync = ''; setTimeout(syncMoi, 1000); });
  if(typeof fb !== 'undefined' && fb && fb.AU && fb.auth){
    fb.AU.onAuthStateChanged(fb.auth, function(){ lastSync = ''; setTimeout(syncMoi, 800); });
  }
})();
