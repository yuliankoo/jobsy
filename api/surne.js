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
const E = require('./_email');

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
  const html = E.obal({
    stitok: '⚡ Súrne · ' + kedy, stitokZlty: true,
    nadpis: `${meno ? meno + ', f' : 'F'}irma v okolí hľadá ${v.ludi === 1 ? 'človeka' : v.ludi + ' ľudí'}`,
    telo: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${E.ponuka({ nazov: j.title,
      info: [j.company, j.city + ' (' + dist + ')'].filter(Boolean).join(' · '), mzda: pay, pozn: v.pozn })}</table>`,
    tlacidlo: 'Mám čas — prihlásiť sa', odkaz: prihl, druhy: ['Celý inzerát', WEB + odkaz(j)],
    preco: 'Tento e-mail ti posielame, lebo máš na Jobsy.sk v profile zapnuté „Súrne zmeny v okolí“. Dostaneš najviac 2 za deň.',
    pata: [['Vypnúť súrne zmeny', odhl], ['Upraviť profil', WEB + '/app.html?tab=profil']]
  });
  const text = `Súrne ${kedy} — firma v okolí hľadá ${v.ludi === 1 ? 'človeka' : v.ludi + ' ľudí'}\n\n${j.title}\n` +
    `${[j.company, j.city + ' (' + dist + ')'].filter(Boolean).join(' · ')}${pay ? '\n' + pay : ''}${v.pozn ? '\n' + v.pozn : ''}\n\n` +
    `Mám čas — prihlásiť sa: ${prihl}\nCelý inzerát: ${WEB + odkaz(j)}\n\nVypnúť súrne zmeny: ${odhl}\n`;
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [k.email], reply_to: 'info@jobsy.sk', subject, html, text,
    headers: E.odhlasenie(odhl)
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
