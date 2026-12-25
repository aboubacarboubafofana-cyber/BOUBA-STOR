/* ===== ROBOT AUTOMATIQUE : MES COMMANDES AVEC PHOTOS ===== */
(function(){
  let commandes = [];
  let onglet = 0; // 0 = En cours / livrées, 1 = Annulées / retours
  let dernierChargement = 0;

  function fmt(n){
    return String(Math.round(Number(n)||0)).replace(/\B(?=(\d{3})+(?!\d))/g,' ') + ' F';
  }

  function esc(s){
    return String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function lireMoi(){
    try{ return JSON.parse(localStorage.getItem('b_me')||'null'); }catch(e){ return null; }
  }

  async function chargerCommandes(forcer){
    const me = lireMoi();
    if(!me || !me.key) return;
    if(!forcer && Date.now() - dernierChargement < 5000) return;
    dernierChargement = Date.now();

    try{
      const r = await fetch('/api/mes-commandes?key=' + encodeURIComponent(me.key) + '&t=' + Date.now(), {cache:'no-store'});
      if(r.ok){
        const j = await r.json();
        commandes = (j.orders || []).filter(o => o && o.id);
      }
    }catch(e){}
    afficher();
  }

  function estAnnulee(o){
    const s = String(o.status || '').toLowerCase();
    return /annul|retour|rembours/.test(s);
  }

  function badge(o){
    const s = String(o.status || 'en attente').toLowerCase();
    if(/livr/.test(s)) return {txt:'LIVRÉE', col:'#25d366'};
    if(/confirm/.test(s)) return {txt:'CONFIRMÉE', col:'#2d7ff9'};
    if(/annul|retour/.test(s)) return {txt:'ANNULÉE', col:'#ff5a5a'};
    return {txt:'EN ATTENTE', col:'#ff9f1a'};
  }

  function htmlListe(){
    const liste = commandes.filter(o => onglet === 0 ? !estAnnulee(o) : estAnnulee(o));

    if(!liste.length){
      return '<div style="text-align:center;color:#aaa;padding:50px 20px">' +
             (onglet === 0 ? "Vous n'avez pas encore de commande." : "Aucune commande annulée ou retournée.") +
             '</div>';
    }

    return liste.map(o => {
      const b = badge(o);
      const date = o.date ? new Date(o.date).toLocaleString('fr-FR') : '';
      const items = (o.items || []).map(it => {
        const img = it.img || ('/api/img?id=' + encodeURIComponent(it.id || ''));
        return `
          <div style="display:flex;gap:12px;align-items:center;background:#161616;border:1px solid #2a2a2a;border-radius:12px;padding:10px;margin-top:10px">
            <img src="${esc(img)}" onerror="this.onerror=null;this.src='icon-192.png'"
                 style="width:64px;height:64px;border-radius:10px;object-fit:cover;background:#222;flex:none">
            <div style="flex:1;min-width:0">
              <b style="color:#fff">${esc(it.name || 'Article')}</b><br>
              <span style="color:#aaa;font-size:13px">${fmt(it.price)} × ${esc(it.qty || 1)}</span>
            </div>
          </div>`;
      }).join('');

      return `
        <div style="background:#111;border:1px solid #2a2a2a;border-radius:14px;padding:14px;margin:12px 0">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <b style="color:#ffd700">Commande #${esc(o.id)}</b>
            <span style="background:${b.col};color:#000;font-weight:900;font-size:11px;padding:3px 8px;border-radius:8px">${b.txt}</span>
          </div>
          <div style="color:#aaa;font-size:12px;margin-top:4px">${esc(date)}</div>
          ${items}
          <div style="text-align:right;margin-top:10px;font-weight:900;color:#ffd700;font-size:17px">Total : ${fmt(o.total)}</div>
        </div>`;
    }).join('');
  }

   function afficher(){
  // Si la zone du robot existe déjà, on la met à jour
  const zone = document.getElementById('robotCommandesZone');
  if(zone){
    zone.innerHTML = htmlListe();
    attacherOnglets();
    return;
  }

  // Sinon, on cherche le message vide de la page Mes Commandes
  const tous = document.querySelectorAll('div, p, span');
  for(const el of tous){
    if(el.offsetParent === null) continue;
    const txt = (el.textContent || '').trim();

    if(txt === "Vous n'avez pas encore de commande." || txt === "Vous n'avez pas encore de commande"){
      const parent = el.parentElement;
      if(parent){
        parent.innerHTML = '<div id="robotCommandesZone">' + htmlListe() + '</div>';
        attacherOnglets();
      }
      return;
    }
  }
   }
  function attacherOnglets(){
    document.querySelectorAll('button, div, span').forEach(el => {
      const t = (el.textContent || '').trim().toUpperCase();
      if(t === 'EN COURS / LIVRÉES' || t === 'EN COURS/LIVRÉES'){
        el.onclick = (e) => { e.preventDefault(); onglet = 0; setTimeout(afficher, 50); };
      }
      if(t === 'ANNULÉES / RETOURS'){
        el.onclick = (e) => { e.preventDefault(); onglet = 1; setTimeout(afficher, 50); };
      }
    });
  }

  // Surveillance automatique toutes les 800 ms
  setInterval(() => {
    const pageVisible = document.body.textContent.includes('Mes Commandes') || document.body.textContent.includes('Mes commandes');
    if(pageVisible){
      chargerCommandes(false);
      afficher();
    }
  }, 800);

  window.ROBOT_COMMANDES = { rafraichir: () => chargerCommandes(true) };
})();
