/* Obrázok ponuky so mzdou:
   /api/obrazok?id=22          — 1200 × 630, náhľad odkazu v správach (Messenger, WhatsApp, Facebook…)
   /api/obrazok?id=22&f=story  — 1080 × 1920, na story a TikTok
   Vzhľad je rovnaký ako na webe (tmavé pozadie, karta, žltá mzda). Keď sa čokoľvek pokazí, pošle sa všeobecný obrázok Jobsy. */
const { WEB, sb } = require('./_spolocne');
const MZDA = require('./_mzda');
const P = require('./_pismo');

const F = { paper: '#090813', card: '#12101F', ink: '#EEF0FF', mute: '#9A9BB0', edge: '#2A2838', vio: '#7B5CFF', sun: '#FFD24A', onSun: '#0A0A14' };
let pisma;
function nacitajPisma() {
  if (pisma) return pisma;
  const ot = require('opentype.js'); pisma = {};
  for (const k of ['U8', 'S5', 'S6']) { const b = Buffer.from(P[k], 'base64'); pisma[k] = ot.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
  return pisma;
}
/* znaky, ktoré písmo nemá (emoji a pod.), sa vynechajú */
function cisti(t, f) {
  return Array.from(String(t || '').normalize('NFC').replace(/\s+/g, ' ')).map(z => {
    if (z === ' ' || f.charToGlyphIndex(z) > 0) return z;
    const n = z.normalize('NFD')[0]; return f.charToGlyphIndex(n) > 0 ? n : '';
  }).join('').replace(/\s+/g, ' ').trim();
}
/* m = zúženie písmen; medzera medzi slovami sa pri zúženom písme nezužuje, inak slová splynú */
const sirka = (t, f, v, m) => { const z = Array.from(t), n = z.filter(x => x === ' ' || x === '\u00a0').length; return f.getAdvanceWidth(t, v) + m * v * Math.max(0, z.length - 1) - 2 * m * v * n; };
function text(t, x, y, k, v, farba, m = 0) {
  const f = nacitajPisma()[k]; t = cisti(t, f); let d = '', px = x;
  if (!m) d = f.getPath(t, x, y, v).toPathData(1);
  else for (const z of Array.from(t)) { d += f.getPath(z, px, y, v).toPathData(1); px += f.getAdvanceWidth(z, v) + (z === ' ' || z === '\u00a0' ? -m : m) * v; }
  return `<path d="${d}" fill="${farba}"/>`;
}
function zalom(t, k, v, max, m) {
  const f = nacitajPisma()[k], r = []; let a = '';
  for (const s of cisti(t, f).replace(/ ([aikosuvz]) /gi, ' $1\u00a0').split(' ')) {
    const b = a ? a + ' ' + s : s;
    if (!a || sirka(b, f, v, m) <= max) a = b; else { r.push(a); a = s; }
  }
  if (a) r.push(a); return r;
}
/* najväčšie písmo, pri ktorom sa text zmestí */
function zmesti(t, k, od, po, max, riadkov, m) {
  const f = nacitajPisma()[k];
  for (let v = od; v > po; v -= 2) { const r = zalom(t, k, v, max, m); if (r.length <= riadkov && r.every(x => sirka(x, f, v, m) <= max)) return { v, r }; }
  const r = zalom(t, k, po, max, m);
  if (r.length > riadkov) { r.length = riadkov; r[riadkov - 1] += '…'; }
  for (let i = 0; i < r.length; i++) while (r[i].length > 2 && sirka(r[i], f, po, m) > max) r[i] = r[i].replace(/…$/, '').slice(0, -1) + '…';
  return { v: po, r };
}
const logo = (x, y, v) => { const f = nacitajPisma().U8, m = -.05, a = 'jobsy', w = sirka(a, f, v, m) + m * v, b = f.getAdvanceWidth('.', v) + m * v;
  return text(a, x, y, 'U8', v, F.ink, m) + text('.', x + w, y, 'U8', v, F.sun) + text('sk', x + w + b, y, 'U8', v, F.ink, m); };
const svg = (w, h, s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>
<radialGradient id="a" cx="1" cy="0" r=".75"><stop offset="0" stop-color="${F.vio}" stop-opacity=".34"/><stop offset="1" stop-color="${F.vio}" stop-opacity="0"/></radialGradient></defs>
<rect width="${w}" height="${h}" fill="${F.paper}"/><rect width="${w}" height="${h}" fill="url(#a)"/>${s}</svg>`;
const karta = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${F.card}" stroke="${F.edge}" stroke-width="2"/>`;

function udaje(j) {
  const cislo = MZDA.rozober(j.pay);
  const mesto = { 'B. Bystrica': 'Banská Bystrica', Remote: 'z domu', 'Iné mesto': '' }[j.city];
  return { nazov: String(j.title || '').trim().replace(/^./u, z => z.toUpperCase()), firma: j.company_name || '', mzda: j.pay ? MZDA.kratko(j.pay) : '', hruba: !!cislo,
    kde: mesto === undefined ? j.city || '' : mesto, typ: j.type || '' };
}
function og(j) {
  const d = udaje(j); let n = zmesti(d.nazov, 'U8', 78, 62, 1056, 2, -.035);
  if (n.r.some(x => x.endsWith('…')) || n.r.join(' ').length < d.nazov.length - 2) n = zmesti(d.nazov, 'U8', 58, 40, 1056, 3, -.035);
  let y = (n.r.length > 2 ? 172 : 190) + n.v * .5, s = logo(72, 100, 38);
  for (const r of n.r) { s += text(r, 72, y, 'U8', n.v, F.ink, -.035); y += n.v * 1.14; }
  const fi = zmesti([d.firma, d.kde].filter(Boolean).join(', '), 'S5', 32, 26, 1056, 1, 0);
  s += text(fi.r[0] || '', 72, Math.min(y + 2, 420), 'S5', fi.v, F.mute);
  s += karta(72, 448, 1056, 132, 28);
  const m = zmesti(d.mzda || 'Mzda v ponuke', 'U8', 62, 30, 700, 1, -.035);
  s += text(m.r[0], 108, 514 + m.v * .36, 'U8', m.v, F.sun, -.035);
  const p = [d.hruba && !/živnos/i.test(d.typ) ? 'v hrubom' : '', d.typ].filter(Boolean), f = nacitajPisma().S5;
  p.forEach((t, i) => { t = cisti(t, f); s += text(t, 1092 - f.getAdvanceWidth(t, 28), 514 + (p.length === 1 ? 10 : i ? 32 : -8), 'S5', 28, F.mute); });
  return svg(1200, 630, s);
}
function story(j) {
  const d = udaje(j), W = 1080, X = 84, S = W - 2 * X, n = zmesti(d.nazov, 'U8', 118, 62, S, 5, -.04);
  let s = logo(X, 300, 58), y = 470 + n.v * .5;
  for (const r of n.r) { s += text(r, X, y, 'U8', n.v, F.ink, -.04); y += n.v * 1.14; }
  const fi = zmesti(d.firma, 'S5', 44, 34, S, 2, 0); y += 4;
  for (const r of fi.r) { s += text(r, X, y, 'S5', fi.v, F.mute); y += fi.v * 1.3; }
  const info = [d.kde, d.typ, d.hruba && !/živnos/i.test(d.typ) ? 'mzda v hrubom' : ''].filter(Boolean), kh = 230 + info.length * 58, ky = Math.max(y + 20, 1420 - kh);
  s += karta(X, ky, S, kh, 44);
  const m = zmesti(d.mzda || 'Mzda v ponuke', 'U8', 104, 44, S - 104, 1, -.04);
  s += text(m.r[0], X + 52, ky + 92 + m.v * .36, 'U8', m.v, F.sun, -.04);
  info.forEach((t, i) => { s += text(t, X + 52, ky + 226 + i * 58, 'S5', 42, F.ink); });
  const by = ky + kh + 48, f = nacitajPisma().S6, t = 'jobsy.sk/ponuka/' + j.id, tw = f.getAdvanceWidth(t, 44);
  s += `<rect x="${X}" y="${by}" width="${tw + 96}" height="104" rx="52" fill="${F.sun}"/>` + text(t, X + 48, by + 67, 'S6', 44, F.onSun);
  return svg(1080, 1920, s);
}
function png(s) { const { Resvg } = require('@resvg/resvg-js'); return Buffer.from(new Resvg(s, { font: { loadSystemFonts: false } }).render().asPng()); }

module.exports = async (req, res) => {
  const q = req.query || {}, id = parseInt(q.id, 10), st = q.f === 'story';
  const nahrada = () => { res.statusCode = 302; res.setHeader('Location', WEB + '/og/jobsy-og.jpg?v=5'); res.setHeader('Cache-Control', 's-maxage=300'); res.end(); };
  if (!id) return nahrada();
  try {
    const r = await sb('/rest/v1/jobs?select=id,title,company_name,city,type,pay,active&id=eq.' + id), j = r && r[0];
    if (!j || !j.active) return nahrada();
    const b = png(st ? story(j) : og(j));
    res.statusCode = 200;
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
    if (q.stiahnut) res.setHeader('Content-Disposition', `attachment; filename="jobsy-ponuka-${id}.png"`);
    res.end(b);
  } catch (e) { console.error('obrazok', id, e && e.message); nahrada(); }
};
Object.assign(module.exports, { og, story, png, _: { text, svg, logo, karta, F, sirkaT: (t, k, v) => sirka(t, nacitajPisma()[k], v, 0) } });
