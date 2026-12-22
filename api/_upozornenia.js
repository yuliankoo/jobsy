/* E-mailové upozornenia: nová prihláška (firme), nová správa, ranná pripomienka čakajúcich prihlášok.
   Komu a či vôbec, rozhoduje databáza (jobsy_email_ciel / jobsy_email_pripomienky) — tu sa len skladá
   a posiela e-mail cez Resend. Každý e-mail má odkaz na vypnutie (/api/odhlasit?e=…). */
const { SB, KEY, WEB, esc } = require('./_spolocne');
const E = require('./_email');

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
  return { odhl, html: E.obal({ stitok, nadpis, telo, tlacidlo, odkaz, preco, pata: [['Vypnúť e-mailové upozornenia', odhl]] }) };
}

function sprava(c) {
  const subject = 'Nová správa od ' + c.od_meno;
  const odkaz = WEB + '/app.html?tab=chat';
  const meno = krstne(c.meno);
  const o = obal({
    nadpis: (meno ? meno + ', m' : 'M') + 'áš novú správu od ' + c.od_meno, stitok: 'Správy', tok: c.tok, odkaz,
    tlacidlo: 'Odpovedať',
    telo: E.citat(c.text || ''),
    preco: 'Upozornenie ti posielame, lebo ti na Jobsy.sk prišla správa. Od toho istého človeka najviac jedno za 2 hodiny.'
  });
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [c.email], reply_to: 'info@jobsy.sk', subject, html: o.html,
    text: `Nová správa od ${c.od_meno}:\n\n${c.text || ''}\n\nOdpovedať: ${odkaz}\n\nVypnúť e-mailové upozornenia: ${o.odhl}\n`,
    headers: E.odhlasenie(o.odhl)
  };
}

function prihlaska(c) {
  const ine = Math.max(0, (+c.cakaju || 0) - 1);
  const subject = 'Nová prihláška: ' + c.nazov;
  const odkaz = WEB + '/app.html?tab=jobs';
  const o = obal({
    nadpis: c.od_meno + ' sa prihlásil(a) na ' + c.nazov, stitok: 'Nová prihláška', tok: c.tok, odkaz,
    tlacidlo: 'Pozrieť prihlášku',
    telo: E.odsek('Odpovedzte, prosím, do 7 dní — uchádzačom to na Jobsy garantujeme. Bez odpovede sa prihláška uzavrie a zaráta sa do vašej štatistiky odpovedí.') +
      (ine ? E.zlte(`Na odpoveď čaká ešte ${ine} ${pl(ine, 'ďalšia prihláška', 'ďalšie prihlášky', 'ďalších prihlášok')}.`) : ''),
    preco: 'Upozornenie posielame, keď sa niekto prihlási na vašu ponuku — najviac jedno za hodinu.'
  });
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [c.email], reply_to: 'info@jobsy.sk', subject, html: o.html,
    text: `${c.od_meno} sa prihlásil(a) na ${c.nazov}.\nOdpovedzte, prosím, do 7 dní.${ine ? `\nNa odpoveď čaká ešte ${ine} ${pl(ine, 'ďalšia prihláška', 'ďalšie prihlášky', 'ďalších prihlášok')}.` : ''}\n\nPozrieť: ${odkaz}\n\nVypnúť e-mailové upozornenia: ${o.odhl}\n`,
    headers: E.odhlasenie(o.odhl)
  };
}

function pripomienka(c) {
  const n = +c.pocet || 0;
  const subject = n + ' ' + pl(n, 'prihláška čaká', 'prihlášky čakajú', 'prihlášok čaká') + ' na odpoveď';
  const odkaz = WEB + '/app.html?tab=jobs';
  const riadky = (c.zoznam || []).map(x => E.ponuka({ nazov: x.kto, info: x.pozicia, mzda: 'odpovedať do ' + datum(x.lehota) })).join('');
  const o = obal({
    nadpis: subject, stitok: 'Pripomienka', tok: c.tok, odkaz, tlacidlo: 'Odpovedať uchádzačom',
    telo: E.odsek(`Najbližšia lehota je ${esc(datum(c.lehota))} — po nej sa prihláška uzavrie ako „bez odpovede“ a zaráta sa do štatistiky, ktorú vidia uchádzači.`) +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px">${riadky}</table>`,
    preco: 'Pripomienku posielame najviac raz denne, len keď prihlášky čakajú 3 a viac dní.'
  });
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [c.email], reply_to: 'info@jobsy.sk', subject, html: o.html,
    text: `${subject}. Najbližšia lehota: ${datum(c.lehota)}\n\n` + (c.zoznam || []).map(x => `${x.kto} · ${x.pozicia} — do ${datum(x.lehota)}`).join('\n') +
      `\n\nOdpovedať: ${odkaz}\n\nVypnúť e-mailové upozornenia: ${o.odhl}\n`,
    headers: E.odhlasenie(o.odhl)
  };
}

/* „Je ponuka ešte aktuálna?“ — jeden e-mail firme so všetkými ponukami, ktoré 30 dní nepotvrdila.
   Tlačidlá vedú na /api/aktualna, tam sa odpoveď ešte potvrdí (skenery odkazov v pošte tak nič nezmenia). */
function aktualne(c) {
  const p = c.ponuky || [], n = p.length, u = (x, o) => `${WEB}/api/aktualna?t=${x.tok}&o=${o}`;
  const rokom = d => new Date(d).toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Europe/Bratislava' });
  const subject = n === 1 ? `Je ponuka „${p[0].title}“ ešte aktuálna?`
    : n <= 4 ? `Sú vaše ${n} ponuky na Jobsy ešte aktuálne?` : `Je vašich ${n} ponúk na Jobsy ešte aktuálnych?`;
  const odhl = u(p[0], 'vypnut'), dni = c.dni || 30;
  const html = E.obal({
    stitok: 'Vaše ponuky', nadpis: subject,
    telo: E.odsek('Keď ponuku potvrdíte, uchádzači to pri nej uvidia. Ak je miesto už obsadené, stiahnite ju a nebudú vám písať zbytočne.') +
      p.map(x => `<div style="margin-top:18px;padding-top:16px;border-top:1px solid ${E.FARBA.okraj}">
    <a href="${WEB}/ponuka/${x.id}" style="color:${E.FARBA.biela};font-size:17px;font-weight:700;text-decoration:none;line-height:1.35">${esc(x.title)}</a>
    <div style="color:${E.FARBA.tlmena};font-size:14px;margin-top:4px">${esc([x.city, 'na webe od ' + rokom(x.od)].filter(Boolean).join(', '))}</div>
    ${E.dvojica(['Áno, platí', u(x, 'ano')], ['Stiahnuť z webu', u(x, 'nie')])}</div>`).join(''),
    preco: `Pýtame sa, lebo ste si to na Jobsy.sk zapli: vždy, keď ponuka ${dni} dní nebola potvrdená ani upravená. Ak neodpoviete, ozveme sa ešte raz po týždni. Sami ju z webu nestiahneme.`,
    pata: [['Vypnúť tieto otázky', odhl]]
  });
  const text = `${subject}\n\n` + p.map(x => `${x.title}${x.city ? ', ' + x.city : ''} (na webe od ${rokom(x.od)})\nÁno, platí: ${u(x, 'ano')}\nStiahnuť z webu: ${u(x, 'nie')}`).join('\n\n') +
    `\n\nAk neodpoviete, ponuku sami z webu nestiahneme.\nVypnúť tieto otázky: ${odhl}\n`;
  const m = { from: 'Jobsy.sk <info@jobsy.sk>', to: [c.email], reply_to: 'info@jobsy.sk', subject, html, text, headers: E.odhlasenie(odhl) };
  return m;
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

async function ranneAktualne(tajne, nanecisto) {
  const l = await rpc('jobsy_aktualne_davka', { p_token: tajne });
  const zoz = (Array.isArray(l) ? l : []).slice(0, 100);
  const ponuk = zoz.reduce((s, c) => s + c.ponuky.length, 0);
  if (nanecisto) return { firiem: zoz.length, ponuk, ukazka: zoz.slice(0, 10).map(c => ({ komu: c.email.replace(/^(.).*@/, '$1…@'), ponuky: c.ponuky.map(p => p.id) })) };
  if (!zoz.length || !kluc()) return { firiem: zoz.length, odoslane: 0 };
  const ids = zoz.flatMap(c => c.ponuky.map(p => p.id));
  const r = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + kluc(), 'Content-Type': 'application/json', 'Idempotency-Key': 'aktualne-' + new Date().toISOString().slice(0, 10) },
    body: JSON.stringify(zoz.map(aktualne))
  });
  if (!r.ok) throw new Error('Resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
  await rpc('jobsy_aktualne_hotovo', { p_token: tajne, p_ids: ids });
  return { firiem: zoz.length, ponuk, odoslane: zoz.length };
}

/* Pripomienka zmeny deň vopred: len tým, ktorí si ju v pláne zapli (upozornenie do telefónu a e-mail, ak ho majú zapnutý) */
const casSk = d => new Date(d).toLocaleTimeString('sk-SK', { hour: 'numeric', minute: '2-digit', timeZone: 'Europe/Bratislava' });
function zmenaZajtra(c) {
  const z = c.zmeny || [], n = z.length, riad = x => `${casSk(x.od)} – ${casSk(x.do)}, ${x.firma}`;
  const vyp = WEB + '/api/odhlasit?p=' + c.planTok, subject = n === 1 ? `Zajtra máš zmenu od ${casSk(z[0].od)}` : `Zajtra máš ${n} ${pl(n, 'zmenu', 'zmeny', 'zmien')}`;
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [c.email], reply_to: 'info@jobsy.sk', subject,
    html: E.obal({ stitok: 'Plán zmien', nadpis: subject, telo: z.map(x => E.odsek(esc(riad(x)))).join(''),
      tlacidlo: 'Otvoriť plán', odkaz: WEB + '/app.html?tab=penazenka',
      preco: 'Tento e-mail ti posielame, lebo máš v Peňaženke brigádnika zapnuté „Pripomenúť mi zmenu deň vopred“.', pata: [['Vypnúť pripomienky zmien', vyp]] }),
    text: `${subject}\n\n${z.map(riad).join('\n')}\n\nPlán: ${WEB}/app.html?tab=penazenka\nVypnúť pripomienky zmien: ${vyp}\n`, headers: E.odhlasenie(vyp)
  };
}
async function rannyPlan(tajne, nanecisto) {
  const l = await rpc('jobsy_plan_davka', { p_token: tajne }), zoz = Array.isArray(l) ? l : [];
  if (nanecisto) return { ludi: zoz.length, zmien: zoz.reduce((s, c) => s + c.zmeny.length, 0), emailov: zoz.filter(c => c.email).length };
  if (!zoz.length) return { ludi: 0 };
  let push = 0, maily = 0; const mrtve = [], priv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  if (priv) {
    const webpush = require('web-push');
    webpush.setVapidDetails('mailto:info@jobsy.sk', 'BDRQSx-tw9USQD3o5ktRWTFkx89wJ4W718N256pRZz85qlGH338xwlUgzO020n4hCsEiW9AeHD7PoftKsVyzFtw', priv);
    await Promise.all(zoz.flatMap(c => (c.subs || []).map(async s => {
      const z = c.zmeny[0];
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: 'Zajtra máš zmenu', body: `${casSk(z.od)} – ${casSk(z.do)}, ${z.firma}`.slice(0, 160), url: '/app.html?tab=penazenka', tag: 'plan-' + z.id }),
          { TTL: 12 * 3600, timeout: 8000 });
        push++;
      } catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) mrtve.push(s.endpoint); }
    })));
    if (mrtve.length) { try { await rpc('jobsy_push_mrtve', { p_token: tajne, p_endpoints: mrtve }); } catch (e) {} }
  }
  const em = zoz.filter(c => c.email);
  if (kluc()) for (let i = 0; i < em.length; i += 100) {
    const kus = em.slice(i, i + 100);
    const r = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + kluc(), 'Content-Type': 'application/json', 'Idempotency-Key': 'plan-' + new Date().toISOString().slice(0, 10) + '-' + i },
      body: JSON.stringify(kus.map(zmenaZajtra))
    });
    if (!r.ok) throw new Error('Resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
    maily += kus.length;
  }
  await rpc('jobsy_plan_hotovo', { p_token: tajne, p_ids: zoz.flatMap(c => c.zmeny.map(z => z.id)) });
  return { ludi: zoz.length, push, maily };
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
  ];
  maily.push(aktualne({ email, tok, ponuky: [{ id: 12, title: 'Barista — víkendy (ukážka)', city: 'Bratislava', od: new Date(Date.now() - 45 * 864e5).toISOString(), tok }], dni: 30 }));
  const STRAZ = require('./straz'), SURNE = require('./surne');
  const ted = new Date().toISOString();
  maily.push(STRAZ.email({ id: 0, token: tok, email, meno: 'Admin', cat: 'Gastro', city: 'Bratislava', km: 30, typ: '', q: '' }, [
    { id: 12, title: 'Barista — víkendy (ukážka)', company: 'Kávové Vlny', city: 'Bratislava', type: 'brigáda', pay: '7,50 € / h', created_at: ted },
    { id: 13, title: 'Čašník/čašníčka (ukážka)', company: 'Bistro Na rohu', city: 'Trnava', type: 'skrátený úväzok', pay: '1 100 € / mes', created_at: ted }]));
  maily.push(SURNE.email({ den: '2099-01-02', dnes: '2099-01-01', od: '7:00', ludi: 2, pozn: 'Pracovná obuv, zmena 8 hodín',
    job: { id: 16, title: 'Skladník — zmeny (ukážka)', city: 'Trnava', pay: '7 € / h', company: 'LogiGo' } }, { email, meno: 'Admin', tok, vzd: 12 }));
  maily.forEach(m => Object.assign(m, { subject: '[Ukážka] ' + m.subject }));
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

module.exports = { zmenaZajtra, rannyPlan, aktualne, ranneAktualne, poUdalosti, rannePripomienky, ukazka, sprava, prihlaska, pripomienka };
