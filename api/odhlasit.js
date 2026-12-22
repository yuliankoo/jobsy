/* Odhlásenie z e-mailu: strážca ponúk (?t=…) súrne zmeny v okolí (?s=…), e-maily (?e=…) alebo pripomienky zmien (?p=…).
   GET  — stránka s tlačidlom (odkaz v e-maile; skenery odkazov tak nič nevypnú omylom).
   POST — vypne strážcu / súrne zmeny (tlačidlo na stránke aj „one-click“ odhlásenie v Gmaile / Outlooku). */
const { SB, KEY, WEB, esc } = require('./_spolocne');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function stranka(nadpis, telo) {
  return `<!DOCTYPE html><html lang="sk" data-theme="dark"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(nadpis)} | Jobsy.sk</title>
<style>
:root{--paper:#090813;--card:#12101F;--ink:#EEF0FF;--mute:rgba(238,240,255,.6);--edge:rgba(238,240,255,.12);--sun:#FFD24A}
@media (prefers-color-scheme:light){:root{--paper:#F7F4ED;--card:#FFFFFF;--ink:#15141F;--mute:#6D6A7C;--edge:#E6E0D4;--sun:#F5B81F}}
*{box-sizing:border-box;margin:0}
body{min-height:100vh;display:grid;place-items:center;padding:24px;background:var(--paper);color:var(--ink);
  font-family:'Space Grotesk',system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.6}
.k{width:100%;max-width:460px;background:var(--card);border:1px solid var(--edge);border-radius:22px;padding:28px 24px}
.logo{font-weight:800;font-size:1.2rem;letter-spacing:-.03em;text-decoration:none;color:var(--ink)}
.logo b{color:var(--sun)}
h1{font-size:1.35rem;line-height:1.3;margin:18px 0 8px}
p{color:var(--mute);font-size:.95rem}
button,.b{display:inline-flex;align-items:center;justify-content:center;min-height:46px;margin-top:20px;padding:12px 24px;border:0;
  border-radius:100px;background:var(--sun);color:#0A0A14;font:inherit;font-weight:700;font-size:1rem;cursor:pointer;text-decoration:none}
.s{display:block;margin-top:14px;font-size:.88rem;color:var(--mute)}
</style></head><body><main class="k"><a class="logo" href="${WEB}/">jobsy<b>.</b>sk</a>${telo}</main></body></html>`;
}

async function surne(req, res, t) {
  if (req.method !== 'POST') {
    res.statusCode = 200;
    return res.end(stranka('Vypnúť súrne zmeny', `<h1>Vypnúť súrne zmeny v okolí?</h1>
      <p>Už ti nebudeme posielať upozornenia, keď firma nablízku hľadá ľudí na dnes alebo zajtra. Profil ani prihlášky to neovplyvní.</p>
      <form method="post" action="/api/odhlasit?s=${t}"><button type="submit">Vypnúť</button></form>
      <a class="s" href="${WEB}/ponuky.html">Nie, späť na ponuky</a>`));
  }
  let ok = false;
  try {
    const r = await fetch(SB + '/rest/v1/rpc/jobsy_surne_odhlas', {
      method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_t: t })
    });
    if (!r.ok) throw new Error(String(r.status));
    ok = (await r.json()) === true;
  } catch (e) {
    res.statusCode = 503;
    return res.end(stranka('Skús to znova', `<h1>Nepodarilo sa to</h1><p>Skús to o chvíľu znova alebo nám napíš na <a href="mailto:info@jobsy.sk" style="color:inherit">info@jobsy.sk</a>.</p>`));
  }
  res.statusCode = 200;
  return res.end(ok
    ? stranka('Vypnuté', `<h1>Hotovo, súrne zmeny sú vypnuté</h1><p>Tieto upozornenia ti už chodiť nebudú. Znova ich zapneš v aplikácii v záložke Profil.</p><a class="b" href="${WEB}/ponuky.html">Pozrieť ponuky</a>`)
    : stranka('Už je vypnuté', `<h1>Súrne zmeny už máš vypnuté</h1><p>Nič ďalšie netreba robiť.</p><a class="b" href="${WEB}/ponuky.html">Pozrieť ponuky</a>`));
}

async function emaily(req, res, t) {
  if (req.method !== 'POST') {
    res.statusCode = 200;
    return res.end(stranka('Vypnúť e-mailové upozornenia', `<h1>Vypnúť e-maily o prihláškach a správach?</h1>
      <p>Už ti nebudeme posielať e-maily o nových prihláškach, správach ani pripomienky. V aplikácii ich uvidíš ďalej a znova ich zapneš v záložke Správy.</p>
      <form method="post" action="/api/odhlasit?e=${t}"><button type="submit">Vypnúť</button></form>
      <a class="s" href="${WEB}/app.html">Nie, späť do aplikácie</a>`));
  }
  let ok = false;
  try {
    const r = await fetch(SB + '/rest/v1/rpc/jobsy_email_odhlas', {
      method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_t: t })
    });
    if (!r.ok) throw new Error(String(r.status));
    ok = (await r.json()) === true;
  } catch (e) {
    res.statusCode = 503;
    return res.end(stranka('Skús to znova', `<h1>Nepodarilo sa to</h1><p>Skús to o chvíľu znova alebo nám napíš na <a href="mailto:info@jobsy.sk" style="color:inherit">info@jobsy.sk</a>.</p>`));
  }
  res.statusCode = 200;
  return res.end(ok
    ? stranka('Vypnuté', `<h1>Hotovo, e-mailové upozornenia sú vypnuté</h1><p>Nové prihlášky a správy uvidíš v aplikácii. Znova ich zapneš v záložke Správy.</p><a class="b" href="${WEB}/app.html">Otvoriť aplikáciu</a>`)
    : stranka('Už je vypnuté', `<h1>E-mailové upozornenia už máš vypnuté</h1><p>Nič ďalšie netreba robiť.</p><a class="b" href="${WEB}/app.html">Otvoriť aplikáciu</a>`));
}

/* pripomienky naplánovaných zmien (?p=…) */
async function plan(req, res, t) {
  if (req.method !== 'POST') {
    res.statusCode = 200;
    return res.end(stranka('Vypnúť pripomienky zmien', `<h1>Vypnúť pripomienky zmien?</h1>
      <p>Deň pred zmenou ti už nič nepošleme. Zmeny v pláne ostanú.</p>
      <form method="post" action="/api/odhlasit?p=${t}"><button type="submit">Vypnúť</button></form>`));
  }
  try {
    const r = await fetch(SB + '/rest/v1/rpc/jobsy_plan_vypni', {
      method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_t: t })
    });
    if (!r.ok) throw new Error(String(r.status));
  } catch (e) {
    res.statusCode = 503;
    return res.end(stranka('Skús to znova', `<h1>Nepodarilo sa to</h1><p>Skús to o chvíľu znova alebo nám napíš na <a href="mailto:info@jobsy.sk" style="color:inherit">info@jobsy.sk</a>.</p>`));
  }
  res.statusCode = 200;
  return res.end(stranka('Vypnuté', `<h1>Hotovo, pripomienky sú vypnuté</h1><p>Znova ich zapneš v Peňaženke brigádnika pri pláne zmien.</p><a class="b" href="${WEB}/app.html?tab=penazenka">Otvoriť plán</a>`));
}

module.exports = async (req, res) => {
  const p = String((req.query && req.query.p) || '');
  if (p) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    if (!UUID.test(p)) {
      res.statusCode = 400;
      return res.end(stranka('Neplatný odkaz', `<h1>Odkaz nie je platný</h1><p>Pripomienky zmien si vypneš aj v aplikácii v Peňaženke brigádnika.</p><a class="b" href="${WEB}/app.html?tab=penazenka">Otvoriť plán</a>`));
    }
    return plan(req, res, p);
  }
  const e = String((req.query && req.query.e) || '');
  if (e) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    if (!UUID.test(e)) {
      res.statusCode = 400;
      return res.end(stranka('Neplatný odkaz', `<h1>Odkaz nie je platný</h1><p>E-mailové upozornenia vypneš aj v aplikácii v záložke Správy.</p><a class="b" href="${WEB}/app.html?tab=chat">Otvoriť aplikáciu</a>`));
    }
    return emaily(req, res, e);
  }
  const s = String((req.query && req.query.s) || '');
  if (s) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    if (!UUID.test(s)) {
      res.statusCode = 400;
      return res.end(stranka('Neplatný odkaz', `<h1>Odkaz nie je platný</h1><p>Súrne zmeny si vypneš aj v aplikácii v záložke Profil.</p><a class="b" href="${WEB}/app.html?tab=profil">Otvoriť aplikáciu</a>`));
    }
    return surne(req, res, s);
  }
  const t = String((req.query && req.query.t) || '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (!UUID.test(t)) {
    res.statusCode = 400;
    return res.end(stranka('Neplatný odkaz', `<h1>Odkaz nie je platný</h1><p>Strážcov ponúk si vypneš aj v aplikácii v záložke Ponuky.</p><a class="b" href="${WEB}/app.html">Otvoriť aplikáciu</a>`));
  }
  if (req.method !== 'POST') {
    res.statusCode = 200;
    return res.end(stranka('Odhlásiť strážcu ponúk', `<h1>Odhlásiť strážcu ponúk?</h1>
      <p>Už ti nebudeme posielať e-maily s novými ponukami pre tento filter. Ostatných strážcov to neovplyvní.</p>
      <form method="post" action="/api/odhlasit?t=${t}"><button type="submit">Odhlásiť</button></form>
      <a class="s" href="${WEB}/ponuky.html">Nie, späť na ponuky</a>`));
  }
  let ok = false;
  try {
    const r = await fetch(SB + '/rest/v1/rpc/jobsy_straz_odhlas', {
      method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_t: t })
    });
    if (!r.ok) throw new Error(String(r.status));
    ok = (await r.json()) === true;
  } catch (e) {
    res.statusCode = 503;
    return res.end(stranka('Skús to znova', `<h1>Nepodarilo sa to</h1><p>Skús to o chvíľu znova alebo nám napíš na <a href="mailto:info@jobsy.sk" style="color:inherit">info@jobsy.sk</a>.</p>`));
  }
  res.statusCode = 200;
  return res.end(ok
    ? stranka('Odhlásené', `<h1>Hotovo, strážca je vypnutý</h1><p>Tieto e-maily ti už chodiť nebudú. Znova ho zapneš v aplikácii v záložke Ponuky.</p><a class="b" href="${WEB}/ponuky.html">Pozrieť ponuky</a>`)
    : stranka('Už je vypnutý', `<h1>Tento strážca už nie je aktívny</h1><p>Buď si ho už vypol, alebo bol zmazaný. Nič ďalšie netreba robiť.</p><a class="b" href="${WEB}/ponuky.html">Pozrieť ponuky</a>`));
};
