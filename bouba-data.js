// BOUBA STOR - données partagées (boutiques + articles)
// Utilise Firebase (firebase-config.js) si possible, sinon le stockage de l'appareil.
const K = 'bouba_local_';
let B = null;

// === NOTIF PUSH : URL de ton push.js sur Vercel ===
const PUSH_URL = '/api/push';

// Envoie la notif aux clients (avec la photo de l'article), sans jamais bloquer l'enregistrement si ça échoue
async function notifyPush(title, body, extra) {
  try {
    // Anti-doublon : même article/boutique = même clé, on n'envoie qu'une fois par session
    const key = 'push_sent_' + title + '|' + body;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    await fetch(PUSH_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ act: 'new', title, body, url: location.origin + '/', ...(extra || {}) })
    });
  } catch (e) { console.warn('push non envoyé (pas grave) :', e); }
}

async function init() {
  if (B) return B;
  try {
    const cfg = await import('./firebase-config.js');
    const db = cfg.db || cfg.default || window.db;
    if (!db) throw new Error('no db');
    const fs = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
    await fs.getDocs(fs.query(fs.collection(db, 'boutiques'), fs.limit(1))); // test de connexion (1 seule lecture)
    B = { db, fs };
  } catch (e) {
    B = { local: true, err: String((e && (e.code || e.message)) || e) };
  }
  return B;
}

export async function mode() { await init(); return B.local ? 'local' : 'online'; }
export function lastError() { return (B && B.err) || ''; }

function lread(c) { try { return JSON.parse(localStorage.getItem(K + c) || '[]'); } catch (e) { return []; } }
function lwrite(c, a) { localStorage.setItem(K + c, JSON.stringify(a)); }

export async function list(c, o) {
  await init();
  if (B.local) { const a = lread(c); return o && o.max ? a.slice(0, o.max) : a; }
  const col = B.fs.collection(B.db, c);
  const s = await B.fs.getDocs(o && o.max ? B.fs.query(col, B.fs.limit(o.max)) : col);
  return s.docs.map(d => ({ ...d.data(), id: d.id }));
}

// Liste filtrée : documents de la collection c dont le champ « field » vaut « value » (utilisée par bouton.html)
export async function listWhere(c, field, value) {
  await init();
  if (B.local) return lread(c).filter(x => x && x[field] === value);
  const s = await B.fs.getDocs(B.fs.query(B.fs.collection(B.db, c), B.fs.where(field, '==', value)));
  return s.docs.map(d => ({ ...d.data(), id: d.id }));
}

// Écoute en direct : la 1re lecture charge la collection, ensuite SEULS les documents modifiés sont lus
// (gros gain sur le quota gratuit). cb reçoit la liste complète, ou null si la lecture est refusée.
export async function watch(c, cb) {
  await init();
  if (B.local) { cb(lread(c)); return () => {}; }
  return B.fs.onSnapshot(
    B.fs.collection(B.db, c),
    s => cb(s.docs.map(d => ({ ...d.data(), id: d.id }))),
    e => { console.warn('watch', c, e); cb(null); }
  );
}

export async function put(c, o) {
  await init();
  if (c === 'orders' && !o.codeAmbassadeur) {
  o.codeAmbassadeur = localStorage.getItem('bouba_ref') || '';
  }
  if (B.local) { const a = lread(c).filter(x => x.id !== o.id); a.push(o); lwrite(c, a); return; }
  await B.fs.setDoc(B.fs.doc(B.db, c, o.id), o);

  // NOTIF AUTO : juste après l'enregistrement réussi dans Firestore
  // On n'envoie QUE si c'est une création récente (date < 2 min), pas une simple modification d'un vieil article
  const age = Date.now() - Number(o.date || 0);
  const isRecent = o.date && age >= 0 && age < 120000;
  if (isRecent && !B.local) {
    if (c === 'articles') {
      const nomBoutique = o.shopName || 'BOUBA STOR';
      notifyPush('🆕 Nouvel article', (o.name || 'Nouvel article') + ' — ' + money(o.price || 0) + ' chez ' + nomBoutique,
        { id: o.id, url: location.origin + '/api/p?id=' + encodeURIComponent(o.id), image: location.origin + '/api/img?id=' + encodeURIComponent(o.id) + '&t=' + Date.now() });
    }
    if (c === 'boutiques') {
      const nom = o.name || o.nom || o.shopName || o.title || 'Nouvelle boutique';
      notifyPush('🏪 Nouvelle boutique : ' + String(nom).slice(0, 40), 'Découvre la nouvelle boutique sur BOUBA STOR !',
        { kind: 'boutique', url: location.origin + '/api/b?id=' + encodeURIComponent(o.id) });
    }
  }
}
export async function patch(c, id, p) {
  await init();
  if (B.local) { lwrite(c, lread(c).map(x => x.id === id ? { ...x, ...p } : x)); return; }
  await B.fs.updateDoc(B.fs.doc(B.db, c, id), p);
}
export async function remove(c, id) {
  await init();
  if (B.local) { lwrite(c, lread(c).filter(x => x.id !== id)); return; }
  await B.fs.deleteDoc(B.fs.doc(B.db, c, id));
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = n => Number(n).toLocaleString('fr-FR') + ' F';
// Numéro international (Côte d'Ivoire par défaut : 225 + 10 chiffres)
export const intl = p => { const d = String(p || '').replace(/\D/g, ''); return d.length === 10 ? '225' + d : d; };

export function compress(file, max = 700) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = rej;
    r.onload = () => {
      const img = new Image();
      img.onerror = rej;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.7));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

export function shareLinks(text, url) {
  const t = encodeURIComponent(text), u = encodeURIComponent(url);
  return {
    whatsapp: 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url),
    facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + u,
    telegram: 'https://t.me/share/url?url=' + u + '&text=' + t,
    x: 'https://twitter.com/intent/tweet?text=' + t + '&url=' + u
  };
}
export const homeUrl = () => new URL('index.html', location.href).href;
