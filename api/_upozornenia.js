/* E-mailové upozornenia: nová prihláška (firme), nová správa, ranná pripomienka čakajúcich prihlášok.
   Komu a či vôbec, rozhoduje databáza (jobsy_email_ciel / jobsy_email_pripomienky) — tu sa len skladá
   a posiela e-mail cez Resend. Každý e-mail má odkaz na vypnutie (/api/odhlasit?e=…). */
const { SB, KEY, WEB, esc } = require('./_spolocne');

async function rpc(fn, body) {
  const r = await fetch(SB + '/rest/v1/rpc/' + fn, {
    method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const t = await r.text();
  if (!r.ok) throw new Error(fn + ' ' + r.status + ' ' + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}

const pl = (n, a, b, c) => n === 1 ? a : n >= 2 && n <= 4 ? b : c;
const krstne = m => String(m || '').trim().split(/\s+/)[0];
const datum = d => new Date(d).toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric', timeZone: 'Europe/Bratislava' });

function obal({ nadpis, stitok, telo, tlacidlo, odkaz, preco, tok }) {
  const odhl = WEB + '/api/odhlasit?e=' + tok;
  return {
    odhl,
    html: `<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light"><title>${esc(nadpis)}</title></head>
<body style="margin:0;padding:0;background:#0B0A14">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0B0A14" style="background:#0B0A14">
<tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:Arial,Helvetica,sans-serif">
<tr><td style="padding:0 4px 18px;color:#FFFFFF;font-size:22px;font-weight:800;letter-spacing:-.5px">jobsy<span style="color:#FFD24A">.</span>sk</td></tr>
<tr><td bgcolor="#15131F" style="background:#15131F;border:1px solid #2A2640;border-radius:18px;padding:24px 22px">
  <div style="color:#A9A6BD;font-size:12px;letter-spacing:1.5px;text-transform:uppercase">${esc(stitok)}</div>
  <h1 style="margin:8px 0 10px;color:#FFFFFF;font-size:21px;line-height:1.35">${esc(nadpis)}</h1>
  ${telo}
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td bgcolor="#FFD24A" style="border-radius:100px">
    <a href="${odkaz}" style="display:inline-block;padding:13px 24px;color:#0A0A14;font-size:15px;font-weight:700;text-decoration:none">${esc(tlacidlo)}</a>
  </td></tr></table>
</td></tr>
<tr><td style="padding:18px 6px;color:#7D7A92;font-size:12px;line-height:1.6">
  ${esc(preco)}<br>
  <a href="${odhl}" style="color:#A9A6BD">Vypnúť e-mailové upozornenia</a> · <a href="mailto:info@jobsy.sk" style="color:#A9A6BD">info@jobsy.sk</a>
</td></tr>
</table></td></tr></table></body></html>`
  };
}

function sprava(c) {
  const subject = 'Nová správa od ' + c.od_meno;
  const odkaz = WEB + '/app.html?tab=chat';
  const meno = krstne(c.meno);
  const o = obal({
    nadpis: (meno ? meno + ', m' : 'M') + 'áš novú správu od ' + c.od_meno, stitok: 'Správy', tok: c.tok, odkaz,
    tlacidlo: 'Odpovedať',
    telo: `<div style="color:#E6E4F2;font-size:15px;line-height:1.55;white-space:pre-line;border-left:3px solid #7B5CFF;padding:4px 0 4px 12px">${esc(c.text || '')}</div>`,
    preco: 'Upozornenie ti posielame, lebo ti na Jobsy.sk prišla správa. Od toho istého človeka najviac jedno za 2 hodiny.'
  });
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [c.email], reply_to: 'info@jobsy.sk', subject, html: o.html,
    text: `Nová správa od ${c.od_meno}:\n\n${c.text || ''}\n\nOdpovedať: ${odkaz}\n\nVypnúť e-mailové upozornenia: ${o.odhl}\n`,
    headers: { 'List-Unsubscribe': `<${o.odhl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
  };
}

function prihlaska(c) {
  const ine = Math.max(0, (+c.cakaju || 0) - 1);
  const subject = 'Nová prihláška: ' + c.nazov;
  const odkaz = WEB + '/app.html?tab=jobs';
  const o = obal({
    nadpis: c.od_meno + ' sa prihlásil(a) na ' + c.nazov, stitok: 'Nová prihláška', tok: c.tok, odkaz,
    tlacidlo: 'Pozrieť prihlášku',
    telo: `<div style="color:#E6E4F2;font-size:15px;line-height:1.55">Odpovedzte, prosím, do 7 dní — uchádzačom to na Jobsy garantujeme. Bez odpovede sa prihláška uzavrie a zaráta sa do vašej štatistiky odpovedí.</div>
      ${ine ? `<div style="color:#FFD24A;font-size:14px;margin-top:10px">Na odpoveď čaká ešte ${ine} ${pl(ine, 'ďalšia prihláška', 'ďalšie prihlášky', 'ďalších prihlášok')}.</div>` : ''}`,
    preco: 'Upozornenie posielame, keď sa niekto prihlási na vašu ponuku — najviac jedno za hodinu.'
  });
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [c.email], reply_to: 'info@jobsy.sk', subject, html: o.html,
    text: `${c.od_meno} sa prihlásil(a) na ${c.nazov}.\nOdpovedzte, prosím, do 7 dní.${ine ? `\nNa odpoveď čaká ešte ${ine} ${pl(ine, 'ďalšia prihláška', 'ďalšie prihlášky', 'ďalších prihlášok')}.` : ''}\n\nPozrieť: ${odkaz}\n\nVypnúť e-mailové upozornenia: ${o.odhl}\n`,
    headers: { 'List-Unsubscribe': `<${o.odhl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
  };
}

function pripomienka(c) {
  const n = +c.pocet || 0;
  const subject = n + ' ' + pl(n, 'prihláška čaká', 'prihlášky čakajú', 'prihlášok čaká') + ' na odpoveď';
  const odkaz = WEB + '/app.html?tab=jobs';
  const riadky = (c.zoznam || []).map(x => `<tr><td style="padding:10px 0;border-top:1px solid #2A2640;color:#FFFFFF;font-size:15px">
      ${esc(x.kto)} <span style="color:#A9A6BD">· ${esc(x.pozicia)}</span>
      <div style="color:#FFD24A;font-size:13px;margin-top:2px">odpovedať do ${esc(datum(x.lehota))}</div></td></tr>`).join('');
  const o = obal({
    nadpis: subject, stitok: 'Pripomienka', tok: c.tok, odkaz, tlacidlo: 'Odpovedať uchádzačom',
    telo: `<div style="color:#E6E4F2;font-size:15px;line-height:1.55;margin-bottom:8px">Najbližšia lehota je ${esc(datum(c.lehota))}. Po nej sa prihláška uzavrie ako „bez odpovede“ a zaráta sa do štatistiky, ktorú vidia uchádzači.</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${riadky}</table>`,
    preco: 'Pripomienku posielame najviac raz denne, len keď prihlášky čakajú 3 a viac dní.'
  });
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [c.email], reply_to: 'info@jobsy.sk', subject, html: o.html,
    text: `${subject}. Najbližšia lehota: ${datum(c.lehota)}.\n\n` + (c.zoznam || []).map(x => `${x.kto} · ${x.pozicia} — do ${datum(x.lehota)}`).join('\n') +
      `\n\nOdpovedať: ${odkaz}\n\nVypnúť e-mailové upozornenia: ${o.odhl}\n`,
    headers: { 'List-Unsubscribe': `<${o.odhl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
  };
}

const kluc = () => (process.env.RESEND_API_KEY || '').replace(/\s+/g, '');

async function posli(mail, idem) {
  const k = kluc();
  if (!k) return false;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + k, 'Content-Type': 'application/json', 'Idempotency-Key': idem },
    body: JSON.stringify(mail)
  });
  if (!r.ok) throw new Error('Resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return true;
}

/* po udalosti (volá /api/push): typ 'msg' | 'prihlaska' */
async function poUdalosti(tajne, od, typ, id) {
  const c = await rpc('jobsy_email_ciel', { p_token: tajne, p_od: od, p_typ: typ, p_id: id });
  if (!c || !c.email) return false;
  return posli(typ === 'msg' ? sprava(c) : prihlaska(c), 'upoz-' + typ + '-' + id);
}

/* ráno (volá /api/straz): firmy s čakajúcimi prihláškami */
async function rannePripomienky(tajne, nanecisto) {
  const l = await rpc('jobsy_email_pripomienky', { p_token: tajne });
  const zoz = Array.isArray(l) ? l : [];
  if (nanecisto) return { firiem: zoz.length };
  if (!zoz.length || !kluc()) return { firiem: zoz.length, odoslane: 0 };
  const den = new Date().toISOString().slice(0, 10);
  const r = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + kluc(), 'Content-Type': 'application/json', 'Idempotency-Key': 'pripomienky-' + den },
    body: JSON.stringify(zoz.slice(0, 100).map(pripomienka))
  });
  if (!r.ok) throw new Error('Resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
  await rpc('jobsy_email_pripomienky_hotovo', { p_token: tajne, p_komu: zoz.slice(0, 100).map(c => c.id) });
  return { firiem: zoz.length, odoslane: Math.min(100, zoz.length) };
}

/* ukážka pre admina: všetky tri e-maily s vymyslenými údajmi, len na jeho vlastnú adresu */
async function ukazka(email) {
  const tok = '00000000-0000-4000-8000-000000000000';
  const zajtra = new Date(Date.now() + 864e5).toISOString(), pozajtra = new Date(Date.now() + 2 * 864e5).toISOString();
  const maily = [
    prihlaska({ email, tok, od_meno: 'Ján Novák (ukážka)', nazov: 'Barista — víkendy', cakaju: 3 }),
    sprava({ email, tok, meno: 'Admin', od_meno: 'Kávové Vlny (ukážka)', text: 'Dobrý deň, vaša prihláška na „Barista — víkendy“ bola prijatá. Kedy viete nastúpiť?' }),
    pripomienka({ email, tok, pocet: 2, lehota: zajtra, zoznam: [{ kto: 'Anonymný uchádzač', pozicia: 'Barista — víkendy', lehota: zajtra },
      { kto: 'Eva Malá', pozicia: 'Skladník', lehota: pozajtra }] })
  ].map(m => Object.assign(m, { subject: '[Ukážka] ' + m.subject }));
  const k = kluc();
  if (!k) throw new Error('chýba RESEND_API_KEY');
  const r = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + k, 'Content-Type': 'application/json',
      'Idempotency-Key': 'ukazka-' + email + '-' + new Date().toISOString().slice(0, 16) },
    body: JSON.stringify(maily)
  });
  if (!r.ok) throw new Error('Resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return maily.length;
}

module.exports = { poUdalosti, rannePripomienky, ukazka, sprava, prihlaska, pripomienka };
