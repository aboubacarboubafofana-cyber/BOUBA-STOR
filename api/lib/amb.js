// Ventes d'un ambassadeur : /api/amb?code=CODE (aucune donnée client n'est renvoyée)
const crypto = require('crypto');
const BASE = 'https://project-f4477c80-7c55-4db7-b2e-default-rtdb.europe-west1.firebasedatabase.app';
const b64 = t => Buffer.from(t).toString('base64url');
let cache = null;

async function jeton() {
  if (cache && cache.exp > Date.now() + 60000) return cache.t;
  const sa = JSON.parse(process.env.FIREBASE_SA);
  const now = Math.floor(Date.now() / 1000);
  const h = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const c = b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.createSign('RSA-SHA256').update(h + '.' + c).sign(sa.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + h + '.' + c + '.' + sig });
  const j = await r.json();
  if (!j.access_token) throw new Error('jeton refusé');
  cache = { t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return cache.t;
}
async function lire(chemin) {
  const r = await fetch(BASE + '/' + chemin + '.json?access_token=' + encodeURIComponent(await jeton()));
  if (!r.ok) throw new Error('lecture ' + r.status);
  return await r.json();
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const q = (req.query && req.query.code) || new URL(req.url, 'http://x').searchParams.get('code') || '';
    const code = String(q).trim().toUpperCase();
    if (!/^[A-Z0-9À-Ÿ_-]{3,30}$/.test(code)) return res.status(400).json({ ok: false, erreur: 'code invalide' });
    const [a, toutes] = await Promise.all([lire('ambassadors/' + encodeURIComponent(code)), lire('orders')]);
    const orders = Object.entries(toutes || {})
      .filter(([, o]) => o && String(o.codeAmbassadeur || o.ref || '').toUpperCase() === code)
      .map(([id, o]) => ({ id: o.id || id, ref: code, status: o.status || 'en attente', total: Number(o.total) || 0, ambPaye: o.ambPaye === true }));
    const amb = a ? { code, nom: String(a.nom || a.name || ''), taux: Number(a.taux || a.pct) || 10, statut: String(a.statut || a.status || 'En attente') } : null;
    res.status(200).json({ ok: true, amb, orders });
  } catch (e) {
    res.status(500).json({ ok: false, erreur: 'lecture impossible' });
  }
};
