/* Strážca ponúk bez registrácie — len e-mail.
   POST (JSON z webu)  — uloží odber a pošle potvrdzovací e-mail (double opt-in).
   GET  ?potvrd=…      — stránka s tlačidlom „Potvrdiť“ (skenery odkazov v e-mailoch tak nič nepotvrdia omylom)
   POST ?potvrd=…      — potvrdí odber
   GET  ?zrus=…        — stránka s tlačidlom „Odhlásiť“
   POST ?zrus=…        — zmaže odber (tlačidlo aj „one-click“ odhlásenie v Gmaile / Outlooku)
   Potrebuje CRON_SECRET (ten istý ako strážca) a RESEND_API_KEY vo Verceli. */
const { WEB, esc } = require('./_spolocne');
const E = require('./_email');
const S = require('./_stranka');

const CATS = ['Administratíva', 'Gastro', 'IT', 'Predaj', 'Sklad', 'Eventy', 'Doprava a logistika', 'Financie a účtovníctvo',
  'Marketing', 'Stavebníctvo', 'Výroba', 'Zdravotníctvo', 'Vzdelávanie', 'Zákaznícka podpora', 'Remeslá a služby', 'Iné'];
const CITIES = ['Bratislava', 'Trnava', 'Trenčín', 'Nitra', 'Žilina', 'B. Bystrica', 'Prešov', 'Košice', 'Remote'];
const TYPY = ['plný úväzok', 'skrátený úväzok', 'brigáda', 'stáž', 'sezónna práca', 'na živnosť'];

const T = {
  sk: {
    vsetky: 'všetky nové ponuky', plus: ' + okolie {n} km',
    mPred: 'Potvrď strážcu ponúk na Jobsy.sk', mStit: 'Strážca ponúk', mNad: 'Potvrď, že ti môžeme posielať nové ponuky',
    mTelo: 'Raz denne ti pošleme e-mail, keď pribudne ponuka podľa tvojho výberu. Ak si o to nežiadal(a), tento e-mail ignoruj — nič ti chodiť nebude.',
    mTl: 'Potvrdiť odber', mPreco: 'Tento e-mail prišiel, lebo niekto zadal túto adresu na Jobsy.sk do strážcu ponúk.',
    pNad: 'Potvrdiť strážcu ponúk?', pTxt: 'Raz denne ti pošleme e-mail, keď pribudne ponuka:', pTl: 'Potvrdiť',
    okNad: 'Hotovo, strážca je zapnutý', okTxt: 'Keď pribudne ponuka podľa tvojho výberu, pošleme ti e-mail — najviac raz denne.',
    okTl: 'Pozrieť ponuky', okReg: 'Chceš sa rovno prihlasovať? Vytvor si profil zadarmo',
    zlyNad: 'Odkaz už neplatí', zlyTxt: 'Odber mohol byť zrušený alebo uplynulo 7 dní od zadania. Strážcu si zapneš znova na webe.',
    zNad: 'Odhlásiť strážcu ponúk?', zTxt: 'Už ti nebudeme posielať e-maily s novými ponukami pre tento výber.', zTl: 'Odhlásiť',
    zOk: 'Hotovo, odber je zrušený', zOkTxt: 'Tieto e-maily ti už chodiť nebudú.', zUz: 'Tento odber už neexistuje', zUzTxt: 'Nič ďalšie netreba robiť.',
    chyba: 'Nepodarilo sa to', chybaTxt: 'Skús to o chvíľu znova alebo nám napíš na info@jobsy.sk.', spat: 'Nie, späť na ponuky',
    u: '/ponuky.html', app: '/app.html?lang=sk&ucet=novy'
  },
  en: {
    vsetky: 'all new jobs', plus: ' + {n} km around',
    mPred: 'Confirm your Jobsy.sk job alert', mStit: 'Job alerts', mNad: 'Confirm we can email you new jobs',
    mTelo: 'Once a day we will email you when a job matching your choice is posted. If you did not ask for this, just ignore this email — nothing will be sent.',
    mTl: 'Confirm', mPreco: 'You received this email because someone entered this address in a job alert on Jobsy.sk.',
    pNad: 'Confirm your job alert?', pTxt: 'Once a day we will email you when a matching job is posted:', pTl: 'Confirm',
    okNad: 'Done, your job alert is on', okTxt: 'When a matching job is posted, we will email you — at most once a day.',
    okTl: 'Browse jobs', okReg: 'Want to apply straight away? Create a free profile',
    zlyNad: 'This link is no longer valid', zlyTxt: 'The alert may have been cancelled or more than 7 days have passed. You can turn it on again on the website.',
    zNad: 'Unsubscribe from this job alert?', zTxt: 'We will stop emailing you new jobs for this choice.', zTl: 'Unsubscribe',
    zOk: 'Done, you are unsubscribed', zOkTxt: 'These emails will stop.', zUz: 'This alert no longer exists', zUzTxt: 'There is nothing else to do.',
    chyba: 'Something went wrong', chybaTxt: 'Please try again in a moment or write to info@jobsy.sk.', spat: 'No, back to jobs',
    u: '/ponuky-en.html', app: '/app.html?lang=en&ucet=novy'
  },
  uk: {
    vsetky: 'усі нові вакансії', plus: ' + {n} км навколо',
    mPred: 'Підтвердіть сповіщення про вакансії на Jobsy.sk', mStit: 'Сповіщення про вакансії', mNad: 'Підтвердіть, що ми можемо надсилати вам нові вакансії',
    mTelo: 'Раз на день ми напишемо вам, коли з’явиться вакансія за вашим вибором. Якщо ви цього не замовляли, просто проігноруйте цей лист — нічого надходити не буде.',
    mTl: 'Підтвердити', mPreco: 'Ви отримали цей лист, бо хтось ввів цю адресу в сповіщення про вакансії на Jobsy.sk.',
    pNad: 'Підтвердити сповіщення?', pTxt: 'Раз на день ми напишемо вам, коли з’явиться вакансія:', pTl: 'Підтвердити',
    okNad: 'Готово, сповіщення увімкнено', okTxt: 'Коли з’явиться вакансія за вашим вибором, ми напишемо вам — не частіше ніж раз на день.',
    okTl: 'Переглянути вакансії', okReg: 'Хочете одразу відгукуватися? Створіть безкоштовний профіль',
    zlyNad: 'Посилання вже недійсне', zlyTxt: 'Сповіщення могло бути скасоване або минуло понад 7 днів. Увімкнути його можна знову на сайті.',
    zNad: 'Відписатися від сповіщень?', zTxt: 'Ми більше не надсилатимемо листи з новими вакансіями за цим вибором.', zTl: 'Відписатися',
    zOk: 'Готово, ви відписалися', zOkTxt: 'Ці листи більше не надходитимуть.', zUz: 'Цього сповіщення вже немає', zUzTxt: 'Більше нічого робити не потрібно.',
    chyba: 'Не вдалося', chybaTxt: 'Спробуйте трохи пізніше або напишіть на info@jobsy.sk.', spat: 'Ні, назад до вакансій',
    u: '/ponuky-ua.html', app: '/app.html?lang=uk&ucet=novy'
  }
};
const JAZ = j => (T[j] ? j : 'sk');

/* názvy kategórií, miest a úväzkov v e-mailoch po anglicky a ukrajinsky (hodnoty v databáze ostávajú slovenské) */
const PR = {
  en: { 'Administratíva': 'Administration', 'Gastro': 'Hospitality', 'Predaj': 'Sales', 'Sklad': 'Warehouse', 'Eventy': 'Events',
    'Doprava a logistika': 'Transport and logistics', 'Financie a účtovníctvo': 'Finance and accounting', 'Stavebníctvo': 'Construction',
    'Výroba': 'Manufacturing', 'Zdravotníctvo': 'Healthcare', 'Vzdelávanie': 'Education', 'Zákaznícka podpora': 'Customer support',
    'Remeslá a služby': 'Trades and services', 'Iné': 'Other', 'B. Bystrica': 'Banská Bystrica',
    'plný úväzok': 'full-time', 'skrátený úväzok': 'part-time hours', 'brigáda': 'part-time job', 'stáž': 'internship', 'sezónna práca': 'seasonal work', 'na živnosť': 'self-employed (živnosť)' },
  uk: { 'Administratíva': 'Адміністрування', 'Gastro': 'Гастро', 'Predaj': 'Продажі', 'Sklad': 'Склад', 'Eventy': 'Події',
    'Doprava a logistika': 'Транспорт і логістика', 'Financie a účtovníctvo': 'Фінанси та бухгалтерія', 'Marketing': 'Маркетинг',
    'Stavebníctvo': 'Будівництво', 'Výroba': 'Виробництво', 'Zdravotníctvo': 'Охорона здоров’я', 'Vzdelávanie': 'Освіта',
    'Zákaznícka podpora': 'Підтримка клієнтів', 'Remeslá a služby': 'Ремесла та послуги', 'Iné': 'Інше', 'Remote': 'Віддалено',
    'B. Bystrica': 'Банська Бистриця', 'plný úväzok': 'повний робочий день', 'skrátený úväzok': 'неповний робочий день',
    'brigáda': 'підробіток', 'stáž': 'стажування', 'sezónna práca': 'сезонна робота', 'na živnosť': 'як самозайнятий (živnosť)' }
};
function popis(a, j) {
  const t = T[JAZ(j)], c = [], tr = v => (PR[JAZ(j)] && PR[JAZ(j)][v]) || v;
  if (a.cat) c.push(tr(a.cat));
  if (a.city) c.push(tr(a.city) + (a.km > 0 ? t.plus.replace('{n}', a.km) : ''));
  if (a.typ) c.push(tr(a.typ));
  if (a.q) c.push('„' + a.q + '“');
  return c.join(' · ') || t.vsetky;
}

function potvrdzovaci(email, token, a, j) {
  const t = T[JAZ(j)], url = WEB + '/api/odber?potvrd=' + token + '&l=' + JAZ(j), p = popis(a, j);
  return {
    from: 'Jobsy.sk <info@jobsy.sk>', to: [email], reply_to: 'info@jobsy.sk', subject: t.mPred,
    html: E.obal({ stitok: t.mStit, nadpis: t.mNad, pod: p, telo: E.odsek(esc(t.mTelo)), tlacidlo: t.mTl, odkaz: url, preco: t.mPreco, pata: [] }),
    text: `${t.mNad}\n${p}\n\n${t.mTelo}\n\n${t.mTl}: ${url}\n`
  };
}

async function novy(req, res) {
  if (!S.zDobrehoWebu(req)) return S.json(res, 403, { error: 'zakázané' });
  const b = await S.telo(req);
  const j = JAZ(String(b.jazyk || 'sk'));
  /* skrytá pasca na roboty a príliš rýchle odoslanie — tvárime sa, že je všetko v poriadku */
  if (b.hp || (typeof b.t === 'number' && b.t < 1500)) return S.json(res, 200, { ok: true, stav: 'novy' });
  const email = String(b.email || '').trim().slice(0, 200);
  const a = {
    cat: CATS.includes(b.cat) ? b.cat : null, city: CITIES.includes(b.city) ? b.city : null,
    typ: TYPY.includes(b.typ) ? b.typ : null, q: String(b.q || '').trim().slice(0, 60) || null,
    km: b.city && CITIES.includes(b.city) && b.city !== 'Remote' ? Math.max(0, Math.min(200, parseInt(b.km, 10) || 0)) : 0
  };
  const tok = S.tajne();
  if (tok.length < 32) return S.json(res, 503, { error: 'server' });
  let r;
  try { r = await S.rpc('jobsy_odber_novy', { p_token: tok, p_email: email, p_cat: a.cat, p_city: a.city, p_km: a.km || null, p_typ: a.typ, p_q: a.q, p_jazyk: j }); }
  catch (e) { return S.json(res, 502, { error: 'databaza' }); }
  if (!r || r.stav === 'zly_email') return S.json(res, 400, { ok: false, stav: 'zly_email' });
  if (r.stav === 'limit') return S.json(res, 429, { ok: false, stav: 'limit' });
  if (r.stav === 'novy') {
    try { await S.posli(potvrdzovaci(email, r.token, a, j)); }
    catch (e) { return S.json(res, 502, { ok: false, stav: 'email' }); }
  }
  return S.json(res, 200, { ok: true, stav: r.stav });
}

async function potvrd(req, res, t) {
  const j = JAZ(String((req.query && req.query.l) || 'sk')), x = T[j];
  if (req.method !== 'POST') {
    return S.html(res, 200, x.pNad, `<h1>${esc(x.pNad)}</h1><p>${esc(x.mTelo.split('. ')[0])}.</p>
      <form method="post" action="/api/odber?potvrd=${t}&l=${j}"><button type="submit">${esc(x.pTl)}</button></form>`, j);
  }
  let r;
  try { r = await S.rpc('jobsy_odber_potvrd', { p_token: S.tajne(), p_t: t }); }
  catch (e) { return S.html(res, 503, x.chyba, `<h1>${esc(x.chyba)}</h1><p>${esc(x.chybaTxt)}</p>`, j); }
  if (!r || !r.ok) return S.html(res, 404, x.zlyNad, `<h1>${esc(x.zlyNad)}</h1><p>${esc(x.zlyTxt)}</p><a class="b" href="${WEB}${x.u}">${esc(x.okTl)}</a>`, j);
  const y = T[JAZ(r.jazyk)];
  return S.html(res, 200, y.okNad, `<div class="ok" aria-hidden="true">✓</div><h1>${esc(y.okNad)}</h1>
    <p><b>${esc(popis(r, r.jazyk))}</b></p><p>${esc(y.okTxt)}</p>
    <a class="b" href="${WEB}${y.u}">${esc(y.okTl)}</a><a class="s" href="${WEB}${y.app}">${esc(y.okReg)} →</a>`, JAZ(r.jazyk));
}

async function zrus(req, res, t) {
  const j = JAZ(String((req.query && req.query.l) || 'sk')), x = T[j];
  if (req.method !== 'POST') {
    return S.html(res, 200, x.zNad, `<h1>${esc(x.zNad)}</h1><p>${esc(x.zTxt)}</p>
      <form method="post" action="/api/odber?zrus=${t}&l=${j}"><button type="submit">${esc(x.zTl)}</button></form>
      <a class="s" href="${WEB}${x.u}">${esc(x.spat)}</a>`, j);
  }
  let ok;
  try { ok = (await S.rpc('jobsy_odber_zrus', { p_t: t })) === true; }
  catch (e) { return S.html(res, 503, x.chyba, `<h1>${esc(x.chyba)}</h1><p>${esc(x.chybaTxt)}</p>`, j); }
  return ok ? S.html(res, 200, x.zOk, `<h1>${esc(x.zOk)}</h1><p>${esc(x.zOkTxt)}</p><a class="b" href="${WEB}${x.u}">${esc(x.okTl)}</a>`, j)
    : S.html(res, 200, x.zUz, `<h1>${esc(x.zUz)}</h1><p>${esc(x.zUzTxt)}</p><a class="b" href="${WEB}${x.u}">${esc(x.okTl)}</a>`, j);
}

module.exports = async (req, res) => {
  const q = req.query || {};
  if (q.potvrd != null) {
    const t = String(q.potvrd);
    if (!S.UUID.test(t)) return S.html(res, 400, T.sk.zlyNad, `<h1>${T.sk.zlyNad}</h1><p>${T.sk.zlyTxt}</p>`);
    return potvrd(req, res, t);
  }
  if (q.zrus != null) {
    const t = String(q.zrus);
    if (!S.UUID.test(t)) return S.html(res, 400, T.sk.zlyNad, `<h1>${T.sk.zlyNad}</h1><p>${T.sk.zlyTxt}</p>`);
    return zrus(req, res, t);
  }
  if (req.method === 'POST') return novy(req, res);
  return S.json(res, 405, { error: 'len POST' });
};
module.exports.popis = popis;
module.exports.T = T;
