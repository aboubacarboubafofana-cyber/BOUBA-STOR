/* BOUBA STORE – « enveloppe » ultra rapide (App Shell) : l'appli s'ouvre instantanément depuis la mémoire du téléphone,
   puis se met à jour en arrière-plan. Un bandeau « Nouvelle version prête » propose d'actualiser. */
const C='bouba-shell-v14',RT='bouba-ext-v1';
const SHELL=['index.html','manifest.json','icon-192.png','icon-512.png','icon-maskable-512.png','bouton.html','amis.html','amis-chat.html','call.html','compte.html','firebase-config.js','bouba-data.js','alertes.js','amis5.js','bouba-chat.js','maj.js','articles-accueil.js',
 'promos.js','features.js','aide.js','fun.js','suite.js','bonus.js','more.js','pro.js','vibes.js','accueil.js','menu.js','monde.js','browser.js','star.js','onboarding.js','stats.js','commandes.js','vitesse.js','republier.js','partage.js',
 'images.js','radar_total.js','lien-robot.js','dieu-images.js','hydre9.js','phone-mode.js','vitesse-turbo.js','catalogue-articles.js','avis-dynamique.js','profil-avance.js','retours.js','deeplink.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k!==C&&k!==RT&&!/^bouba-img/.test(k))await caches.delete(k); /* on garde les photos en mémoire */
 await self.clients.claim();
})()));
let told=0;
async function tell(){if(told)return;told=1;for(const c of await self.clients.matchAll({type:'window'}))c.postMessage({type:'update'})}
function changed(a,b){
 const x=a.headers.get('etag'),y=b.headers.get('etag');
 if(x&&y)return x!==y;
 return a.headers.get('content-length')!==b.headers.get('content-length')||a.headers.get('last-modified')!==b.headers.get('last-modified');
}
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(r.destination==='image'){
  e.respondWith(caches.match(r).then(cached=>cached||fetch(r).then(res=>{
   /* une image de remplacement (redirection vers le logo) n'est pas gardée */
   if(res.ok&&!res.redirected){const copy=res.clone();caches.open('bouba-img').then(c=>c.put(r,copy))}
   return res;
  }).catch(()=>new Response('',{status:404}))));
  return;
 }
 if(u.origin===self.location.origin){
  if(u.pathname.startsWith('/api/'))return;
  e.respondWith(shell(e,r));
 }else if(/(^|\.)gstatic\.com$|^fonts\.googleapis\.com$/.test(u.hostname)){
  e.respondWith(ext(r));
 }
});
async function shell(e,r){
 const u=new URL(r.url),c=await caches.open(C);
 /* seule la page d'accueil est l'« enveloppe » ; bouton.html, amis.html, compte.html… sont de vraies pages */
 const home=r.mode==='navigate'&&(u.pathname==='/'||/\/index\.html$/.test(u.pathname)),key=home?'index.html':r;
 const hit=await c.match(key,{ignoreSearch:home});
 const net=fetch(home?new Request('index.html',{cache:'no-cache'}):new Request(r,{cache:'no-cache'})).then(async res=>{
  if(res&&res.ok){if(hit&&changed(hit,res))tell();await c.put(key,res.clone())}
  return res;
 }).catch(()=>null);
 if(hit){e.waitUntil(net);return hit}
 const res=await net;
 return res||(home?await c.match('index.html'):null)||new Response('Hors ligne : cette page a besoin d\'internet.',{status:503,headers:{'content-type':'text/plain; charset=utf-8'}});
}
async function ext(r){
 const c=await caches.open(RT),h=await c.match(r);
 if(h)return h;
 try{const res=await fetch(r);if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}catch(x){return Response.error()}
}
self.addEventListener('push',e=>{let d={};try{const j=e.data.json();d=Object.assign({},j,j.notification||{},j.data||{})}catch(_){}
const isCall=d.tag==='bouba-call';
e.waitUntil(self.registration.showNotification(String(d.title||'BOUBA STORE'),{body:String(d.body||''),icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||'bouba-new',renotify:true,requireInteraction:isCall,image:/^https:\/\//.test(d.image||'')?d.image:undefined,vibrate:isCall?[500,250,500,250,500,250,500,250,500]:[150,80,150],actions:isCall?[{action:'answer',title:'📞 Décrocher'},{action:'decline',title:'❌ Refuser'}]:undefined,data:{url:d.url||'./',cid:d.callId||''}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const dt=e.notification.data||{};let u=dt.url||'./';if(e.action==='decline'&&dt.cid)u='call.html?decline='+encodeURIComponent(dt.cid);e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('navigate' in c)return c.navigate(u).then(x=>x&&x.focus&&x.focus()).catch(()=>self.clients.openWindow(u))}return self.clients.openWindow(u)}))});
