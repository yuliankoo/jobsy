/* Strážca ponúk — raz denne pošle uchádzačom e-mail s novými ponukami podľa ich filtrov.
   Spúšťa ho Vercel Cron (vercel.json). Vercel posiela hlavičku Authorization: Bearer CRON_SECRET.
   Tá istá hodnota je v Supabase v tabuľke jobsy_tajne (k = 'straz'), inak databáza dávku nevydá.
   ?nanecisto=1 — nič neodošle ani neoznačí, len vráti, čo by sa poslalo.
   ?skuska=1    — pošle jeden ukážkový e-mail na info@jobsy.sk (alebo &komu=svanky11@gmail.com). */
const { SB, KEY, WEB, esc, odkaz } = require('./_spolocne');
const MZDA = require('./_mzda');
const { KS, vzd } = require('./_mesta');
const UPOZ = require('./_upozornenia');

const bez = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const pekne = { 'B. Bystrica': 'B. Bystrica' };

function sedi(a, j) {
  if (a.cat && j.cat !== a.cat) return false;
  if (a.typ && j.type !== a.typ) return false;
  if (a.city) {
    if (a.km > 0 && KS[a.city]) {
      const d = vzd(KS[a.city], KS[j.city]);
      if (d === null || d > a.km) return false;
    } else if (j.city !== a.city) return false;
  }
  if (a.q && bez([j.title, j.company, j.city, j.cat, j.descr].join(' ')).indexOf(bez(a.q)) < 0) return false;
  return new Date(j.created_at) > new Date(a.od);
}

function popis(a) {
  const c = [];
  if (a.cat) c.push(a.cat);
  if (a.city) c.push((pekne[a.city] || a.city) + (a.km > 0 ? ' + ' + a.km + ' km' : ''));
  if (a.typ) c.push(a.typ);
  if (a.q) c.push('„' + a.q + '“');
  return c.join(' · ') || 'všetky nové ponuky';
}

function odkazFiltra(a) {
  const p = new URLSearchParams();
  if (a.q) p.set('q', a.q);
  return WEB + '/ponuky.html' + (p.toString() ? '?' + p : '');
}

const pl = (n, a, b, c) => n === 1 ? a : n >= 2 && n <= 4 ? b : c;

function email(a, jobs) {
  const n = jobs.length, ukaz = jobs.slice(0, 10), zvysok = n - ukaz.length;
  const odhl = WEB + '/api/odhlasit?t=' + a.token;
  const meno = String(a.meno || '').trim().split(/\s+/)[0];
  const subject = n === 1 ? 'Nová ponuka: ' + jobs[0].title
    : n + ' ' + pl(n, 'nová ponuka', 'nové ponuky', 'nových ponúk') + ' · ' + popis(a);
  const riadky = ukaz.map(j => {
    const info = [j.company, j.city, j.type].filter(Boolean).join(' · ');
    const pay = j.pay ? MZDA.kratko(j.pay) : '';
    return `<tr><td style="padding:16px 0;border-top:1px solid #2A2640">
      <a href="${WEB + odkaz(j)}" style="color:#FFFFFF;font-size:17px;font-weight:700;text-decoration:none;line-height:1.35">${esc(j.title)}</a>
      <div style="color:#A9A6BD;font-size:14px;margin-top:4px">${esc(info)}</div>
      ${pay ? `<div style="color:#FFD24A;font-size:15px;font-weight:700;margin-top:6px">${esc(pay)}</div>` : ''}
    </td></tr>`;
  }).join('');
  const html = `<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#0B0A14">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0B0A14" style="background:#0B0A14">
<tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:Arial,Helvetica,sans-serif">
<tr><td style="padding:0 4px 18px;color:#FFFFFF;font-size:22px;font-weight:800;letter-spacing:-.5px">jobsy<span style="color:#FFD24A">.</span>sk</td></tr>
<tr><td bgcolor="#15131F" style="background:#15131F;border:1px solid #2A2640;border-radius:18px;padding:24px 22px">
  <div style="color:#A9A6BD;font-size:12px;letter-spacing:1.5px;text-transform:uppercase">Strážca ponúk</div>
  <h1 style="margin:8px 0 6px;color:#FFFFFF;font-size:22px;line-height:1.3">${meno ? esc(meno) + ', p' : 'P'}ribudl${n === 1 ? 'a' : n <= 4 ? 'i' : 'o'} ${n} ${pl(n, 'nová ponuka', 'nové ponuky', 'nových ponúk')}</h1>
  <div style="color:#A9A6BD;font-size:14px;margin-bottom:6px">${esc(popis(a))}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${riadky}</table>
  ${zvysok > 0 ? `<div style="color:#A9A6BD;font-size:14px;padding:6px 0 4px">a ${zvysok} ${pl(zvysok, 'ďalšia', 'ďalšie', 'ďalších')} na webe</div>` : ''}
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:18px"><tr><td bgcolor="#FFD24A" style="border-radius:100px">
    <a href="${odkazFiltra(a)}" style="display:inline-block;padding:13px 24px;color:#0A0A14;font-size:15px;font-weight:700;text-decoration:none">Pozrieť ponuky</a>
  </td></tr></table>
</td></tr>
<tr><td style="padding:18px 6px;color:#7D7A92;font-size:12px;line-height:1.6">
  Tento e-mail ti posielame, lebo si si na Jobsy.sk zapol strážcu ponúk „${esc(popis(a))}“. Prichádza najviac raz denne a len keď pribudne niečo nové.<br>
  <a href="${odhl}" style="color:#A9A6BD">Odhlásiť tohto strážcu</a> · <a href="${WEB}/app.html" style="color:#A9A6BD">Upraviť strážcov</a> · <a href="mailto:info@jobsy.sk" style="color:#A9A6BD">info@jobsy.sk</a>
</td></tr>
</table></td></tr></table></body></html>`;
  const text = `Strážca ponúk Jobsy.sk — ${popis(a)}\n\n` +
    ukaz.map(j => `${j.title}\n${[j.company, j.city, j.type].filter(Boolean).join(' · ')}${j.pay ? '\n' + MZDA.kratko(j.pay) : ''}\n${WEB + odkaz(j)}`).join('\n\n') +
    (zvysok > 0 ? `\n\na ${zvysok} ďalších: ${odkazFiltra(a)}` : '') +
    `\n\nOdhlásiť tohto strážcu: ${odhl}\nUpraviť strážcov: ${WEB}/app.html\n`;
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [a.email], reply_to: 'info@jobsy.sk', subject, html, text,
    headers: { 'List-Unsubscribe': `<${odhl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
  };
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

function json(res, kod, o) {
  res.statusCode = kod;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(o));
}

module.exports = async (req, res) => {
  const tajne = (process.env.CRON_SECRET || '').trim();
  if (tajne.length < 32 || (req.headers.authorization || '') !== 'Bearer ' + tajne) return json(res, 401, { error: 'zakázané' });
  const nanecisto = !!(req.query && req.query.nanecisto === '1');
  const kluc = (process.env.RESEND_API_KEY || '').replace(/\s+/g, '');
  if (!nanecisto && !kluc) return json(res, 503, { error: 'chýba RESEND_API_KEY' });

  /* ?skuska=1 — pošle ukážkový e-mail len na info@jobsy.sk (overenie Resend kľúča a domény) */
  if (req.query && req.query.skuska === '1') {
    try {
      const r = await fetch(SB + '/rest/v1/jobs?select=id,title,company_name,cat,city,type,pay,created_at&active=eq.true&order=created_at.desc&limit=3',
        { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } });
      const rows = (await r.json()).map(j => Object.assign({}, j, { company: j.company_name }));
      const SKUSKA_KOMU = ['info@jobsy.sk', 'svanky11@gmail.com'];
      const komu = SKUSKA_KOMU.includes(String(req.query.komu || '').toLowerCase()) ? String(req.query.komu).toLowerCase() : 'info@jobsy.sk';
      const m = email({ id: 0, token: '00000000-0000-4000-8000-000000000000', od: 0, email: komu, meno: 'Jobsy' }, rows);
      m.subject = '[Skúška] ' + m.subject;
      const s = await fetch('https://api.resend.com/emails', { method: 'POST',
        headers: { Authorization: 'Bearer ' + kluc, 'Content-Type': 'application/json' }, body: JSON.stringify(m) });
      const t = await s.text();
      return json(res, s.ok ? 200 : 502, { skuska: true, ok: s.ok, resend: t.slice(0, 300),
        kluc: { dlzka: kluc.length, zacina: kluc.slice(0, 3), bodky: /\.\.\.|…/.test(kluc) },
        vapid: (v => ({ dlzka: v.length, zacina: v.slice(0, 3) }))((process.env.VAPID_PRIVATE_KEY || '').trim()) });
    } catch (e) { return json(res, 502, { error: e.message }); }
  }

  let d;
  try { d = await rpc('jobsy_straz_davka', { p_token: tajne }); }
  catch (e) { return json(res, 502, { error: e.message }); }
  const alerts = (d && d.alerts) || [], jobs = (d && d.jobs) || [];

  const posli = [], bezNovych = [];
  for (const a of alerts) {
    const m = jobs.filter(j => sedi(a, j));
    if (m.length) posli.push({ a, mail: email(a, m), n: m.length });
    else bezNovych.push(a.id);
  }
  /* ranná pripomienka firmám, ktorým prihlášky čakajú na odpoveď (samostatne — strážcu to neovplyvní) */
  let pripomienky;
  try { pripomienky = await UPOZ.rannePripomienky(tajne, nanecisto); }
  catch (e) { pripomienky = { chyba: e.message.slice(0, 200) }; }

  if (nanecisto) {
    return json(res, 200, { nanecisto: true, pripomienky, strazcov: alerts.length, novychPonuk: jobs.length,
      emailov: posli.length, ukazka: posli.slice(0, 5).map(p => ({ komu: p.a.email.replace(/^(.).*@/, '$1…@'), predmet: p.mail.subject, ponuk: p.n })) });
  }

  const hotove = bezNovych.slice(), chyby = [];
  let odoslane = 0;
  for (let i = 0; i < posli.length; i += 100) {
    const kus = posli.slice(i, i + 100);
    try {
      const r = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + kluc, 'Content-Type': 'application/json',
          'Idempotency-Key': 'straz-' + new Date().toISOString().slice(0, 10) + '-' + kus.map(p => p.a.id).join('.').slice(0, 200) },
        body: JSON.stringify(kus.map(p => p.mail))
      });
      if (!r.ok) throw new Error('Resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
      kus.forEach(p => hotove.push(p.a.id));
      odoslane += kus.length;
    } catch (e) { chyby.push(e.message); }
  }
  try { if (hotove.length) await rpc('jobsy_straz_hotovo', { p_token: tajne, p_ids: hotove }); }
  catch (e) { chyby.push(e.message); }
  return json(res, chyby.length ? 207 : 200, { strazcov: alerts.length, novychPonuk: jobs.length, odoslane, bezNovych: bezNovych.length, chyby, pripomienky });
};
module.exports.sedi = sedi;
module.exports.email = email;
