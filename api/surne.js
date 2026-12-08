/* „Súrne na zajtra“ — firma upozorní ľudí v okolí, ktorí si v profile zapli súrne zmeny.
   Volá ho prehliadač firmy hneď po vytvorení výzvy: POST {id} s hlavičkou
   Authorization: Bearer <prihlasovací token zo Supabase>.
   Databáza (jobsy_surne_ciel) overí, že výzvu pred chvíľou vytvorila práve táto firma, a vydá ju len raz.
   Komu: uchádzači so zapnutými súrnymi zmenami, s potvrdeným e-mailom, v okruhu, ktorý si sami zvolili,
   ktorí sa na ponuku ešte neprihlásili a dnes dostali menej ako 2 výzvy. Najviac 50 najbližších.
   Potrebuje CRON_SECRET, RESEND_API_KEY a VAPID_PRIVATE_KEY vo Verceli (tie isté ako strážca a push). */
const webpush = require('web-push');
const { SB, KEY, WEB, esc, odkaz } = require('./_spolocne');
const MZDA = require('./_mzda');
const { KS, vzd } = require('./_mesta');

const VAPID_PUBLIC = 'BDRQSx-tw9USQD3o5ktRWTFkx89wJ4W718N256pRZz85qlGH338xwlUgzO020n4hCsEiW9AeHD7PoftKsVyzFtw';
const NAJVIAC = 50;

function json(res, kod, o) {
  res.statusCode = kod;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(o));
}

async function rpc(fn, body) {
  const r = await fetch(SB + '/rest/v1/rpc/' + fn, {
    method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const t = await r.text();
  if (!r.ok) throw new Error(fn + ' ' + r.status + ' ' + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}

/* kto je v okruhu: rovnaké mesto alebo vzdušnou čiarou do km, ktoré si zvolil */
function vyber(kandidati, mestoPonuky) {
  const ciel = KS[mestoPonuky];
  return (kandidati || []).map(k => {
    const d = k.city === mestoPonuky ? 0 : vzd(KS[k.city], ciel);
    return Object.assign({}, k, { vzd: d });
  }).filter(k => k.vzd !== null && k.vzd <= (k.km || 30))
    .sort((a, b) => a.vzd - b.vzd).slice(0, NAJVIAC);
}

const kedyTxt = (den, dnes, od) => (den === dnes ? 'dnes' : 'zajtra') + ' od ' + od;

function email(v, k) {
  const j = v.job, kedy = kedyTxt(v.den, v.dnes, v.od);
  const odhl = WEB + '/api/odhlasit?s=' + k.tok;
  const prihl = WEB + '/app.html?job=' + j.id;
  const meno = String(k.meno || '').trim().split(/\s+/)[0];
  const pay = j.pay ? MZDA.kratko(j.pay) : '';
  const dist = k.vzd < 1 ? 'v tvojom meste' : '≈ ' + Math.round(k.vzd) + ' km od teba';
  const subject = 'Súrne ' + kedy + ': ' + j.title + ' · ' + j.city;
  const html = `<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#0B0A14">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0B0A14" style="background:#0B0A14">
<tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:Arial,Helvetica,sans-serif">
<tr><td style="padding:0 4px 18px;color:#FFFFFF;font-size:22px;font-weight:800;letter-spacing:-.5px">jobsy<span style="color:#FFD24A">.</span>sk</td></tr>
<tr><td bgcolor="#15131F" style="background:#15131F;border:1px solid #2A2640;border-radius:18px;padding:24px 22px">
  <div style="color:#FFD24A;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;font-weight:700">⚡ Súrne · ${esc(kedy)}</div>
  <h1 style="margin:8px 0 6px;color:#FFFFFF;font-size:22px;line-height:1.3">${meno ? esc(meno) + ', f' : 'F'}irma v okolí hľadá ${v.ludi === 1 ? 'človeka' : v.ludi + ' ľudí'}</h1>
  <div style="color:#FFFFFF;font-size:18px;font-weight:700;margin-top:14px">${esc(j.title)}</div>
  <div style="color:#A9A6BD;font-size:14px;margin-top:4px">${esc([j.company, j.city + ' (' + dist + ')'].filter(Boolean).join(' · '))}</div>
  ${pay ? `<div style="color:#FFD24A;font-size:16px;font-weight:700;margin-top:8px">${esc(pay)}</div>` : ''}
  ${v.pozn ? `<div style="color:#E6E4F2;font-size:14px;margin-top:10px">${esc(v.pozn)}</div>` : ''}
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td bgcolor="#FFD24A" style="border-radius:100px">
    <a href="${prihl}" style="display:inline-block;padding:13px 24px;color:#0A0A14;font-size:15px;font-weight:700;text-decoration:none">Mám čas — prihlásiť sa</a>
  </td></tr></table>
  <div style="margin-top:12px"><a href="${WEB + odkaz(j)}" style="color:#A9A6BD;font-size:13px">Celý inzerát</a></div>
</td></tr>
<tr><td style="padding:18px 6px;color:#7D7A92;font-size:12px;line-height:1.6">
  Tento e-mail ti posielame, lebo máš na Jobsy.sk v profile zapnuté „Súrne zmeny v okolí“. Dostaneš najviac 2 za deň.<br>
  <a href="${odhl}" style="color:#A9A6BD">Vypnúť súrne zmeny</a> · <a href="${WEB}/app.html?tab=profil" style="color:#A9A6BD">Upraviť profil</a> · <a href="mailto:info@jobsy.sk" style="color:#A9A6BD">info@jobsy.sk</a>
</td></tr>
</table></td></tr></table></body></html>`;
  const text = `Súrne ${kedy} — firma v okolí hľadá ${v.ludi === 1 ? 'človeka' : v.ludi + ' ľudí'}\n\n${j.title}\n` +
    `${[j.company, j.city + ' (' + dist + ')'].filter(Boolean).join(' · ')}${pay ? '\n' + pay : ''}${v.pozn ? '\n' + v.pozn : ''}\n\n` +
    `Mám čas — prihlásiť sa: ${prihl}\nCelý inzerát: ${WEB + odkaz(j)}\n\nVypnúť súrne zmeny: ${odhl}\n`;
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [k.email], reply_to: 'info@jobsy.sk', subject, html, text,
    headers: { 'List-Unsubscribe': `<${odhl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
  };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'len POST' });
  const tajne = (process.env.CRON_SECRET || '').trim();
  if (tajne.length < 32) return json(res, 200, { oslovenych: 0, dovod: 'nie je nastavené' });

  const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!tok || tok.length > 4000) return json(res, 401, { error: 'prihlás sa' });
  let user;
  try {
    const u = await fetch(SB + '/auth/v1/user', { headers: { apikey: KEY, Authorization: 'Bearer ' + tok } });
    if (!u.ok) return json(res, 401, { error: 'prihlás sa' });
    user = await u.json();
  } catch (e) { return json(res, 502, { error: 'overenie zlyhalo' }); }

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const id = Number(b && b.id);
  if (!Number.isSafeInteger(id) || id <= 0) return json(res, 400, { error: 'zlá požiadavka' });

  let v;
  try { v = await rpc('jobsy_surne_ciel', { p_token: tajne, p_od: user.id, p_id: id }); }
  catch (e) { return json(res, 502, { error: 'databáza' }); }
  if (!v || v.uz || !v.job) return json(res, 200, { oslovenych: 0, uz: true });

  const ludia = vyber(v.kandidati, v.job.city);
  if (!ludia.length) {
    try { await rpc('jobsy_surne_hotovo', { p_token: tajne, p_id: id, p_ludia: [] }); } catch (e) {}
    return json(res, 200, { oslovenych: 0 });
  }

  /* 1) upozornenie do telefónu */
  const priv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const mrtve = [];
  let push = 0;
  if (priv) {
    webpush.setVapidDetails('mailto:info@jobsy.sk', VAPID_PUBLIC, priv);
    const kedy = kedyTxt(v.den, v.dnes, v.od);
    await Promise.all(ludia.flatMap(k => (k.subs || []).map(async s => {
      const payload = JSON.stringify({
        title: ('⚡ Súrne ' + kedy + ' · ' + v.job.city).slice(0, 80),
        body: [v.job.title, v.job.pay ? MZDA.kratko(v.job.pay) : '', k.vzd < 1 ? '' : '≈ ' + Math.round(k.vzd) + ' km'].filter(Boolean).join(' · ').slice(0, 160),
        url: '/app.html?job=' + v.job.id, tag: 'surne-' + id
      });
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload,
          { TTL: 6 * 3600, urgency: 'high', timeout: 8000 });
        push++;
      } catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) mrtve.push(s.endpoint); }
    })));
    if (mrtve.length) { try { await rpc('jobsy_push_mrtve', { p_token: tajne, p_endpoints: mrtve }); } catch (e) {} }
  }

  /* 2) e-mail */
  const kluc = (process.env.RESEND_API_KEY || '').replace(/\s+/g, '');
  let maily = 0;
  const chyby = [];
  if (kluc) {
    try {
      const r = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + kluc, 'Content-Type': 'application/json', 'Idempotency-Key': 'surne-' + id },
        body: JSON.stringify(ludia.map(k => email(v, k)))
      });
      if (!r.ok) throw new Error('Resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
      maily = ludia.length;
    } catch (e) { chyby.push(e.message); }
  }

  try { await rpc('jobsy_surne_hotovo', { p_token: tajne, p_id: id, p_ludia: ludia.map(k => k.id) }); }
  catch (e) { chyby.push(e.message); }
  return json(res, 200, { oslovenych: ludia.length, push, maily, chyby: chyby.length });
};
module.exports.vyber = vyber;
module.exports.email = email;
