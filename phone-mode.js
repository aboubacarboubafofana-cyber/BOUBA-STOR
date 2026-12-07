/* ============================================================
   📱 BOUBA — MODE TÉLÉPHONE
   • Bouton Retour d'Android : ferme la page ouverte (au lieu de quitter l'application)
   • Tirer vers le bas en haut de l'accueil = actualiser
   • Vibration légère au toucher, retour visuel, pas de sélection de texte sur les boutons
   • Pages qui glissent à l'ouverture, pas de rebond du navigateur
   • Message « Hors ligne » / « De retour en ligne »
   Aucune dépendance. À la racine du dépôt, à côté de index.html.
   ============================================================ */
(function () {
  'use strict';
  if (window.PhoneMode) return;

  /* ---------- 1. Styles ---------- */
  var st = document.createElement('style');
  st.textContent =
    'html,body{overscroll-behavior-y:none}' +
    '.page{overscroll-behavior:contain}' +
    '*{-webkit-tap-highlight-color:transparent}' +
    'button,a,.card,.cat,.nav>div,.mini,.gold,.ghost,.fab{touch-action:manipulation}' +
    'button,.nav,.header,.cat,.fab,.mini,.gold,.ghost{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'input,textarea,select,[contenteditable]{-webkit-user-select:text;user-select:text}' +
    'img{-webkit-user-drag:none}' +
    '.page.active{animation:phIn .2s ease-out}' +
    '@keyframes phIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion:reduce){.page.active{animation:none}}' +
    '#phPtr{position:fixed;left:50%;top:10px;transform:translate(-50%,-70px);z-index:2147482000;padding:9px 16px;border-radius:999px;background:#111;color:#ffd700;border:1px solid #ffd700;font:800 13px system-ui,sans-serif;transition:transform .15s;pointer-events:none}';
  document.head.appendChild(st);

  /* ---------- 2. Bouton Retour d'Android ---------- */
  var origOpen = window.openPage, origClose = window.closeAll;
  var seq = 0, cur = 0, ignore = 0, timer = 0;
  function anyOpen() { return !!document.querySelector('.page.active'); }
  if (typeof origOpen === 'function' && typeof origClose === 'function') {
    window.openPage = function (id) {
      var was = anyOpen();
      origClose();
      var el = document.getElementById(id); if (el) el.classList.add('active');
      if (!was) { try { cur = ++seq; history.pushState({ ph: cur }, ''); } catch (e) { cur = 0; } }
    };
    window.closeAll = function () {
      origClose();
      clearTimeout(timer);
      timer = setTimeout(function () {                 // fermeture par « ← Retour » : on retire aussi l'entrée d'historique
        if (!anyOpen() && cur) { cur = 0; ignore++; try { history.back(); } catch (e) { ignore--; } }
      }, 0);
    };
    window.addEventListener('popstate', function (e) {
      if (ignore > 0) { ignore--; return; }
      var n = (e.state && e.state.ph) || 0;
      if (cur && n < cur) { cur = 0; origClose(); }    // l'entrée de la page ouverte a été retirée : on ferme la page
    });
  }

  /* ---------- 3. Vibration légère ---------- */
  function hapticOn() { try { return localStorage.getItem('ph_haptic') !== '0'; } catch (e) { return true; } }
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch' || !navigator.vibrate || !hapticOn()) return;
    var t = e.target && e.target.closest ? e.target.closest('button,.nav>div,.cat,.fab,.mini,.gold,.ghost,.card') : null;
    if (t) { try { navigator.vibrate(8); } catch (x) {} }
  }, { passive: true });

  /* ---------- 4. Tirer pour actualiser (accueil, en haut) ---------- */
  var y0 = null, x0 = 0, ind = null, armed = false;
  function atTop() {
    var sy = window.scrollY || document.documentElement.scrollTop || 0;
    return sy <= 0 && !anyOpen() && document.body.style.overflow !== 'hidden' && !document.querySelector('body.gated');
  }
  function showInd(txt) {
    if (!ind) { ind = document.createElement('div'); ind.id = 'phPtr'; document.body.appendChild(ind); }
    ind.textContent = txt; ind.style.transform = 'translate(-50%,0)';
  }
  function hideInd() { if (ind) ind.style.transform = 'translate(-50%,-70px)'; }
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1 || !atTop()) { y0 = null; return; }
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; armed = false;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (y0 === null) return;
    var dy = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0);
    if (dy < -5 || dx > Math.abs(dy)) { y0 = null; hideInd(); return; }   // défilement normal ou carrousel horizontal
    if (dy > 12) { armed = dy > 110; showInd(armed ? '↻ Relâche pour actualiser' : '↓ Tire pour actualiser'); }
  }, { passive: true });
  document.addEventListener('touchend', function () {
    var go = y0 !== null && armed; y0 = null; armed = false;
    if (go) { showInd('⏳ Actualisation…'); setTimeout(function () { location.reload(); }, 200); } else hideInd();
  }, { passive: true });

  /* ---------- 5. Hors ligne / en ligne ---------- */
  function say(m) { try { if (typeof toast === 'function') toast(m); } catch (e) {} }
  window.addEventListener('offline', function () { say('📴 Hors ligne : tes actions seront envoyées au retour du réseau'); });
  window.addEventListener('online', function () { say('✅ De retour en ligne'); });

  window.PhoneMode = { haptic: function (on) { try { localStorage.setItem('ph_haptic', on ? '1' : '0'); } catch (e) {} } };
})();
