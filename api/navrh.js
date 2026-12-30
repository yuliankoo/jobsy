/* Ponuka od firmy bez registrácie (pre-firmy.html).
   POST (JSON z webu)        — uloží návrh a pošle firme potvrdzovací e-mail
   GET  ?potvrd=…            — stránka s tlačidlom „Potvrdiť“
   POST ?potvrd=…            — potvrdí návrh; pri prvom potvrdení príde upozornenie na info@jobsy.sk
   POST {akcia:'oznam', id}  — admin po zverejnení: pošle firme e-mail s odkazom na ponuku
                              (hlavička Authorization: Bearer <prihlásenie admina>; práva overí databáza)
   POST {akcia:'nova', id}   — firma s účtom po uložení ponuky: e-mail na info@jobsy.sk (raz ku každej ponuke)
   POST {akcia:'rozhodnutie', id} — admin po kontrole: e-mail firme, či je ponuka na webe alebo čo treba upraviť
   Potrebuje CRON_SECRET a RESEND_API_KEY vo Verceli. */
const { WEB, esc, odkaz } = require('./_spolocne');
const MZDA = require('./_mzda');
const E = require('./_email');
const S = require('./_stranka');

const CATS = ['Administratíva', 'Gastro', 'IT', 'Predaj', 'Sklad', 'Eventy', 'Doprava a logistika', 'Financie a účtovníctvo',
  'Marketing', 'Stavebníctvo', 'Výroba', 'Zdravotníctvo', 'Vzdelávanie', 'Zákaznícka podpora', 'Remeslá a služby', 'Iné'];
const CITIES = ['Bratislava', 'Trnava', 'Trenčín', 'Nitra', 'Žilina', 'B. Bystrica', 'Prešov', 'Košice', 'Iné mesto', 'Remote'];
const TYPY = ['plný úväzok', 'skrátený úväzok', 'brigáda', 'stáž', 'sezónna práca', 'na živnosť'];
const JED = ['mes', 'h', 'den', 'jedn'];
const ADMIN = 'info@jobsy.sk';

const txt = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
const blok = (v, max) => String(v == null ? '' : v).replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);

function over(b) {
  const chyby = [];
  const d = {
    firma: txt(b.firma, 80), ico: txt(b.ico, 12).replace(/\s/g, ''), kontakt: txt(b.kontakt, 80), email: txt(b.email, 200).toLowerCase(),
    telefon: txt(b.telefon, 30), title: txt(b.title, 100), cat: CATS.includes(b.cat) ? b.cat : 'Iné',
    city: CITIES.includes(b.city) ? b.city : 'Iné mesto', type: TYPY.includes(b.type) ? b.type : 'plný úväzok',
    when_txt: txt(b.when_txt, 120), descr: blok(b.descr, 4000), pytat: b.pytat === true
  };
  if (d.city === 'Iné mesto' && txt(b.city_ine, 40)) d.city = txt(b.city_ine, 40);
  if (d.firma.length < 2) chyby.push('firma');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(d.email)) chyby.push('email');
  if (d.ico && !/^\d{6,8}$/.test(d.ico)) chyby.push('ico');
  if (d.title.length < 3) chyby.push('title');
  if (d.descr.length < 20) chyby.push('descr');
  const od = MZDA.cislo(String(b.od || '')), doV = b.do ? MZDA.cislo(String(b.do)) : null, j = JED.includes(b.jed) ? b.jed : 'mes';
  if (!od || od > 99999 || (b.do && (!doV || doV <= od || doV > 99999))) chyby.push('pay');
  else {
    d.pay = MZDA.zloz({ od, do: doV, j, dop: txt(b.dop, 14).replace(/[\d€]/g, '').trim() });
    if (d.pay.length > 40) chyby.push('pay');
  }
  if (!b.suhlas) chyby.push('suhlas');
  return { d, chyby };
}

function potvrdzovaci(d, token) {
  const url = WEB + '/api/navrh?potvrd=' + token;
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [d.email], reply_to: ADMIN, subject: 'Potvrďte ponuku „' + d.title + '“ na Jobsy.sk',
    html: E.obal({
      stitok: 'Ponuka na Jobsy.sk', nadpis: 'Potvrďte, prosím, svoj e-mail', pod: d.title + ' · ' + d.firma,
      telo: E.odsek('Ďakujeme za ponuku. Po potvrdení ju skontrolujeme a zverejníme — o zverejnení vám dáme vedieť e-mailom. Zverejnenie je zadarmo.') +
        E.zlte('Ak ste ponuku neposielali, tento e-mail ignorujte.'),
      tlacidlo: 'Potvrdiť ponuku', odkaz: url,
      preco: 'Tento e-mail prišiel, lebo niekto zadal túto adresu vo formulári pre firmy na Jobsy.sk.', pata: []
    }),
    text: `Potvrďte, prosím, svoj e-mail\n${d.title} · ${d.firma}\n\nPo potvrdení ponuku skontrolujeme a zverejníme. Zverejnenie je zadarmo.\n\nPotvrdiť: ${url}\n`
  };
}

function preAdmina(x) {
  const r = [['Firma', x.firma], ['IČO', x.ico], ['Kontakt', x.kontakt], ['E-mail', x.email], ['Telefón', x.telefon],
    ['Pozícia', x.title], ['Kategória', x.cat], ['Mesto', x.city], ['Typ', x.type], [/živnos/i.test(x.type || '') ? 'Odmena na faktúru' : 'Hrubá mzda', x.pay], ['Pracovný čas', x.when_txt]]
    .filter(z => z[1]).map(z => `<tr><td style="color:${E.FARBA.tlmena};padding:3px 12px 3px 0;font-size:14px;vertical-align:top">${esc(z[0])}</td>` +
      `<td style="color:${E.FARBA.text};padding:3px 0;font-size:14px">${esc(z[1])}</td></tr>`).join('');
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [ADMIN], reply_to: x.email, subject: 'Nová ponuka od firmy: ' + x.title + ' · ' + x.firma,
    html: E.obal({
      stitok: 'Návrh ponuky · potvrdený e-mail', stitokZlty: true, nadpis: x.title, pod: x.firma,
      telo: `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:8px">${r}</table>` + E.citat(x.descr),
      tlacidlo: 'Otvoriť v administrácii', odkaz: WEB + '/app.html?tab=tools',
      preco: 'Firma potvrdila e-mail. Ponuku skontroluj a zverejni v administrácii (Nástroje → Návrhy ponúk). Na tento e-mail môžeš rovno odpovedať firme.', pata: []
    }),
    text: `Nová ponuka od firmy (potvrdený e-mail)\n\n${x.title} · ${x.firma}\n${x.email}${x.telefon ? ' · ' + x.telefon : ''}\n\n${x.descr}\n\n${WEB}/app.html?tab=tools\n`
  };
}

function zverejnena(x) {
  const url = WEB + odkaz({ id: x.job_id, title: x.title });
  const plagat = WEB + '/plagat.html?id=' + x.job_id;
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [x.email], reply_to: ADMIN, subject: 'Vaša ponuka je zverejnená: ' + x.title,
    html: E.obal({
      stitok: 'Ponuka na Jobsy.sk', nadpis: 'Vaša ponuka je zverejnená', pod: x.title + ' · ' + x.firma,
      telo: E.odsek('Ponuku už vidia uchádzači na Jobsy.sk a nájde ju aj Google. Prihlášky vám prepošleme e-mailom. ' +
        'Ak chcete uchádzačov spravovať sami — vidieť ich profily, odpovedať a písať si s nimi — vytvorte si bezplatný firemný účet a napíšte nám, ponuku vám naň presunieme.'),
      tlacidlo: 'Pozrieť ponuku', odkaz: url, druhy: ['Vytlačiť plagát s QR kódom →', plagat],
      preco: 'Tento e-mail prišiel, lebo ste na Jobsy.sk poslali ponuku cez formulár pre firmy.', pata: [['Vytvoriť firemný účet', WEB + '/app.html?lang=sk&ucet=firma']]
    }),
    text: `Vaša ponuka je zverejnená\n${x.title} · ${x.firma}\n\n${url}\n\nPlagát na vytlačenie: ${plagat}\n\nPrihlášky vám prepošleme e-mailom. Firemný účet: ${WEB}/app.html?lang=sk&ucet=firma\n`
  };
}

/* podozrivý text v ponuke (jobs.flags) — čo si má správca všimnúť */
const ZNACKY = { platba: 'platba od uchádzača', chat: 'presun na WhatsApp alebo Telegram', investicie: 'kryptomeny a investície', udaje: 'doklady alebo číslo účtu', sluby: 'sľuby ľahkých peňazí' };
function novaPonuka(x) {
  const caka = x.stav === 'caka', zn = (x.flags || []).map(f => ZNACKY[f] || f);
  const r = [['Firma', x.firma], ['IČO', x.ico ? x.ico + (x.overena ? ' (overené)' : ' (neoverené)') : 'neuvedené'], ['E-mail', x.email], ['Kategória', x.cat], ['Mesto', x.city], ['Typ', x.type],
    [/živnos/i.test(x.type || '') ? 'Odmena na faktúru' : 'Hrubá mzda', x.pay], ['Pozor na', zn.join(', ')]]
    .filter(z => z[1]).map(z => `<tr><td style="color:${E.FARBA.tlmena};padding:3px 12px 3px 0;font-size:14px;vertical-align:top">${esc(z[0])}</td>` +
      `<td style="color:${E.FARBA.text};padding:3px 0;font-size:14px">${esc(z[1])}</td></tr>`).join('');
  const url = caka ? WEB + '/app.html?tab=jobs&kontrola=' + x.id : WEB + odkaz({ id: x.id, title: x.title });
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [ADMIN], reply_to: x.email, subject: (caka ? 'Čaká na kontrolu: ' : 'Nová ponuka na webe: ') + x.title + ' · ' + x.firma,
    html: E.obal({
      stitok: caka ? 'Čaká na tvoju kontrolu' : 'Nová ponuka na webe', stitokZlty: caka, nadpis: x.title, pod: x.firma,
      telo: `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:8px">${r}</table>` + E.citat(x.descr),
      tlacidlo: caka ? 'Skontrolovať ponuku' : 'Pozrieť ponuku', odkaz: url,
      preco: caka ? 'Kým ju nezverejníš, na webe ju nikto neuvidí. Na tento e-mail môžeš rovno odpovedať firme.' : 'Ponuka je na webe bez čakania, lebo firma je overená alebo už mala schválenú ponuku. Nemusíš robiť nič.', pata: []
    }),
    text: `${caka ? 'Čaká na kontrolu' : 'Nová ponuka na webe'}\n\n${x.title} · ${x.firma}\n${x.pay || ''} · ${x.city || ''} · ${x.type || ''}\n${x.email}${zn.length ? '\nPozor na: ' + zn.join(', ') : ''}\n\n${x.descr || ''}\n\n${url}\n`
  };
}

function rozhodnutie(x) {
  const ano = x.stav === 'ok', url = ano ? WEB + odkaz({ id: x.id, title: x.title }) : WEB + '/app.html?tab=jobs', plagat = WEB + '/plagat.html?id=' + x.id;
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [x.email], reply_to: ADMIN, subject: (ano ? 'Vaša ponuka je na webe: ' : 'Ponuku treba upraviť: ') + x.title,
    html: E.obal(Object.assign({
      stitok: 'Ponuka na Jobsy.sk', nadpis: ano ? 'Vaša ponuka je na webe' : 'Ponuku ešte treba upraviť', pod: x.title + ' · ' + x.firma,
      telo: ano ? E.odsek('Ponuku sme skontrolovali a uchádzači ju už vidia. Ďalšie ponuky pôjdu na web hneď.')
        : E.odsek('Ponuku sme zatiaľ nezverejnili. Prosíme vás o úpravu:') + E.citat(x.dovod) + E.odsek('Keď ju v Moje ponuky upravíte a uložíte, skontrolujeme ju znova.'),
      tlacidlo: ano ? 'Pozrieť ponuku' : 'Upraviť ponuku', odkaz: url,
      preco: 'Tento e-mail prišiel, lebo ste na Jobsy.sk pridali ponuku práce. Otázky nám pošlite odpoveďou na tento e-mail.', pata: []
    }, ano ? { druhy: ['Vytlačiť plagát s QR kódom →', plagat] } : {})),
    text: ano ? `Vaša ponuka je na webe\n${x.title} · ${x.firma}\n\n${url}\n\nPlagát na vytlačenie: ${plagat}\nĎalšie ponuky pôjdu na web hneď.\n`
      : `Ponuku ešte treba upraviť\n${x.title} · ${x.firma}\n\n${x.dovod}\n\nKeď ju v Moje ponuky upravíte a uložíte, skontrolujeme ju znova: ${url}\n`
  };
}

async function novy(req, res) {
  if (!S.zDobrehoWebu(req)) return S.json(res, 403, { error: 'zakázané' });
  const b = await S.telo(req);
  if (b.hp || (typeof b.t === 'number' && b.t < 3000)) return S.json(res, 200, { ok: true });
  const { d, chyby } = over(b);
  if (chyby.length) return S.json(res, 400, { ok: false, chyby });
  const tok = S.tajne();
  if (tok.length < 32) return S.json(res, 503, { error: 'server' });
  let r;
  try { r = await S.rpc('jobsy_navrh_novy', { p_token: tok, p: d }); }
  catch (e) { return S.json(res, 502, { ok: false, error: 'databaza' }); }
  if (!r || r.stav === 'zly_email') return S.json(res, 400, { ok: false, chyby: ['email'] });
  if (r.stav === 'limit') return S.json(res, 429, { ok: false, error: 'limit' });
  try { await S.posli(potvrdzovaci(d, r.token)); }
  catch (e) { return S.json(res, 502, { ok: false, error: 'email' }); }
  return S.json(res, 200, { ok: true });
}

async function potvrd(req, res, t) {
  if (req.method !== 'POST') {
    return S.html(res, 200, 'Potvrdiť ponuku', `<h1>Potvrdiť ponuku na Jobsy.sk?</h1>
      <p>Po potvrdení ponuku skontrolujeme a zverejníme. O zverejnení vám dáme vedieť e-mailom.</p>
      <form method="post" action="/api/navrh?potvrd=${t}"><button type="submit">Potvrdiť ponuku</button></form>`);
  }
  let r;
  try { r = await S.rpc('jobsy_navrh_potvrd', { p_token: S.tajne(), p_t: t }); }
  catch (e) { return S.html(res, 503, 'Nepodarilo sa to', `<h1>Nepodarilo sa to</h1><p>Skúste to o chvíľu znova alebo nám napíšte na info@jobsy.sk.</p>`); }
  if (!r || !r.ok) return S.html(res, 404, 'Odkaz už neplatí', `<h1>Odkaz už neplatí</h1><p>Nepotvrdené návrhy po 14 dňoch mažeme. Ponuku môžete poslať znova.</p><a class="b" href="${WEB}/pre-firmy.html">Poslať ponuku</a>`);
  if (r.nove) { try { await S.posli(preAdmina(r)); } catch (e) { /* návrh je uložený, admin ho uvidí v administrácii */ } }
  const hotovo = r.stav === 'zverejneny';
  return S.html(res, 200, 'Ďakujeme', `<div class="ok" aria-hidden="true">✓</div>
    <h1>${hotovo ? 'Ponuka už je zverejnená' : 'Ďakujeme, ponuka je potvrdená'}</h1>
    <p><b>${esc(r.title)}</b> · ${esc(r.firma)}</p>
    <p>${hotovo ? 'Nájdete ju medzi ponukami na Jobsy.sk.' : 'Skontrolujeme ju a zverejníme. Keď bude na webe, pošleme vám e-mail s odkazom.'}</p>
    <a class="b" href="${WEB}/ponuky.html">Pozrieť ponuky</a><a class="s" href="${WEB}/pre-firmy.html">Pridať ďalšiu ponuku →</a>`);
}

async function oznam(req, res, b, fn = 'jobsy_navrh_oznam', mail = zverejnena) {
  const auth = String(req.headers.authorization || '');
  const jwt = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!jwt || jwt.split('.').length !== 3) return S.json(res, 401, { error: 'prihlás sa' });
  const id = parseInt(b.id, 10);
  if (!id) return S.json(res, 400, { error: 'id' });
  let x;
  try { x = await S.rpc(fn, { p_id: id }, jwt); }
  catch (e) { return S.json(res, e.status === 401 || e.status === 403 ? 403 : 502, { error: 'databaza' }); }
  if (!x || !x.ok) return S.json(res, 200, { ok: false, dovod: 'uz-oznamene-alebo-nezverejnene' });
  try { await S.posli(mail(x)); }
  catch (e) { return S.json(res, 502, { ok: false, error: 'email' }); }
  return S.json(res, 200, { ok: true });
}

module.exports = async (req, res) => {
  const q = req.query || {};
  if (q.potvrd != null) {
    const t = String(q.potvrd);
    if (!S.UUID.test(t)) return S.html(res, 400, 'Neplatný odkaz', '<h1>Odkaz nie je platný</h1><p>Skontrolujte, či ste skopírovali celý odkaz z e-mailu.</p>');
    return potvrd(req, res, t);
  }
  if (req.method !== 'POST') return S.json(res, 405, { error: 'len POST' });
  const b = await S.telo(req);
  if (b && b.akcia === 'oznam') return oznam(req, res, b);
  if (b && b.akcia === 'nova') return oznam(req, res, b, 'jobsy_ponuka_nova', novaPonuka);
  if (b && b.akcia === 'rozhodnutie') return oznam(req, res, b, 'jobsy_ponuka_firme', rozhodnutie);
  req.body = b;
  return novy(req, res);
};
module.exports.over = over;
module.exports.novaPonuka = novaPonuka;
module.exports.rozhodnutie = rozhodnutie;
