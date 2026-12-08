/* Upozornenie po novej správe alebo prihláške: do telefónu / počítača (web push) a e-mailom.
   Volá ho prehliadač odosielateľa hneď po uložení: POST {typ:'msg'|'prihlaska', id}
   s hlavičkou Authorization: Bearer <prihlasovací token zo Supabase>.
   Komu poslať, zistí databáza (jobsy_push_ciel, jobsy_email_ciel) — overí, že udalosť naozaj spravil
   volajúci, a každú udalosť pustí len raz. Potrebuje CRON_SECRET, VAPID_PRIVATE_KEY a RESEND_API_KEY vo Verceli. */
const webpush = require('web-push');
const { SB, KEY } = require('./_spolocne');
const UPOZ = require('./_upozornenia');

const VAPID_PUBLIC = 'BDRQSx-tw9USQD3o5ktRWTFkx89wJ4W718N256pRZz85qlGH338xwlUgzO020n4hCsEiW9AeHD7PoftKsVyzFtw';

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
  if (!r.ok) throw new Error(fn + ' ' + r.status);
  return t ? JSON.parse(t) : null;
}

async function pushCast(priv, tajne, od, typ, id) {
  if (!priv) return { poslane: 0 };
  const c = await rpc('jobsy_push_ciel', { p_token: tajne, p_od: od, p_typ: typ, p_id: id });
  const subs = (c && c.subs) || [];
  if (!subs.length) return { poslane: 0 };
  webpush.setVapidDetails('mailto:info@jobsy.sk', VAPID_PUBLIC, priv);
  const payload = JSON.stringify({ title: String(c.title || 'Jobsy.sk').slice(0, 80), body: String(c.body || '').slice(0, 160),
    url: c.url || '/app.html', tag: c.tag || 'jobsy' });
  const mrtve = [];
  let poslane = 0;
  await Promise.all(subs.map(async s => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload,
        { TTL: 86400, urgency: 'high', timeout: 8000 });
      poslane++;
    } catch (e) {
      if (e && (e.statusCode === 404 || e.statusCode === 410)) mrtve.push(s.endpoint);
    }
  }));
  if (mrtve.length) { try { await rpc('jobsy_push_mrtve', { p_token: tajne, p_endpoints: mrtve }); } catch (e) {} }
  return { poslane, zmazane: mrtve.length };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'len POST' });
  const priv = (process.env.VAPID_PRIVATE_KEY || '').trim(), tajne = (process.env.CRON_SECRET || '').trim();
  if (tajne.length < 32) return json(res, 200, { poslane: 0, dovod: 'upozornenia nie sú nastavené' });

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
  const typ = b && b.typ, id = Number(b && b.id);
  /* ukážka e-mailov pre admina (Nástroje) — len na jeho vlastnú adresu */
  if (typ === 'ukazka') {
    try {
      const a = await fetch(SB + '/rest/v1/rpc/jobsy_is_admin', { method: 'POST',
        headers: { apikey: KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: '{}' });
      if (!a.ok || (await a.json()) !== true) return json(res, 403, { error: 'len pre admina' });
      if (!user.email) return json(res, 400, { error: 'účet nemá e-mail' });
      return json(res, 200, { ukazka: await UPOZ.ukazka(user.email), komu: user.email });
    } catch (e) { return json(res, 502, { error: String(e.message || e).slice(0, 200) }); }
  }
  if (!['msg', 'prihlaska'].includes(typ) || !Number.isSafeInteger(id) || id <= 0) return json(res, 400, { error: 'zlá požiadavka' });

  /* push a e-mail nezávisle — keď jedno zlyhá, druhé aj tak odíde */
  const [p, e] = await Promise.all([
    pushCast(priv, tajne, user.id, typ, id).catch(() => ({ poslane: 0, chyba: true })),
    UPOZ.poUdalosti(tajne, user.id, typ, id).catch(() => 'chyba')
  ]);
  return json(res, 200, { poslane: p.poslane || 0, zmazane: p.zmazane || 0, email: e === true ? 1 : 0, chyba: !!p.chyba || e === 'chyba' });
};
module.exports.VAPID_PUBLIC = VAPID_PUBLIC;
