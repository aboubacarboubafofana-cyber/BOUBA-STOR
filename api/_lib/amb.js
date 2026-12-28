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
async function ecrire(chemin, methode, valeur) {
  const r = await fetch(BASE + '/' + chemin + '.json?access_token=' + encodeURIComponent(await jeton()), { method: methode, headers: { 'content-type': 'application/json' }, body: valeur === undefined ? undefined : JSON.stringify(valeur) });
  if (!r.ok) throw new Error('écriture ' + r.status);
}
const ADMIN_UID = '7W5OEzTeTNbFLzULLO9VsuDKZFN2';
const CLE_WEB = 'AIzaSyAnLLXpUC35OleB0hCLUXnLU0lMiesY7j4';
const CODE = /^[A-Z0-9À-Ÿ_-]{3,30}$/;
async function estAdmin(token) {
  if (!token) return false;
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + CLE_WEB, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: token }) });
  if (!r.ok) return false;
  const j = await r.json();
  return !!(j.users && j.users[0] && j.users[0].localId === ADMIN_UID);
}
function fiche(b) {
  return { code: String(b.code || '').trim().toUpperCase(), nom: String(b.nom || '').trim().slice(0, 80), tel: String(b.tel || '').trim().slice(0, 25), taux: Math.min(30, Math.max(1, Number(b.taux) || 10)) };
}
/* Inscription (ouverte à tous, toujours « En attente ») et actions réservées à l'administrateur */
async function action(b, res) {
  if (b.act === 'inscrire') {
    const f = fiche(b);
    if (!CODE.test(f.code) || !f.nom || !f.tel) return res.status(400).json({ ok: false, erreur: 'Nom, WhatsApp et code (3 lettres ou chiffres minimum) obligatoires' });
    if (await lire('ambassadors/' + encodeURIComponent(f.code))) return res.status(409).json({ ok: false, erreur: 'Ce code existe déjà' });
    await ecrire('ambassadors/' + encodeURIComponent(f.code), 'PUT', Object.assign(f, { statut: 'En attente', date: Date.now() }));
    return res.status(200).json({ ok: true });
  }
  if (!(await estAdmin(b.token))) return res.status(403).json({ ok: false, erreur: 'Connectez-vous en administrateur dans la boutique' });
  if (b.act === 'liste') {
    const all = (await lire('ambassadors')) || {};
    return res.status(200).json({ ok: true, ambs: Object.entries(all).map(([code, a]) => ({ id: Number(a.date) || Date.now(), code, nom: a.nom || a.name || '', tel: a.tel || a.phone || '', taux: Number(a.taux || a.pct) || 10, statut: a.statut || a.status || 'En attente' })) });
  }
  if (b.act === 'payer') {
    for (const id of (Array.isArray(b.ids) ? b.ids : []).slice(0, 200)) if (/^[\w-]{3,80}$/.test(id) && (await lire('orders/' + id + '/total')) != null) await ecrire('orders/' + id + '/ambPaye', 'PUT', true);
    return res.status(200).json({ ok: true });
  }
  const f = fiche(b);
  if (!CODE.test(f.code)) return res.status(400).json({ ok: false, erreur: 'code invalide' });
  const chemin = 'ambassadors/' + encodeURIComponent(f.code);
  if (b.act === 'sauver') await ecrire(chemin, 'PATCH', Object.assign(f, { statut: b.statut === 'Actif' ? 'Actif' : 'En attente', date: Number(b.date) || Date.now() }));
  else if (b.act === 'supprimer') await ecrire(chemin, 'DELETE');
  else return res.status(400).json({ ok: false, erreur: 'action inconnue' });
  return res.status(200).json({ ok: true });
}
async function lire(chemin) {
  const r = await fetch(BASE + '/' + chemin + '.json?access_token=' + encodeURIComponent(await jeton()));
  if (!r.ok) throw new Error('lecture ' + r.status);
  return await r.json();
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'POST') {
      let b = req.body;
      if (b === undefined) { let t = ''; for await (const c of req) t += c; b = t; }
      if (typeof b === 'string' || Buffer.isBuffer(b)) b = JSON.parse(String(b) || '{}');
      return await action(b || {}, res);
    }
    const q = (req.query && req.query.code) || new URL(req.url, 'http://x').searchParams.get('code') || '';
    const code = String(q).trim().toUpperCase();
    if (!CODE.test(code)) return res.status(400).json({ ok: false, erreur: 'code invalide' });
    const [a, toutes] = await Promise.all([lire('ambassadors/' + encodeURIComponent(code)), lire('orders')]);
    const orders = Object.entries(toutes || {})
      .filter(([, o]) => o && String(o.codeAmbassadeur || o.ref || '').toUpperCase().replace(/[^A-Z0-9À-Ÿ_-]/g, '') === code)
      .map(([id, o]) => ({ id: o.id || id, ref: code, status: o.status || 'en attente', total: Number(o.total) || 0, ambPaye: o.ambPaye === true }));
    const amb = a ? { code, nom: String(a.nom || a.name || ''), taux: Number(a.taux || a.pct) || 10, statut: String(a.statut || a.status || 'En attente') } : null;
    res.status(200).json({ ok: true, amb, orders });
  } catch (e) {
    res.status(500).json({ ok: false, erreur: 'lecture impossible' });
  }
};
