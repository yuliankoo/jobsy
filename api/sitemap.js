/* Sitemap s každou aktívnou ponukou — /sitemap.xml */
const { WEB, sb, esc, odkaz } = require('./_spolocne');

const JAZ = { index: ['/', '/index-en.html', '/index-ua.html'], ponuky: ['/ponuky.html', '/ponuky-en.html', '/ponuky-ua.html'] };
const STATICKE = [
  ['/', '1.0', 'index'], ['/index-en.html', '0.8', 'index'], ['/index-ua.html', '0.8', 'index'],
  ['/ponuky.html', '0.9', 'ponuky'], ['/ponuky-en.html', '0.7', 'ponuky'], ['/ponuky-ua.html', '0.7', 'ponuky'],
  ['/kalkulacka-mzdy.html', '0.8'], ['/pre-firmy.html', '0.7'], ['/prekladac', '0.8'], ['/dohoda', '0.8'],
  ['/podmienky.html', '0.3'], ['/sukromie.html', '0.3']
];

module.exports = async (req, res) => {
  let jobs = [];
  try { jobs = await sb('/rest/v1/jobs?select=id,title,created_at&active=eq.true&order=created_at.desc&limit=5000'); }
  catch (e) { jobs = []; }
  const alt = k => ['sk', 'en', 'uk'].map((h, i) => `\n    <xhtml:link rel="alternate" hreflang="${h}" href="${WEB}${JAZ[k][i]}"/>`).join('');
  const st = STATICKE.map(([u, p, k]) => `  <url>\n    <loc>${WEB}${u}</loc><priority>${p}</priority>${k ? alt(k) : ''}\n  </url>`);
  const pon = (jobs || []).map(j => `  <url>\n    <loc>${esc(WEB + odkaz(j))}</loc>${j.created_at ? `<lastmod>${String(j.created_at).slice(0, 10)}</lastmod>` : ''}<priority>0.8</priority>\n  </url>`);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=86400');
  res.end(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${st.concat(pon).join('\n')}
</urlset>
`);
};
