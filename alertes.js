import {firebaseConfig} from './firebase-config.js';
import {initializeApp} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import {getMessaging,getToken,onMessage} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging.js";
import { auth, db } from './firebase-config.js';
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";
const VAPID="BNKwvLEvBi6bAvLgh3Hj508UQCFl71iEqHUU_SEleU63pJL1JVRBaJGIvYJBc1dOv5Xu2KTJHkjeXc7c9bU9si4";
let dev='';try{dev=localStorage.getItem('b_dev')||'';if(!dev){dev=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2)).replace(/[^\w-]/g,'');localStorage.setItem('b_dev',dev)}}catch(e){}
const say=(m,manual)=>{if(manual)alert(m)};

async function activer(manual){
 try{
  if(!('Notification' in window)||!('serviceWorker' in navigator)){say('Notifications non supportées',manual);return}
  const p=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;
  if(p!=='granted'){say('Notifications refusées : autorisez-les dans Chrome',manual);return}
  const reg=await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  const app=initializeApp(firebaseConfig,'push');
  const m=getMessaging(app);
  const token=await getToken(m,{vapidKey:VAPID,serviceWorkerRegistration:reg});
  if(!token){say('Pas de token',manual);return}
  try{ if(auth && auth.currentUser) await setDoc(doc(db,'users',auth.currentUser.uid),{pushToken:token},{merge:true}); }catch(e){}
  if(!window.__bMsg){window.__bMsg=1;onMessage(m,pl=>{const d=pl.data||{},n=pl.notification||{};
   /* même tag que le service worker : une seule notification visible, jamais de doublon */
   reg.showNotification(d.title||n.title||'BOUBA STORE',{body:d.body||n.body||'',icon:'icon-192.png',tag:d.tag||'bouba-new',data:{url:d.url||'./'}})})}
  if(!manual&&localStorage.getItem('b_tok')===token)return;
  const r=await fetch('/api/push',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({act:'sub',token,dev})});
  const j=await r.json().catch(()=>({}));
  if(!j.ok){say('Serveur : enregistrement refusé',manual);return}
  localStorage.setItem('b_tok',token);
  say('✅ Notifications activées',manual);
 }catch(e){say('Erreur : '+(e.code||e.message||e),manual)}
}

window.activerAlertes=()=>activer(true);

if(Notification.permission==='granted')activer(false);
else if(Notification.permission==='default')
 document.addEventListener('click',()=>activer(false),{once:true});

/* ===== BOUTON AMBASSADEURS AUTOMATIQUE DANS CONTRÔLE TOTAL ===== */
(function(){
  setInterval(function(){
    if(document.getElementById('btnAmbassadeurs')) return;
    var all = document.querySelectorAll('button, a, div');
    for(var i=0; i<all.length; i++){
      var el = all[i];
      if(el.offsetParent !== null && el.textContent && el.textContent.indexOf('Déconnexion admin') > -1 && !el.querySelector('button,a,div')){
        var a = document.createElement('a');
        a.id = 'btnAmbassadeurs';
        a.href = 'ambassadeurs.html?admin=1';
        a.innerHTML = '👑 AMBASSADEURS — Monde des Affaires';
        a.style.cssText = 'display:block;margin:10px 0;padding:14px;border-radius:16px;text-align:center;font-weight:900;font-size:15px;color:#000;text-decoration:none;background:linear-gradient(135deg,#f5c542,#d4a017);box-shadow:0 0 12px rgba(245,197,66,0.45);';
        el.parentNode.insertBefore(a, el);
        break;
      }
    }
  }, 1000);
})();
/* ===== ÉTAPE 1 : CAPTURER LE CODE AMBASSADEUR (?ref=CODE) ===== */
(function(){
  try{
    var params = new URLSearchParams(location.search);
    var ref = params.get('ref') || params.get('amb');
    if(ref){
      localStorage.setItem('bouba_ref', ref.trim().toUpperCase());
      console.log('🔗 Code ambassadeur enregistré :', ref.trim().toUpperCase());
    }
  }catch(e){}
})();

/* ===== SYNCHRO DES VRAIES COMMANDES POUR AMBASSADEURS ===== */
(function(){
  setInterval(function(){
    try{
      if(typeof S !== 'undefined' && S && S.orders){
        localStorage.setItem('bouba_orders_mirror', JSON.stringify(S.orders));
      }
    }catch(e){}
  }, 2000);
})();
/* ===== BOUTON AMBASSADEURS DANS MON ESPACE CLIENT ===== */
(function(){
  setInterval(function(){
    if(document.getElementById('btnAmbCompte')) return;
    var els = document.querySelectorAll('div, span, b, p');
    for(var i=0; i<els.length; i++){
      var el = els[i];
      if(el.offsetParent === null) continue;
      var t = (el.textContent || '').trim();
      if(t.indexOf('Mes commandes') > -1 && t.length < 80 && !el.querySelector('a#btnAmbCompte')){
        var row = el;
        while(row.parentNode && row.parentNode.textContent.length < 120 && row.parentNode.offsetParent !== null){
          row = row.parentNode;
        }
        var a = document.createElement('a');
        a.id = 'btnAmbCompte';
        a.href = 'ambassadeurs.html';
        a.innerHTML = '<span style="font-size:20px">👑</span> <b style="flex:1;margin-left:10px">Espace Ambassadeurs</b> <span style="font-size:18px">›</span>';
        a.style.cssText = 'display:flex;align-items:center;padding:15px 16px;margin:10px 12px;border-radius:14px;background:linear-gradient(135deg,#f5c542,#d4a017);color:#000;font-weight:900;text-decoration:none;box-shadow:0 6px 18px rgba(245,197,66,.35);';
        row.parentNode.insertBefore(a, row);
        break;
      }
    }
  }, 1000);
})();
/* ===== DÉMARRAGE DU ROBOT MES COMMANDES ===== */
(function(){
  if(document.getElementById('robotCmdScript')) return;
  var s = document.createElement('script');
  s.id = 'robotCmdScript';
  s.src = 'robot-commandes.js?v=2';
  s.defer = true;
  document.body.appendChild(s);
})();
/* ===== DÉMARRAGE DU ROBOT PHOTO ARTICLE ===== */
(function(){
  if(document.getElementById('robotPhotoScript')) return;
  var s = document.createElement('script');
  s.id = 'robotPhotoScript';
  s.src = 'robot-photo.js?v=6';
  s.defer = true;
  document.body.appendChild(s);
})();
/* ===== DÉMARRAGE DU ROBOT PHOTO ARTICLE ===== */
(function(){
  if(document.getElementById('robotPhotoScript')) return;
  var s = document.createElement('script');
  s.id = 'robotPhotoScript';
  s.src = 'robot-photo.js?v=7';
  s.defer = true;
  document.body.appendChild(s);
})();

/* ===== DÉMARRAGE DU ROBOT CLIENTS ===== */
(function(){
  if(document.getElementById('robotClientsScript')) return;
  var s = document.createElement('script');
  s.id = 'robotClientsScript';
  s.src = 'robot-clients.js?v=2';
  s.defer = true;
  document.body.appendChild(s);
})();
