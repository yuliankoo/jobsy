/* Spoločné pomôcky pre /api/odber a /api/navrh: jednoduchá stránka v štýle Jobsy, volanie databázy
   s tajným tokenom servera a odoslanie e-mailu cez Resend. */
const { SB, KEY, WEB, esc } = require('./_spolocne');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const POVOLENE = ['https://www.jobsy.sk', 'https://jobsy.sk', 'https://jobsy-web.vercel.app'];

function stranka(nadpis, telo, jazyk) {
  return `<!DOCTYPE html><html lang="${jazyk || 'sk'}" data-theme="dark"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(nadpis)} | Jobsy.sk</title>
<style>
:root{--paper:#090813;--card:#12101F;--ink:#EEF0FF;--mute:rgba(238,240,255,.6);--edge:rgba(238,240,255,.12);--sun:#FFD24A;--ok:#63D7A6}
@media (prefers-color-scheme:light){:root{--paper:#F7F4ED;--card:#FFFFFF;--ink:#15141F;--mute:#6D6A7C;--edge:#E6E0D4;--sun:#F5B81F;--ok:#12A374}}
*{box-sizing:border-box;margin:0}
body{min-height:100vh;display:grid;place-items:center;padding:24px;background:var(--paper);color:var(--ink);
  font-family:'Space Grotesk',system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.6}
.k{width:100%;max-width:480px;background:var(--card);border:1px solid var(--edge);border-radius:22px;padding:28px 24px}
.logo{font-weight:800;font-size:1.2rem;letter-spacing:-.03em;text-decoration:none;color:var(--ink)}
.logo b{color:var(--sun)}
h1{font-size:1.35rem;line-height:1.3;margin:18px 0 8px}
p{color:var(--mute);font-size:.95rem}
p+p{margin-top:8px}
.ok{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ok);color:#06140E;font-weight:800;margin-top:18px}
button,.b{display:inline-flex;align-items:center;justify-content:center;min-height:46px;margin-top:20px;padding:12px 24px;border:0;
  border-radius:100px;background:var(--sun);color:#0A0A14;font:inherit;font-weight:700;font-size:1rem;cursor:pointer;text-decoration:none}
.s{display:block;margin-top:14px;font-size:.88rem;color:var(--mute)}
</style></head><body><main class="k"><a class="logo" href="${WEB}/">jobsy<b>.</b>sk</a>${telo}</main></body></html>`;
}

function html(res, kod, nadpis, telo, jazyk) {
  res.statusCode = kod;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(stranka(nadpis, telo, jazyk));
}

function json(res, kod, o) {
  res.statusCode = kod;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(o));
}

/* databázová funkcia; bearer = prihlásenie používateľa (admin), inak verejný kľúč */
async function rpc(fn, body, bearer) {
  const r = await fetch(SB + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: 'Bearer ' + (bearer || KEY), 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  const t = await r.text();
  if (!r.ok) { const e = new Error(fn + ' ' + r.status + ' ' + t.slice(0, 200)); e.status = r.status; throw e; }
  return t ? JSON.parse(t) : null;
}

async function posli(mail) {
  const kluc = (process.env.RESEND_API_KEY || '').replace(/\s+/g, '');
  if (!kluc) throw new Error('chýba RESEND_API_KEY');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: 'Bearer ' + kluc, 'Content-Type': 'application/json' }, body: JSON.stringify(mail)
  });
  if (!r.ok) throw new Error('Resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}

const tajne = () => (process.env.CRON_SECRET || '').trim();

/* telo požiadavky (Vercel ho pri JSON zvyčajne rozparsuje sám) */
async function telo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  return await new Promise(ok => {
    let d = ''; req.on('data', c => { d += c; if (d.length > 20000) req.destroy(); });
    req.on('end', () => { try { ok(JSON.parse(d || '{}')); } catch (e) { ok({}); } });
    req.on('error', () => ok({}));
  });
}

function zDobrehoWebu(req) {
  const o = req.headers.origin || '';
  if (!o) return true;                           // niektoré prehliadače hlavičku pri rovnakom pôvode neposielajú
  return POVOLENE.includes(o) || /^http:\/\/localhost(:\d+)?$/.test(o);
}

module.exports = { UUID, stranka, html, json, rpc, posli, tajne, telo, zDobrehoWebu };
