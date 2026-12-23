// /sitemap.xml  — plan du site généré automatiquement à partir de tes articles (toujours à jour)
const { rtdbFetch } = require('./_art.js');
const SITE = 'https://bouba-stor.vercel.app';
module.exports = async (req, res) => {
  let ids = [];
  try {
    const r = await rtdbFetch('products.json?shallow=true', 8000);
    if (r.ok) ids = Object.keys((await r.json()) || {});
  } catch (e) {}
  ids = ids.filter(id => /^[A-Za-z0-9_-]+$/.test(id) && id.indexOf('fs_art_') !== 0).sort().reverse().slice(0, 5000);
  const today = new Date().toISOString().slice(0, 10);
  const urls = ['<url><loc>' + SITE + '/</loc><lastmod>' + today + '</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>']
    .concat(ids.map(id => '<url><loc>' + SITE + '/api/p?id=' + encodeURIComponent(id) + '</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>'));
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n');
};
