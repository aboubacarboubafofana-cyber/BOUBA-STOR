import {firebaseConfig} from './firebase-config.js';
import {initializeApp} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import {getMessaging,getToken,onMessage} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging.js";
import { auth } from './firebase-config.js';
const VAPID="BNKwvLEvBi6bAvLgh3Hj508UQCFl71iEqHUU_SEleU63pJL1JVRBaJGIvYJBc1dOv5Xu2KTJHkjeXc7c9bU9si4";
let dev='';try{dev=localStorage.getItem('b_dev')||'';if(!dev){dev=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2)).replace(/[^\w-]/g,'');localStorage.setItem('b_dev',dev)}}catch(e){}
const say=(m,manual)=>{if(manual)alert(m)};
let pushApp=null;

/* Enregistre le jeton par l'API web de Firestore : aucune dépendance à la version Firebase de firebase-config.js */
async function garderJeton(token){
 try{
  if(auth&&auth.authStateReady)await auth.authStateReady();
  const u=auth&&auth.currentUser;if(!u)return;
  const r=await fetch('https://firestore.googleapis.com/v1/projects/'+firebaseConfig.projectId+'/databases/(default)/documents/users/'+u.uid+'?updateMask.fieldPaths=pushToken',
   {method:'PATCH',headers:{'content-type':'application/json',authorization:'Bearer '+await u.getIdToken()},body:JSON.stringify({fields:{pushToken:{stringValue:token}}})});
  if(!r.ok)console.warn('jeton non enregistré :',r.status);
 }catch(e){console.warn('jeton non enregistré :',e)}
}

async function activer(manual){
 try{
  if(!('Notification' in window)||!('serviceWorker' in navigator)){say('Notifications non supportées',manual);return}
  const p=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;
  if(p!=='granted'){say('Notifications refusées : autorisez-les dans Chrome',manual);return}
  const reg=await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  pushApp=pushApp||initializeApp(firebaseConfig,'push');
  const m=getMessaging(pushApp);
  const token=await getToken(m,{vapidKey:VAPID,serviceWorkerRegistration:reg});
  if(!token){say('Pas de token',manual);return}
  garderJeton(token);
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

if('Notification' in window){
 if(Notification.permission==='granted')activer(false);
 else if(Notification.permission==='default')
  document.addEventListener('click',()=>activer(false),{once:true});
}

/* ===== CAPTURER LE CODE AMBASSADEUR (?ref=CODE) ===== */
try{
 const params=new URLSearchParams(location.search),ref=params.get('ref')||params.get('amb');
 const net=String(ref||'').toUpperCase().replace(/[^A-Z0-9À-Ÿ_-]/g,'');
 if(net)localStorage.setItem('bouba_ref',net);
}catch(e){}

/* ===== COMMANDES POUR AMBASSADEURS : copiées au toucher et en quittant la page ===== */
function copierCommandes(){
 try{if(typeof S!=='undefined'&&S&&S.orders)localStorage.setItem('bouba_orders_mirror',JSON.stringify(S.orders))}catch(e){}
}
document.addEventListener('click',copierCommandes,true);
document.addEventListener('visibilitychange',copierCommandes);
window.addEventListener('pagehide',copierCommandes);

/* ===== BOUTONS AMBASSADEURS : placés après un toucher, sans balayage permanent ===== */
function boutonAdmin(){
 if(document.getElementById('btnAmbassadeurs'))return;
 const all=document.querySelectorAll('button, a, div');
 for(const el of all){
  if(el.textContent&&el.textContent.indexOf('Déconnexion admin')>-1&&!el.querySelector('button,a,div')&&el.offsetParent!==null){
   const a=document.createElement('a');
   a.id='btnAmbassadeurs';a.href='ambassadeurs.html?admin=1';
   a.innerHTML='👑 AMBASSADEURS — Monde des Affaires';
   a.style.cssText='display:block;margin:10px 0;padding:14px;border-radius:16px;text-align:center;font-weight:900;font-size:15px;color:#000;text-decoration:none;background:linear-gradient(135deg,#f5c542,#d4a017);box-shadow:0 0 12px rgba(245,197,66,0.45);';
   el.parentNode.insertBefore(a,el);
   break;
  }
 }
}
function boutonCompte(){
 if(document.getElementById('btnAmbCompte'))return;
 const els=document.querySelectorAll('div, span, b, p');
 for(const el of els){
  const t=(el.textContent||'').trim();
  if(t.length<80&&t.indexOf('Mes commandes')>-1&&el.offsetParent!==null){
   let row=el;
   while(row.parentNode&&row.parentNode.textContent.length<120&&row.parentNode.offsetParent!==null)row=row.parentNode;
   const a=document.createElement('a');
   a.id='btnAmbCompte';a.href='ambassadeurs.html';
   a.innerHTML='<span style="font-size:20px">👑</span> <b style="flex:1;margin-left:10px">Espace Ambassadeurs</b> <span style="font-size:18px">›</span>';
   a.style.cssText='display:flex;align-items:center;padding:15px 16px;margin:10px 12px;border-radius:14px;background:linear-gradient(135deg,#f5c542,#d4a017);color:#000;font-weight:900;text-decoration:none;box-shadow:0 6px 18px rgba(245,197,66,.35);';
   row.parentNode.insertBefore(a,row);
   break;
  }
 }
}
let attente=0;
function placerBoutons(){clearTimeout(attente);attente=setTimeout(()=>{boutonAdmin();boutonCompte()},400)}
document.addEventListener('click',placerBoutons);
setTimeout(placerBoutons,1500);
setTimeout(()=>{boutonAdmin();boutonCompte()},5000);

/* ===== ROBOT CLIENTS ET FUSION ACCUEIL ===== */
[['robotClientsScript','robot-clients.js?v=4'],['accueilFusionScript','accueil-fusion.js?v=4']].forEach(([id,src])=>{
 if(document.getElementById(id))return;
 const s=document.createElement('script');s.id=id;s.src=src;s.defer=true;document.body.appendChild(s);
});
