/* =============================================================
   ESPACE CLIENT COMPLET & HISTORIQUE DES COMMANDES
   ============================================================= */
(function() {
  'use strict';

  // 1. Création du design (Thème Noir & Or)
  var style = document.createElement('style');
  style.innerHTML = `
    #profilAvancePage { position:fixed; inset:0; background:#000; z-index:99999; display:none; flex-direction:column; overflow-y:auto; font-family: Arial, sans-serif; color: #fff; padding-bottom: 80px; }
    #profilAvancePage.show { display: flex; }
    .pa-header { background: #111; padding: 15px; border-bottom: 1px solid #333; display: flex; align-items: center; gap: 10px; position: sticky; top:0; z-index: 10; }
    .pa-close { background: #333; color: #fff; border: none; padding: 8px 15px; border-radius: 20px; font-weight: bold; cursor: pointer; font-size: 14px; }
    .pa-user { padding: 20px 15px; background: #111; display: flex; align-items: center; gap: 15px; border-bottom: 1px solid #333; }
    .pa-avatar { width: 60px; height: 60px; border-radius: 50%; background: gold; display: flex; align-items: center; justify-content: center; font-size: 28px; color: #000; font-weight: bold; overflow: hidden; }
    .pa-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .pa-user-info h3 { margin: 0; font-size: 18px; color: gold; }
    .pa-user-info p { margin: 4px 0 0; font-size: 13px; color: #aaa; }
    .pa-credit { padding: 15px; background: #1a1500; border-bottom: 1px solid #333; display: flex; align-items: center; gap: 10px; color: gold; font-weight: bold; font-size: 14px; }
    .pa-actions { padding: 15px; display: flex; gap: 10px; background: #000; border-bottom: 10px solid #111; }
    .pa-actions button { flex: 1; padding: 14px; border-radius: 10px; border: none; font-weight: 900; font-size: 14px; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; }
    .pa-btn-chat { background: #25D366; color: #000; }
    .pa-btn-cart { background: gold; color: #000; }
    .pa-section-title { padding: 15px 15px 5px; font-size: 12px; color: #888; text-transform: uppercase; font-weight: bold; background: #000; }
    .pa-list { background: #111; margin-bottom: 10px; border-top: 1px solid #333; border-bottom: 1px solid #333; }
    .pa-item { display: flex; align-items: center; padding: 16px 15px; border-bottom: 1px solid #222; cursor: pointer; text-decoration: none; color: #fff; }
    .pa-item:last-child { border-bottom: none; }
    .pa-item-icon { width: 30px; font-size: 18px; text-align: center; margin-right: 15px; color: gold; }
    .pa-item-text { flex: 1; font-size: 15px; font-weight: 600; }
    .pa-item-arrow { color: #555; font-size: 18px; }
    .pa-logout { text-align: center; color: #ff4444; font-weight: bold; padding: 20px; font-size: 16px; cursor: pointer; background: #111; border: 1px solid #ff4444; border-radius: 10px; width: calc(100% - 30px); margin: 15px auto; display: block; }

    #myOrdersPage { position:fixed; inset:0; background:#000; z-index:100000; display:none; flex-direction:column; overflow-y:auto; font-family: Arial, sans-serif; color: #fff; padding-bottom: 20px; }
    #myOrdersPage.show { display: flex; }
    .mo-tabs { display: flex; background: #111; border-bottom: 1px solid #333; position: sticky; top: 0; z-index: 10; }
    .mo-tab { flex: 1; text-align: center; padding: 15px; font-weight: bold; color: #888; cursor: pointer; font-size: 14px; }
    .mo-tab.active { color: gold; border-bottom: 3px solid gold; }
    .mo-list { padding: 10px; }
    .mo-card { background: #111; border-radius: 10px; padding: 10px; margin-bottom: 10px; display: flex; gap: 10px; border: 1px solid #222; }
    .mo-img { width: 80px; height: 80px; border-radius: 8px; object-fit: cover; background: #222; }
    .mo-info { flex: 1; display: flex; flex-direction: column; justify-content: space-between; }
    .mo-name { font-size: 13px; font-weight: bold; color: #fff; margin-bottom: 4px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .mo-id { font-size: 11px; color: #888; }
    .mo-badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; margin: 6px 0; width: fit-content; }
    .badge-livre { background: #25D366; color: #000; }
    .badge-annule { background: #555; color: #fff; }
    .badge-cours { background: #f39c12; color: #000; }
    .badge-retour { background: #00bcd4; color: #000; }
    .mo-date { font-size: 11px; color: #aaa; font-weight: bold; }
    .mo-empty { text-align: center; color: #888; padding: 40px 20px; font-size: 14px; }
  `;
  document.head.appendChild(style);

  // 2. Structure de la page Profil
  var page = document.createElement('div');
  page.id = 'profilAvancePage';
  page.innerHTML = `
    <div class="pa-header">
      <button class="pa-close" onclick="closeProfilAvance()">← Retour</button>
      <b style="color:gold; font-size:16px;">Mon Espace Client</b>
    </div>
    <div class="pa-user">
      <div class="pa-avatar" id="pa-avatar-txt">👤</div>
      <div class="pa-user-info">
        <h3 id="pa-name">Chargement...</h3>
        <p id="pa-phone">...</p>
      </div>
    </div>
    <div class="pa-credit">
      <span style="background:gold; color:#000; padding:2px 6px; border-radius:4px; font-size:12px;">BOuba</span>
      Solde de crédit : <span id="pa-balance">0 FCFA</span>
    </div>
    <div class="pa-actions">
      <button class="pa-btn-chat" onclick="location.href='amis.html'">💬 Chat du Site</button>
      <button class="pa-btn-cart" onclick="openPage('cartPage'); closeProfilAvance();">🛒 Mon Panier</button>
    </div>
    <div class="pa-section-title">Mes Activités</div>
    <div class="pa-list">
      <div class="pa-item" onclick="openMyOrders()">
        <div class="pa-item-icon">📦</div>
        <div class="pa-item-text">Mes commandes</div>
        <div class="pa-item-arrow">›</div>
      </div>
      <div class="pa-item" onclick="location.href='amis.html'">
        <div class="pa-item-icon">✉️</div>
        <div class="pa-item-text">Mes messages</div>
        <div class="pa-item-arrow">›</div>
      </div>
      <div class="pa-item" onclick="document.getElementById('avisModal').classList.add('show'); closeProfilAvance();">
        <div class="pa-item-icon">⭐</div>
        <div class="pa-item-text">Mes avis et notes</div>
        <div class="pa-item-arrow">›</div>
      </div>
      <div class="pa-item" onclick="openPage('sharePage'); closeProfilAvance();">
        <div class="pa-item-icon">❤️</div>
        <div class="pa-item-text">Mes favoris</div>
        <div class="pa-item-arrow">›</div>
      </div>
    </div>
    <div class="pa-section-title">Mes Paramètres</div>
    <div class="pa-list">
      <div class="pa-item" onclick="openPage('profilePage'); closeProfilAvance();">
        <div class="pa-item-icon">👤</div>
        <div class="pa-item-text">Modifier mon profil</div>
        <div class="pa-item-arrow">›</div>
      </div>
      <div class="pa-item" onclick="alert('Toutes vos données sont sécurisées sur BOuba-STOR.')">
        <div class="pa-item-icon">🔒</div>
        <div class="pa-item-text">Confidentialité</div>
        <div class="pa-item-arrow">›</div>
      </div>
    </div>
    <button class="pa-logout" onclick="logout(); closeProfilAvance();">🚪 Se Déconnecter</button>
  `;
  document.body.appendChild(page);

  // 3. Structure de la page Commandes
  var ordersPage = document.createElement('div');
  ordersPage.id = 'myOrdersPage';
  ordersPage.innerHTML = `
    <div class="pa-header">
      <button class="pa-close" onclick="closeMyOrders()">← Retour</button>
      <b style="color:gold; font-size:16px;">Mes Commandes</b>
    </div>
    <div class="mo-tabs">
      <div class="mo-tab active" id="tab-cours" onclick="switchOrderTab('cours')">EN COURS / LIVRÉES</div>
      <div class="mo-tab" id="tab-annule" onclick="switchOrderTab('annule')">ANNULÉES / RETOURS</div>
    </div>
    <div class="mo-list" id="ordersList">
      <div class="mo-empty">Chargement de vos commandes...</div>
    </div>
  `;
  document.body.appendChild(ordersPage);

  // 4. Logique de la page Profil
  window.openProfilAvance = function() {
    if (typeof me !== 'undefined' && me) {
      document.getElementById('pa-name').innerText = 'Bienvenue, ' + (me.name || 'Client') + ' !';
      document.getElementById('pa-phone').innerText = me.phone || '';
      
      var avatarBox = document.getElementById('pa-avatar-txt');
      var photoUrl = me.photo || me.img || me.avatar;
      if (photoUrl) {
        avatarBox.innerHTML = '<img src="' + photoUrl + '">';
      } else {
        avatarBox.innerText = (me.name || 'C').charAt(0).toUpperCase();
      }
    } else {
      document.getElementById('pa-name').innerText = 'Bienvenue !';
      document.getElementById('pa-phone').innerText = 'Connectez-vous pour voir vos infos';
    }
    page.classList.add('show');
  };

  window.closeProfilAvance = function() {
    page.classList.remove('show');
  };

  // 5. Logique de la page Commandes
  var currentOrderTab = 'cours';

  window.openMyOrders = function() {
    if (typeof me === 'undefined' || !me || !me.phone) {
      alert("Veuillez vous connecter pour voir vos commandes.");
      return;
    }
    ordersPage.classList.add('show');
    renderMyOrders();
  };

  window.closeMyOrders = function() {
    ordersPage.classList.remove('show');
  };

  window.switchOrderTab = function(tab) {
    currentOrderTab = tab;
    document.getElementById('tab-cours').classList.toggle('active', tab === 'cours');
    document.getElementById('tab-annule').classList.toggle('active', tab === 'annule');
    renderMyOrders();
  };

  var recues = null; /* commandes renvoyées par le serveur */
  var esc = function(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function(c) { return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); };

  function renderMyOrders() {
    var list = document.getElementById('ordersList');
    list.innerHTML = '<div class="mo-empty">Recherche de vos commandes...</div>';
    var tel = String(me.phone || '').replace(/\D/g, '').slice(-8);
    var cle = 'b_mes_cmd_' + tel;
    recues = null;
    try { recues = JSON.parse(localStorage.getItem(cle) || 'null'); } catch(e) {}
    afficherCommandes();
    fetch('/api/mes-commandes?key=' + encodeURIComponent(me.key || tel), { cache: 'no-store' })
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(j) {
        if (!j || !j.orders) return;
        /* une réponse vide n'efface pas ce qui est déjà gardé (le serveur répond vide en cas de panne) */
        if (j.orders.length || !recues) {
          recues = j.orders;
          try { localStorage.setItem(cle, JSON.stringify(recues.map(function(o) {
            return { id: o.id, date: o.date, status: o.status, items: (o.items || []).map(function(i) { return { id: i.id, name: i.name }; }) };
          }))); } catch(e) {}
        }
        afficherCommandes();
      })
      .catch(function() {});
  }

  function afficherCommandes() {
    var list = document.getElementById('ordersList');
    var B = (typeof S !== 'undefined' && S) || {}; /* S est déclaré avec let : window.S n'existe pas */
    var myPhone = String(me.phone || '').replace(/\D/g, '').slice(-8);
    var locales = Object.values(B.orders || {}).filter(function(o) {
      return o && o.phone && String(o.phone).replace(/\D/g, '').slice(-8) === myPhone;
    });
    var parId = {};
    (recues || []).concat(locales).forEach(function(o) { if (o && o.id) parId[o.id] = Object.assign({}, parId[o.id], o); });
    var userOrders = Object.values(parId).sort(function(a, b) { return (b.date || 0) - (a.date || 0); });

    if (userOrders.length === 0) {
      list.innerHTML = '<div class="mo-empty">Vous n\'avez pas encore de commande.</div>';
      return;
    }

    var html = '';
    userOrders.forEach(function(o) {
      var statusText = 'EN COURS';
      var badgeClass = 'badge-cours';
      var st = String(o.status || '').toLowerCase();

      if (st === 'livrée') { statusText = 'COLIS LIVRÉ'; badgeClass = 'badge-livre'; }
      else if (st.indexOf('annul') > -1) { statusText = 'ANNULÉE'; badgeClass = 'badge-annule'; }
      else if (st.indexOf('rembours') > -1) { statusText = 'REMBOURSÉE'; badgeClass = 'badge-retour'; }
      else if (st.indexOf('retour') > -1) { statusText = 'RETOUR'; badgeClass = 'badge-retour'; }
      else if (st === 'confirmée') { statusText = 'CONFIRMÉE'; }

      var isCancelled = /annul|retour|rembours/.test(st);
      
      if (currentOrderTab === 'cours' && isCancelled) return;
      if (currentOrderTab === 'annule' && !isCancelled) return;

      var firstItem = o.items && o.items[0] ? o.items[0] : {};
      var imgSrc = '';
      
      if (firstItem.id && B.products && B.products[firstItem.id]) {
        imgSrc = B.products[firstItem.id].img;
      } else if (firstItem.id && window.__baData && window.__baData[firstItem.id]) {
        imgSrc = window.__baData[firstItem.id].a.img;
      }
      if(!imgSrc && firstItem.id) imgSrc = '/api/img?id=' + encodeURIComponent(firstItem.id);
      if(!imgSrc) imgSrc = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

      /* photo jointe par le serveur : prioritaire sur une adresse qui peut donner le logo */
      var jointe = '';
      (recues || []).forEach(function(c) { (c.items || []).forEach(function(i) {
        if (!jointe && i.id === firstItem.id && /^(data:image|https?:)/i.test(i.img || '') && i.img.indexOf('/api/img') < 0) jointe = i.img;
      }); });
      if (jointe) imgSrc = jointe;

      var itemName = firstItem.name || 'Article';
      var d = new Date(o.date);
      var dateStr = d.toLocaleDateString('fr-FR', { weekday: 'long', day: '2-digit', month: '2-digit' });

      html += `
        <div class="mo-card">
          <img src="${esc(imgSrc)}" data-pid="${esc(firstItem.id || '')}" class="mo-img" onerror="this.onerror=null;this.src='icon-192.png'">
          <div class="mo-info">
            <div>
              <div class="mo-name">${esc(itemName)}</div>
              <div class="mo-id">Commande #${esc(String(o.id).slice(-6))}</div>
              <div class="mo-badge ${badgeClass}">${statusText}</div>
            </div>
            <div class="mo-date">Le ${dateStr}</div>
          </div>
        </div>
      `;
    });

    if (html === '') {
      list.innerHTML = '<div class="mo-empty">Aucune commande dans cette catégorie.</div>';
    } else {
      list.innerHTML = html;
    }
  }

})();
