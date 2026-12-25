/* ===== ROBOT AUTOMATIQUE : MES COMMANDES AVEC PHOTOS + RETOUR ===== */
(function(){
  let commandes = [];
  let onglet = 0;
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
  return /annul|retour|rembours/.test(s) || o.retour === true || o.rembourse === true || o.demandeRetour === true;
}

function badge(o){
  const s = String(o.status || 'en attente').toLowerCase();
  if(/rembours/.test(s) || o.rembourse === true) return {txt:'REMBOURSÉ', col:'#9c27b0'};
  if(/retour/.test(s) || o.retour === true || o.demandeRetour === true) return {txt:'RETOURNÉ', col:'#ff9800'};
  if(/annul/.test(s)) return {txt:'ANNULÉE', col:'#ff5a5a'};
  if(/livr/.test(s)) return {txt:'LIVRÉE', col:'#25d366'};
  if(/confirm/.test(s)) return {txt:'CONFIRMÉE', col:'#2d7ff9'};
  return {txt:'EN ATTENTE', col:'#ff9f1a'};
}

  function htmlListe(){
    const liste = commandes.filter(o => onglet === 0 ? !estAnnulee(o) : estAnnulee(o));

    const entete = `
      <div style="display:flex;align-items:center;gap:12px;padding:12px 4px 8px">
        <button onclick="location.href='/'"
          style="background:#222;color:#fff;border:1px solid #444;border-radius:20px;padding:8px 14px;font-weight:700;font-size:14px">
          ← Retour
        </button>
        <b style="color:#ffd700;font-size:20px">Mes Commandes</b>
      </div>
      <div style="display:flex;border-bottom:1px solid #2a2a2a;margin-bottom:10px">
        <button onclick="window.ROBOT_COMMANDES.tab(0)"
          style="flex:1;background:none;border:0;border-bottom:3px solid ${onglet===0?'#ffd700':'transparent'};color:${onglet===0?'#ffd700':'#aaa'};font-weight:800;padding:12px 4px;font-size:13px">
          EN COURS / LIVRÉES
        </button>
        <button onclick="window.ROBOT_COMMANDES.tab(1)"
          style="flex:1;background:none;border:0;border-bottom:3px solid ${onglet===1?'#ffd700':'transparent'};color:${onglet===1?'#ffd700':'#aaa'};font-weight:800;padding:12px 4px;font-size:13px">
          ANNULÉES / RETOURS
        </button>
      </div>`;

    if(!liste.length){
      return entete + '<div style="text-align:center;color:#aaa;padding:50px 20px">' +
             (onglet === 0 ? "Vous n'avez pas encore de commande." : "Aucune commande annulée ou retournée.") +
             '</div>';
    }

    const cartes = liste.map(o => {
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

    return entete + cartes;
  }

  function afficher(){
    const zone = document.getElementById('robotCommandesZone');
    if(zone){
      zone.innerHTML = htmlListe();
      return;
    }

    const tous = document.querySelectorAll('div, p, span');
    for(const el of tous){
      if(el.offsetParent === null) continue;
      const txt = (el.textContent || '').trim();

      if(txt === "Vous n'avez pas encore de commande." || txt === "Vous n'avez pas encore de commande"){
        const parent = el.parentElement;
        if(parent){
          parent.innerHTML = '<div id="robotCommandesZone" style="padding:12px">' + htmlListe() + '</div>';
        }
        return;
      }
    }
  }

  setInterval(() => {
    const pageVisible = document.body.textContent.includes('Mes Commandes') || document.body.textContent.includes('Mes commandes') || document.getElementById('robotCommandesZone');
    if(pageVisible){
      chargerCommandes(false);
      afficher();
    }
  }, 800);

  window.ROBOT_COMMANDES = {
    rafraichir: () => chargerCommandes(true),
    tab: (n) => { onglet = n; afficher(); }
  };
})();
