/* Sitemap s každou aktívnou ponukou — /sitemap.xml */
const { WEB, sb, esc, odkaz } = require('./_spolocne');

const STATICKE = [
  ['/', '1.0', '/index-en.html'], ['/index-en.html', '0.8', '/'],
  ['/ponuky.html', '0.9', '/ponuky-en.html'], ['/ponuky-en.html', '0.7', '/ponuky.html'],
  ['/podmienky.html', '0.3'], ['/sukromie.html', '0.3']
];

module.exports = async (req, res) => {
  let jobs = [];
  try { jobs = await sb('/rest/v1/jobs?select=id,title,created_at&active=eq.true&order=created_at.desc&limit=5000'); }
  catch (e) { jobs = []; }
  const alt = (sk, en) => `\n    <xhtml:link rel="alternate" hreflang="sk" href="${WEB}${sk}"/>\n    <xhtml:link rel="alternate" hreflang="en" href="${WEB}${en}"/>`;
  const st = STATICKE.map(([u, p, druha]) => {
    const jeEn = /-en\.html$/.test(u);
    return `  <url>\n    <loc>${WEB}${u}</loc><priority>${p}</priority>${druha ? alt(jeEn ? druha : u, jeEn ? u : druha) : ''}\n  </url>`;
  });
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
