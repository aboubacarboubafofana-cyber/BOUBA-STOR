// Renvoie les commandes du client connecté, avec les images des articles
const crypto = require('crypto');
const CLE_WEB = 'AIzaSyAnLLXpUC35OleB0hCLUXnLU0lMiesY7j4';
const BASE = 'https://project-f4477c80-7c55-4db7-b2e-default-rtdb.europe-west1.firebasedatabase.app';
const b64 = t => Buffer.from(t).toString('base64url');
let cache = null;

async function jeton() {
  if (cache && cache.exp > Date.now() + 60000) return cache.t;
  if (!process.env.FIREBASE_SA) throw new Error('clé Firebase absente');
  const sa = JSON.parse(process.env.FIREBASE_SA);
  const now = Math.floor(Date.now() / 1000);
  const h = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const c = b64(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now, exp: now + 3600
  }));
  const sig = crypto.createSign('RSA-SHA256').update(h + '.' + c).sign(sa.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + h + '.' + c + '.' + sig
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('jeton refusé');
  cache = { t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return cache.t;
}

async function lire(chemin) {
  let r = await fetch(BASE + '/' + chemin + '.json?key=' + CLE_WEB);
  if (r.ok) return await r.json();
  try {
    const t = await jeton();
    r = await fetch(BASE + '/' + chemin + '.json?access_token=' + encodeURIComponent(t));
    if (r.ok) return await r.json();
  } catch (e) {}
  return null;
}

const d8 = s => String(s || '').replace(/\D/g, '').slice(-8);

// Trouve l'image d'un article même si elle n'est pas dans la commande
async function trouverImage(id, deja) {
  const img = String(deja || '');
  if (/^(https?:|data:image)/i.test(img) && img.indexOf('/api/img?id=') < 0) return img;

  if (id) {
    try {
      const p = await lire('products/' + id + '/img');
      if (typeof p === 'string' && /^(https?:|data:image)/i.test(p)) return p;
      const pi = await lire('productimgs/' + id);
      if (typeof pi === 'string' && /^(https?:|data:image)/i.test(pi)) return pi;
    } catch (e) {}
    return 'https://bouba-stor.vercel.app/api/img?id=' + encodeURIComponent(id);
  }
  return img || '';
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const key = String((req.query && req.query.key) || '').trim();
    const emailQ = String((req.query && req.query.email) || '').trim().toLowerCase();
    if (!key && !emailQ) return res.status(400).json({ orders: [] });

    const u = key ? await lire('users/' + key) : null;
    const ph = d8((u && u.phone) || (/^\d+$/.test(key) ? key : ''));
    const em = String((u && u.email) || emailQ || '').toLowerCase();

    const toutes = (await lire('orders')) || {};
    const filtrees = Object.values(toutes).filter(o => {
      if (!o || !o.id) return false;
      if (key && (o.key === key || o.uid === key)) return true;
      if (ph && d8(o.phone) === ph) return true;
      if (em && String(o.email || '').toLowerCase() === em) return true;
      return false;
    }).sort((a, b) => (b.date || 0) - (a.date || 0)).slice(0, 50);

    const orders = [];
    for (const o of filtrees) {
      const items = [];
      for (const it of (o.items || [])) {
        const img = await trouverImage(it.id || it.pid, it.img || it.photo);
        items.push({
          id: it.id || '',
          name: it.name || '',
          price: Number(it.price) || 0,
          qty: Number(it.qty) || 1,
          img: img,
          shopName: it.shopName || ''
        });
      }
      orders.push({
        id: o.id,
        date: o.date,
        status: o.status || o.statut || 'en attente',
        total: Number(o.total) || 0,
        city: o.city || '',
        phone: o.phone || '',
        name: o.name || '',
        items: items
      });
    }

    res.status(200).json({ orders });
  } catch (e) {
    res.status(200).json({ orders: [] });
  }
};
